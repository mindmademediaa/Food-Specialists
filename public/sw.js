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

function fetchFreshUrl(urlString, cacheMode) {
  return fetch(urlString, {
    cache: cacheMode || 'no-cache',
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
            fetchFreshUrl(url, 'no-cache')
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
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key).catch(() => false))
        )
      )
      .then(() => self.clients.claim())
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
          fetchFreshUrl(url, 'no-cache')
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

// Handle Web Share Target + Network-First HTML Navigations (both Browser & PWA) + Offline Fallback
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

  // 1. HTML Navigations (Browser AND Installed PWA App /?source=pwa):
  // CRITICAL: Always use NETWORK-FIRST when online so that after every GitHub Pages deployment,
  // both browser tabs and the installed PWA app get the fresh index.html pointing to the new
  // hashed JS bundles (preventing 404 chunk white-screens). Fall back to cached shell ONLY if offline or network fails.
  if (
    event.request.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname.endsWith('/index.html')
  ) {
    event.respondWith(
      (async () => {
        if (!isOffline) {
          try {
            const freshRes = await fetch(event.request, {
              cache: 'no-cache',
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
            // Network failed, fall through to cached shell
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

  // 2. Immutable Vite content-hashed bundles inside /assets/: CACHE-FIRST for instant loads,
  //    with automatic cache cleanup if a stale chunk returns 404.
  const isImmutableHashedAsset =
    url.pathname.includes('/assets/') &&
    /-[A-Za-z0-9_-]{6,}\.(?:js|mjs|css|woff2?|ttf|png|jpg|jpeg|webp|svg)$/i.test(url.pathname);

  if (isImmutableHashedAsset) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const cloned = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, cloned).catch(() => {});
            });
          } else if (networkResponse && networkResponse.status === 404) {
            // Stale asset requested from an outdated cached index.html — purge old caches
            caches
              .keys()
              .then((keys) => Promise.all(keys.map((k) => caches.delete(k).catch(() => false))));
          }
          return networkResponse;
        });
      })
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
