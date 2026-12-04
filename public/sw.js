const CACHE_NAME = 'food-science-portal-__BUILD_VERSION__';
const CORE_SHELL_URLS = ['/', '/index.html', '/manifest.json'];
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

function fetchFreshUrl(urlString) {
  return fetch(urlString, {
    cache: 'no-store',
    credentials: 'same-origin',
    redirect: 'follow',
  });
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.all(
          CORE_SHELL_URLS.map((url) =>
            fetchFreshUrl(url)
              .then((res) => (res && res.status === 200 ? cache.put(url, res) : null))
              .catch(() => null)
          )
        )
      )
      .catch(() => null)
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      let purgedStaleCache = false;
      try {
        const keys = await caches.keys();
        const oldKeys = keys.filter((key) => key !== CACHE_NAME);
        if (oldKeys.length > 0) {
          purgedStaleCache = true;
          await Promise.all(oldKeys.map((key) => caches.delete(key).catch(() => false)));
        }
      } catch {
        // Ignore cache storage errors
      }

      await self.clients.claim();

      // If an older cache version existed on this device/PWA, notify open windows to refresh cleanly
      if (purgedStaleCache) {
        try {
          const windowClients = await self.clients.matchAll({
            type: 'window',
            includeUncontrolled: true,
          });
          for (const client of windowClients) {
            try {
              client.postMessage({ type: 'SW_UPDATED_RELOAD', cacheName: CACHE_NAME });
            } catch {
              // ignore
            }
          }
        } catch {
          // ignore
        }
      }
    })()
  );
});

// Handle explicit SKIP_WAITING, PURGE_CACHES & offline URL warming messages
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
    );
    return;
  }
  if (data.type !== 'CACHE_OFFLINE_URLS' || !Array.isArray(data.urls)) {
    return;
  }
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        data.urls.map((url) =>
          fetchFreshUrl(url)
            .then((res) => (res && res.status === 200 ? cache.put(url, res) : null))
            .catch(() => null)
        )
      )
    )
  );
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

// Handle Web Share Target + Network-First HTML Navigations (both Browser & PWA) + Self-Healing Asset Loader
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept inside Google AI Studio preview containers (.run.app) or AI Studio auth/iframe endpoints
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
            receivedAt: Date.now()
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

  // Never intercept Vite dev server, module scripts, API calls, or version.json checks
  if (
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/api/') ||
    url.pathname.endsWith('/version.json')
  ) {
    return;
  }

  // Fallback if browser visits /share-target directly via GET
  if (url.pathname === '/share-target' || url.pathname.endsWith('/share-target')) {
    event.respondWith(Response.redirect('/?share-target=1', 302));
    return;
  }

  const isOffline =
    typeof self.navigator !== 'undefined' && self.navigator.onLine === false;

  // 1. HTML Navigations (Browser Links AND Installed PWA App /?source=pwa):
  // IMPORTANT: Pass `event.request.url` (a string), NEVER `(event.request, { ... })`, because
  // passing a non-empty RequestInit with a Request object whose mode is 'navigate' throws a TypeError!
  if (
    event.request.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname.endsWith('/index.html')
  ) {
    event.respondWith(
      (async () => {
        if (!isOffline) {
          try {
            const freshRes = await fetch(event.request.url, {
              cache: 'no-store',
              credentials: 'same-origin',
              redirect: 'follow',
            });
            if (freshRes && freshRes.status === 200) {
              const clone = freshRes.clone();
              caches
                .open(CACHE_NAME)
                .then((c) => c.put('/index.html', clone))
                .catch(() => {});
              return freshRes;
            }
          } catch {
            try {
              const directRes = await fetch(event.request);
              if (directRes && directRes.status === 200) {
                return directRes;
              }
            } catch {
              // Offline or network unreachable — fall through to cached shell
            }
          }
        }

        const cache = await caches.open(CACHE_NAME).catch(() => null);
        const cachedShell = cache
          ? (await cache.match('/index.html')) || (await cache.match('/'))
          : null;
        if (cachedShell) {
          return cachedShell;
        }

        return fetch(event.request);
      })()
    );
    return;
  }

  // 2. Vite hashed bundles inside /assets/:
  // Self-healing guard: If an older cached HTML shell requests a deleted JS bundle that returns 404
  // (or GitHub Pages 404.html with text/html MIME type), purge all caches and return a self-healing
  // JS payload that reloads the window once with a fresh network index.html!
  const isAssetBundle = url.pathname.includes('/assets/');
  const isJsBundle = isAssetBundle && /\.(?:js|mjs)$/i.test(url.pathname);

  if (isAssetBundle) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(event.request).catch(() => null);
        if (cached) {
          const cachedType = (cached.headers.get('content-type') || '').toLowerCase();
          if (!(isJsBundle && cachedType.includes('text/html'))) {
            return cached;
          }
        }

        try {
          const networkResponse = await fetch(event.request);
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
              "try{var k='fsp_sw_self_heal_ts';var last=Number(sessionStorage.getItem(k)||'0');if(Date.now()-last>15000){sessionStorage.setItem(k,String(Date.now()));if(window.caches){caches.keys().then(function(keys){return Promise.all(keys.map(function(c){return caches.delete(c)}))}).finally(function(){window.location.reload()})}else{window.location.reload()}}}catch(e){window.location.reload()}";

            return new Response(selfHealingScript, {
              status: 200,
              headers: {
                'Content-Type': 'application/javascript; charset=utf-8',
                'Cache-Control': 'no-store, no-cache, must-revalidate',
              },
            });
          }

          if (networkResponse && networkResponse.status === 200) {
            const cloned = networkResponse.clone();
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put(event.request, cloned))
              .catch(() => {});
          }
          return networkResponse;
        } catch (err) {
          if (cached) return cached;
          throw err;
        }
      })()
    );
    return;
  }

  // 3. Unhashed static files (icons, manifest, favicons):
  if (isOffline) {
    event.respondWith(
      caches.match(event.request).then((cached) => cached || fetch(event.request))
    );
  }
});
