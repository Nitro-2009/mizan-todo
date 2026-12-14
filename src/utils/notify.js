// Tizim bildirishnomalari (brauzer / o'rnatilgan ilova)

export function notificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getPermission() {
  return notificationsSupported() ? Notification.permission : 'unsupported';
}

export async function requestNotificationPermission() {
  if (!notificationsSupported()) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

const base = () => import.meta.env.BASE_URL || './';

export function reminderActions(kind) {
  if (kind === 'task') return [{ action: 'done', title: '✅ Bajarildi' }];
  if (kind === 'prayer') return [{ action: 'done', title: '✅ O‘qildi' }];
  if (kind === 'wrap') return [{ action: 'done', title: '➡️ Ertaga o‘tkazish' }];
  return [];
}

/**
 * Eslatmani tizim bildirishnomasi sifatida ko'rsatish.
 * Service Worker orqali ko'rsatiladi — shunda bildirishnomani bosish ilovani ochadi
 * va "Bajarildi" kabi tugmalar ishlaydi.
 */
export async function showSystemNotification(reminder) {
  if (getPermission() !== 'granted') return false;

  const options = {
    body: reminder.body,
    icon: `${base()}icons/icon-192.png`,
    badge: `${base()}icons/badge-96.png`,
    tag: reminder.tag || reminder.id,
    renotify: true,
    requireInteraction: reminder.kind === 'prayer' || reminder.kind === 'task',
    vibrate: [200, 100, 200],
    timestamp: reminder.at || Date.now(),
    actions: reminderActions(reminder.kind),
    data: {
      url: reminder.url || './',
      kind: reminder.kind,
      refId: reminder.refId,
      id: reminder.id,
    },
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg?.showNotification) {
        await reg.showNotification(reminder.title, options);
        return true;
      }
    }
    // Service Worker bo'lmasa — oddiy bildirishnoma (tugmalarsiz)
    const { actions: _actions, ...plain } = options;
    const n = new Notification(reminder.title, plain);
    n.onclick = () => {
      window.focus();
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}
