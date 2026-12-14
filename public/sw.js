/* Mizan Service Worker
 * - Oflayn ishlash (ilova qobig'i keshlanadi)
 * - Fon bildirishnomalari (Web Push) — ilova yopiq bo'lsa ham
 * - Bildirishnomadagi "Bajarildi" tugmasi
 */
const VERSION = 'v8';
const SHELL_CACHE = `mizan-shell-${VERSION}`;
const RUNTIME_CACHE = `mizan-runtime-${VERSION}`;
const SCOPE = self.registration.scope; // masalan: https://site.github.io/mizan-todo/
const SHELL_URLS = ['./', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];

const scoped = (path) => new URL(path, SCOPE).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_URLS.map(scoped)))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith('mizan-') && ![SHELL_CACHE, RUNTIME_CACHE, 'mizan-pending'].includes(k))
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // API so'rovlari (Supabase, AlAdhan) — keshlanmaydi
  if (url.hostname.endsWith('supabase.co') || url.hostname === 'api.aladhan.com') return;

  // Sahifa: avval tarmoq (brauzer HTTP keshini chetlab — har doim eng yangi versiya),
  // internet bo'lmasa keshdagi qobiq
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, { cache: 'no-cache' })
        .then((res) => {
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((c) => c.put(scoped('./'), copy));
          return res;
        })
        .catch(async () => (await caches.match(scoped('./'))) || Response.error())
    );
    return;
  }

  // Shriftlar va o'z fayllarimiz: keshdan tez, fonda yangilash
  const sameOrigin = url.origin === self.location.origin;
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!sameOrigin && !isFont) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((res) => {
          if (res.ok || res.type === 'opaque') {
            const copy = res.clone();
            caches.open(RUNTIME_CACHE).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(() => cached || Response.error());
      return cached || network;
    })
  );
});

/* ------------------------- Bildirishnomalar ------------------------- */

function actionsFor(kind) {
  if (kind === 'task') return [{ action: 'done', title: '✅ Bajarildi' }];
  if (kind === 'prayer') return [{ action: 'done', title: '✅ O‘qildi' }];
  if (kind === 'wrap') return [{ action: 'done', title: '➡️ Ertaga o‘tkazish' }];
  return [];
}

const PENDING_CACHE = 'mizan-pending';
const PENDING_KEY = scoped('./__pending-actions__');

// Ilova yopiq paytda bosilgan "Bajarildi" amallarini saqlab qo'yish — ilova ochilganda qo'llanadi
async function queuePendingAction(action) {
  const cache = await caches.open(PENDING_CACHE);
  const existing = await cache.match(PENDING_KEY);
  const list = existing ? await existing.json().catch(() => []) : [];
  list.push({ ...action, ts: Date.now() });
  await cache.put(PENDING_KEY, new Response(JSON.stringify(list.slice(-50)), {
    headers: { 'Content-Type': 'application/json' },
  }));
}

async function getWindowClients() {
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true });
}

// Sahifadan "ko'rsatdim" javobini kutish (1.5 s). Javob bo'lmasa — false.
function askClientsToShow(clients, data) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => {
      if (!done) {
        done = true;
        resolve(v);
      }
    };
    setTimeout(() => finish(false), 1500);
    for (const c of clients) {
      try {
        const ch = new MessageChannel();
        ch.port1.onmessage = (e) => finish(Boolean(e.data && e.data.shown));
        c.postMessage({ type: 'PUSH_REMINDER', reminder: data }, [ch.port2]);
      } catch {
        /* ignore */
      }
    }
  });
}

async function showSystemNotification(data) {
  const title = data.title || 'Mizan';
  const base = {
    body: data.body || '',
    icon: scoped('./icons/icon-192.png'),
    tag: data.tag || data.id || 'mizan',
    data: { url: data.url || './', kind: data.kind, refId: data.refId, id: data.id },
  };
  try {
    await self.registration.showNotification(title, {
      ...base,
      badge: scoped('./icons/badge-96.png'),
      renotify: true,
      requireInteraction: data.kind === 'task' || data.kind === 'prayer',
      vibrate: [200, 100, 200],
      timestamp: data.at || Date.now(),
      actions: actionsFor(data.kind),
    });
  } catch {
    // Ba'zi platformalar (iOS) qo'shimcha parametrlarni qabul qilmaydi — oddiy ko'rinishda
    await self.registration.showNotification(title, base);
  }
}

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: 'Mizan', body: event.data ? event.data.text() : '' };
  }

  event.waitUntil(
    (async () => {
      // Ilova haqiqatan ko'z oldida bo'lsa — ilova ichida ko'rsatiladi (Telegram kabi).
      // Muzlatilgan/yopilgan sahifa javob bermaydi → tizim bildirishnomasi chiqadi.
      const clients = await getWindowClients();
      const visible = clients.filter((c) => c.visibilityState === 'visible');
      if (visible.length && (await askClientsToShow(visible, data))) return;
      await showSystemNotification(data);
    })()
  );
});

self.addEventListener('notificationclick', (event) => {
  const notification = event.notification;
  const data = notification.data || {};
  notification.close();

  const isDone = Boolean(event.action === 'done' && data.kind && data.refId);
  const target = new URL(data.url || './', SCOPE);

  event.waitUntil(
    (async () => {
      const clients = await getWindowClients();
      const client = clients.find((c) => c.url.startsWith(SCOPE)) || clients[0];

      if (client) {
        client.postMessage({
          type: 'NOTIFICATION_ACTION',
          action: isDone ? 'done' : 'open',
          kind: data.kind,
          refId: data.refId,
          url: target.href,
        });
        // "Bajarildi" bosilganda ilovani oldinga chiqarish shart emas
        if (!isDone && 'focus' in client) await client.focus();
        return;
      }
      // Ilova umuman ochiq bo'lmasa: "Bajarildi" — jimgina saqlanadi, aks holda ilova ochiladi
      if (isDone) {
        await queuePendingAction({ kind: data.kind, refId: data.refId });
        return;
      }
      await self.clients.openWindow(target.href);
    })()
  );
});
