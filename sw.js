const CACHE_NAME = 'food-science-portal-fsp-41f3eb1f-mxhhil0l';
const CORE_SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.ico',
  '/favicon-32x32.png',
  '/apple-touch-icon.png',
  '/app-icon-192.png',
  '/playstore-icon-512.png',
];
const SHARE_TARGET_DB_NAME = 'fsp_share_target_db';
const SHARE_TARGET_STORE_NAME = 'shared_items';

function openShareTargetDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(SHARE_TARGET_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SHARE_TARGET_STORE_NAME)) {
        db.createObjectStore(SHARE_TARGET_STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveSharedTargetToIdb(record) {
  const db = await openShareTargetDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(SHARE_TARGET_STORE_NAME, 'readwrite');
    tx.objectStore(SHARE_TARGET_STORE_NAME).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve(true);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

/**
 * Strips `redirected: true` from any Response by reconstructing a clean Response object.
 * Chromium aborts navigation requests with ERR_FAILED if event.respondWith() returns a Response
 * where response.redirected === true.
 */
async function toCleanNonRedirectedResponse(res, fallbackContentType) {
  if (!res) return res;
  const headers = new Headers(res.headers);
  if (fallbackContentType && !headers.has('content-type')) {
    headers.set('content-type', fallbackContentType);
  }
  const body = await res.arrayBuffer();
  return new Response(body, {
    status: res.status || 200,
    statusText: res.statusText || 'OK',
    headers,
  });
}

async function fetchWithTimeout(urlString, timeoutMs = 4000) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetch(urlString, {
      cache: 'no-store',
      credentials: 'same-origin',
      redirect: 'follow',
      signal: controller ? controller.signal : undefined,
    });
    return res;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Pre-caches the HTML app shell AND parses `/index.html` to automatically pre-cache all
 * referenced `/assets/*.js` and `/assets/*.css` bundles so the entire app opens even if
 * mobile 4G networks later throw ERR_CONNECTION_RESET.
 */
async function warmCoreShellAndBundles() {
  try {
    const cache = await caches.open(CACHE_NAME);
    let htmlText = '';

    for (const url of CORE_SHELL_URLS) {
      try {
        const res = await fetchWithTimeout(url, 6000);
        if (res && res.status === 200) {
          const cleanRes = await toCleanNonRedirectedResponse(res);
          if (url === '/index.html' || (url === '/' && !htmlText)) {
            htmlText = await cleanRes.clone().text();
          }
          await cache.put(url, cleanRes);
        }
      } catch {
        // Ignore individual asset failure during install
      }
    }

    if (htmlText) {
      const assetMatches = htmlText.match(/\/assets\/[A-Za-z0-9._-]+\.(?:js|mjs|css)/g) || [];
      const uniqueAssets = Array.from(new Set(assetMatches));
      await Promise.all(
        uniqueAssets.map(async (assetUrl) => {
          try {
            const res = await fetchWithTimeout(assetUrl, 8000);
            if (res && res.status === 200) {
              const cleanAsset = await toCleanNonRedirectedResponse(res);
              await cache.put(assetUrl, cleanAsset);
            }
          } catch {
            // Ignore individual bundle pre-cache timeout
          }
        })
      );
    }
  } catch {
    // Ignore cache storage errors
  }
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(warmCoreShellAndBundles());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        const oldKeys = keys.filter((key) => key !== CACHE_NAME);
        await Promise.all(oldKeys.map((key) => caches.delete(key).catch(() => false)));
      } catch {
        // Ignore cache cleanup errors
      }
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data) return;
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (data.type === 'PURGE_ALL_CACHES') {
    event.waitUntil(
      caches
        .keys()
        .then((keys) => Promise.all(keys.map((k) => caches.delete(k).catch(() => false))))
        .then(() => warmCoreShellAndBundles())
    );
    return;
  }
  if (data.type === 'CACHE_OFFLINE_URLS' && Array.isArray(data.urls)) {
    event.waitUntil(
      caches.open(CACHE_NAME).then((cache) =>
        Promise.all(
          data.urls.map(async (url) => {
            try {
              const res = await fetchWithTimeout(url, 6000);
              if (res && res.status === 200) {
                const cleanRes = await toCleanNonRedirectedResponse(res);
                await cache.put(url, cleanRes);
              }
            } catch {
              // ignore
            }
          })
        )
      )
    );
  }
});

// Handle PWA Push / Notification clicks to open the deep link inside the app
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.focus();
          if ('navigate' in client) {
            client.navigate(targetUrl).catch(() => {});
          }
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept inside Google AI Studio preview containers (.run.app)
  if (
    self.location.hostname.endsWith('.run.app') ||
    url.pathname.startsWith('/_aistudio') ||
    url.pathname.startsWith('/__aistudio') ||
    url.pathname.startsWith('/__cookie_check') ||
    url.searchParams.has('__aistudio_auth_token')
  ) {
    return;
  }

  // Intercept Web Share Target multipart/form-data image shares from WhatsApp / Gallery / Chrome
  if (
    event.request.method === 'POST' &&
    (url.pathname === '/share-target' || url.pathname.endsWith('/share-target'))
  ) {
    event.respondWith(
      (async () => {
        try {
          const formData = await event.request.formData();
          const title = String(formData.get('title') || '');
          const text = String(formData.get('text') || '');
          const sharedUrl = String(formData.get('url') || '');
          const rawFiles = formData.getAll('media');
          const imageFile =
            rawFiles.find(
              (item) =>
                item &&
                typeof item === 'object' &&
                'size' in item &&
                Number(item.size) > 0
            ) || null;

          let fileBlob = null;
          let fileName = 'shared-flyer.jpg';
          let fileType = 'image/jpeg';

          if (imageFile && typeof imageFile.arrayBuffer === 'function') {
            const buffer = await imageFile.arrayBuffer();
            fileType = imageFile.type || 'image/jpeg';
            fileName = imageFile.name || 'shared-flyer.jpg';
            fileBlob = new Blob([buffer], { type: fileType });
          }

          await saveSharedTargetToIdb({
            id: 'latest',
            fileBlob,
            fileName,
            fileType,
            title,
            text,
            url: sharedUrl,
            receivedAt: Date.now(),
          });

          if (typeof BroadcastChannel !== 'undefined') {
            try {
              const ch = new BroadcastChannel('fsp-share-target');
              ch.postMessage({ type: 'NEW_SHARED_TARGET', receivedAt: Date.now() });
              ch.close();
            } catch {
              // Ignore BroadcastChannel unavailability
            }
          }

          return Response.redirect('/?share-target=1', 303);
        } catch {
          return Response.redirect('/?share-target=error', 303);
        }
      })()
    );
    return;
  }

  if (event.request.method !== 'GET') return;

  // Never intercept Vite dev server or version.json checks
  if (
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/api/') ||
    url.pathname.endsWith('/version.json')
  ) {
    return;
  }

  // 1. HTML Navigations (Browser Links & Installed PWA /?source=pwa):
  // Tries fresh network first (with 3.5s timeout), strips `redirected: true` so ERR_FAILED can never occur,
  // and falls back to cached HTML shell if 4G ISP throws ERR_CONNECTION_RESET!
  if (
    event.request.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname.endsWith('/index.html')
  ) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME).catch(() => null);
        try {
          const freshRes = await fetchWithTimeout(event.request.url, 3500);
          if (freshRes && freshRes.status === 200) {
            const cleanRes = await toCleanNonRedirectedResponse(
              freshRes,
              'text/html; charset=utf-8'
            );
            if (cache) {
              cache.put('/index.html', cleanRes.clone()).catch(() => {});
              cache.put('/', cleanRes.clone()).catch(() => {});
            }
            return cleanRes;
          }
        } catch {
          // Network threw ERR_CONNECTION_RESET or timed out — serve cached app shell immediately
        }

        if (cache) {
          const cachedShell =
            (await cache.match('/index.html')) || (await cache.match('/'));
          if (cachedShell) {
            return toCleanNonRedirectedResponse(
              cachedShell,
              'text/html; charset=utf-8'
            );
          }
        }

        // Last resort across all cache buckets
        const anyCached =
          (await caches.match('/index.html').catch(() => null)) ||
          (await caches.match('/').catch(() => null));
        if (anyCached) {
          return toCleanNonRedirectedResponse(anyCached, 'text/html; charset=utf-8');
        }

        return fetch(event.request);
      })()
    );
    return;
  }

  // 2. Vite hashed bundles inside /assets/ + static icons/manifest:
  // Cache-First with Network Fallback + clean non-redirected responses so assets load offline or during 4G TCP resets
  event.respondWith(
    (async () => {
      const isAssetBundle = url.pathname.includes('/assets/');
      const isJsBundle = isAssetBundle && /\.(?:js|mjs)$/i.test(url.pathname);

      const cached = await caches.match(event.request).catch(() => null);
      if (cached) {
        const cachedType = (cached.headers.get('content-type') || '').toLowerCase();
        if (!(isJsBundle && cachedType.includes('text/html'))) {
          return toCleanNonRedirectedResponse(cached);
        }
      }

      try {
        const networkResponse = await fetchWithTimeout(event.request.url, 6000);
        const contentType = (networkResponse.headers.get('content-type') || '').toLowerCase();
        const isStaleMissingJs =
          isJsBundle &&
          (networkResponse.status === 404 || contentType.includes('text/html'));

        if (isStaleMissingJs) {
          await caches
            .keys()
            .then((keys) => Promise.all(keys.map((k) => caches.delete(k).catch(() => false))))
            .catch(() => {});

          const selfHealingScript =
            "try{var k='fsp_sw_self_heal_ts';var last=Number(sessionStorage.getItem(k)||'0');if(Date.now()-last>15000){sessionStorage.setItem(k,String(Date.now()));window.location.reload()}}catch(e){window.location.reload()}";

          return new Response(selfHealingScript, {
            status: 200,
            headers: {
              'Content-Type': 'application/javascript; charset=utf-8',
              'Cache-Control': 'no-store, no-cache, must-revalidate',
            },
          });
        }

        if (networkResponse && networkResponse.status === 200) {
          const cleanRes = await toCleanNonRedirectedResponse(networkResponse);
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(event.request, cleanRes.clone()))
            .catch(() => {});
          return cleanRes;
        }
        return networkResponse;
      } catch (err) {
        if (cached) {
          return toCleanNonRedirectedResponse(cached);
        }
        throw err;
      }
    })()
  );
});
