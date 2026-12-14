// Web Push — ilova (va brauzer) yopiq bo'lganda ham bildirishnoma kelishi uchun.
// Eslatmalar jadvali Supabase'dagi "mizan-push" Edge Function'ga yuboriladi,
// server har daqiqada vaqti kelganlarini qurilmaga push qilib yuboradi.

import { isCloudConfigured, supabase, supabaseAnonKey, supabaseUrl } from '../lib/supabase';

// Ochiq kalit (public) — maxfiy emas
const VAPID_PUBLIC_KEY =
  import.meta.env.VITE_VAPID_PUBLIC_KEY ||
  'BCbcM01ZVJD2zCXRnFSeLh1EObcOxHS15y6G_RDSv4MQ2WGEFm6K_1-55wVL8x0qN12n0xASdUIeQJNBdm18rrs';
const PUSH_FLAG_KEY = 'mizan_push_enabled_v1';
const MAX_REMINDERS = 400;

export const pushConfigured = Boolean(isCloudConfigured && VAPID_PUBLIC_KEY);

export function pushSupported() {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function isIOS() {
  if (typeof navigator === 'undefined') return false;
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function isStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: window-controls-overlay)').matches ||
    window.navigator.standalone === true
  );
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export function isPushWanted() {
  try {
    return localStorage.getItem(PUSH_FLAG_KEY) !== 'false';
  } catch {
    return true;
  }
}

function setPushWanted(value) {
  try {
    localStorage.setItem(PUSH_FLAG_KEY, String(value));
  } catch {
    // ignore
  }
}

export async function getPushSubscription() {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return (await reg?.pushManager.getSubscription()) || null;
}

/** Push obunasini yaratish (ruxsat allaqachon berilgan bo'lishi kerak) */
export async function enablePush() {
  if (!pushConfigured || !pushSupported()) return null;
  if (Notification.permission !== 'granted') return null;
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });
  }
  setPushWanted(true);
  cachedSub = null;
  lastSyncedBody = null;
  return sub;
}

export async function disablePush() {
  setPushWanted(false);
  cachedSub = null;
  lastSyncedBody = null;
  const sub = await getPushSubscription();
  if (!sub) return;
  try {
    await supabase?.functions.invoke('mizan-push', {
      body: { action: 'unsubscribe', endpoint: sub.endpoint },
    });
  } catch {
    // server bilan aloqa bo'lmasa ham mahalliy obunani bekor qilamiz
  }
  await sub.unsubscribe().catch(() => {});
}

let lastSyncedBody = null;
let cachedSub = null;

/**
 * Kelgusi eslatmalar ro'yxatini serverga yuborish (eskisi o'rniga).
 * keepalive: ilova yopilayotganda — brauzer so'rovni sahifa yopilgandan keyin ham oxiriga yetkazadi.
 */
export async function syncPushReminders(reminders, { keepalive = false } = {}) {
  if (!pushConfigured || !supabase || !isPushWanted()) return false;
  const sub = cachedSub || (cachedSub = await getPushSubscription());
  if (!sub) return false;

  const payload = reminders.slice(0, MAX_REMINDERS).map((r) => ({
    id: r.id,
    at: new Date(r.at).toISOString(),
    payload: {
      title: r.title,
      body: r.body,
      url: r.url,
      tag: r.tag,
      kind: r.kind,
      refId: r.refId,
      id: r.id,
      at: r.at,
    },
  }));

  const body = JSON.stringify({ action: 'sync', subscription: sub.toJSON(), reminders: payload });
  if (body === lastSyncedBody) return true; // server allaqachon shu ro'yxatga ega

  if (keepalive && body.length < 60000) {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token || supabaseAnonKey;
    lastSyncedBody = body;
    await fetch(`${supabaseUrl}/functions/v1/mizan-push`, {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json', apikey: supabaseAnonKey, Authorization: `Bearer ${token}` },
      body,
    }).catch(() => {
      lastSyncedBody = null;
    });
    return true;
  }

  const { error } = await supabase.functions.invoke('mizan-push', { body: JSON.parse(body) });
  if (error) throw error;
  lastSyncedBody = body;
  return true;
}
