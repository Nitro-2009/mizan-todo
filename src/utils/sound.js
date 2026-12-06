// Web Audio API yordamida internetsiz ishlaydigan mayin eslatma ovozlari

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(ctx, freq, startTime, duration, volume = 0.18, type = 'sine') {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.05);
}

/**
 * Namoz vaqti kirganda chalinadigan mayin, xotirjam 4-notali ohang
 */
export function playPrayerChime() {
  const ctx = getAudioContext();
  if (!ctx) return false;

  const now = ctx.currentTime;
  // Hijoz/mayin uyg'un notalar (D4 - F4 - F#4 - A4 - D5)
  const notes = [
    { freq: 293.66, delay: 0.0, dur: 0.9, vol: 0.18 },
    { freq: 369.99, delay: 0.35, dur: 0.9, vol: 0.16 },
    { freq: 440.0, delay: 0.7, dur: 1.1, vol: 0.18 },
    { freq: 587.33, delay: 1.1, dur: 1.6, vol: 0.2 },
  ];

  notes.forEach((n) => {
    playTone(ctx, n.freq, now + n.delay, n.dur, n.vol, 'sine');
    // Yengil garmonik aks-sado
    playTone(ctx, n.freq * 2, now + n.delay, n.dur * 0.7, n.vol * 0.2, 'triangle');
  });

  return true;
}

/**
 * Vazifa yoki fokus tugaganda chalinadigan qisqa yoqimli ovoz
 */
export function playSoftSuccess() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, 523.25, now, 0.25, 0.1, 'sine');
  playTone(ctx, 659.25, now + 0.12, 0.35, 0.12, 'sine');
}

/**
 * Vazifa vaqti kelganda chalinadigan tiniq eslatma ohangi
 */
export function playTaskChime() {
  const ctx = getAudioContext();
  if (!ctx) return false;
  const now = ctx.currentTime;
  playTone(ctx, 587.33, now, 0.25, 0.14, 'sine');
  playTone(ctx, 783.99, now + 0.14, 0.35, 0.16, 'sine');
  playTone(ctx, 987.77, now + 0.28, 0.5, 0.14, 'sine');
  return true;
}

/**
 * Brauzer yoki PWA tizim bildirishnomasini yuborish (havola bilan)
 */
export async function sendPrayerNotification(prayer) {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const title = `Namoz vaqti: ${prayer.name} (${prayer.time})`;
  const body = prayer.note
    ? `${prayer.note} — Ilovani ochish uchun bosing`
    : `${prayer.rakat || 'Namoz vaqti kirdi'} — Ilovani ochish uchun bosing`;

  const options = {
    body,
    icon: '/icon.svg',
    badge: '/icon.svg',
    tag: `mizan-prayer-${prayer.id}`,
    renotify: true,
    vibrate: [200, 100, 200],
    data: { url: '/?source=prayer-reminder#namoz' },
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && reg.showNotification) {
        await reg.showNotification(title, options);
        return true;
      }
    }
    const notif = new Notification(title, options);
    notif.onclick = () => {
      window.focus();
      window.location.hash = '#namoz';
      notif.close();
    };
    return true;
  } catch {
    return false;
  }
}

/**
 * Rejalangan vazifa vaqti kelganda tizim bildirishnomasini yuborish
 */
export async function sendTaskNotification(task) {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const title = `Vazifa vaqti: ${task.title}`;
  const body = `${task.scheduledTime} · Davomiyligi: ${task.duration} daqiqa — Boshlash uchun bosing`;

  const options = {
    body,
    icon: '/icon.svg',
    badge: '/icon.svg',
    tag: `mizan-task-${task.id}`,
    renotify: true,
    vibrate: [150, 80, 150],
    data: { url: '/?source=task-reminder#vazifalar' },
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && reg.showNotification) {
        await reg.showNotification(title, options);
        return true;
      }
    }
    const notif = new Notification(title, options);
    notif.onclick = () => {
      window.focus();
      window.location.hash = '#vazifalar';
      notif.close();
    };
    return true;
  } catch {
    return false;
  }
}
