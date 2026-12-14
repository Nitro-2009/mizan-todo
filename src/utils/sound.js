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
  // Telefonda yengil "tiq" tebranish — tabiiy ilovadek his
  try {
    navigator.vibrate?.([12, 40, 18]);
  } catch {
    // ignore
  }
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
 * Kunning barcha namozlari ado etilganda — tantanali, ammo mayin qo'ng'iroqli kuy
 * (oddiy namoz ohangidan farqli: uzunroq, ko'tariluvchi va aks-sadoli)
 */
export function playAllPrayersDone() {
  const ctx = getAudioContext();
  if (!ctx) return false;
  const now = ctx.currentTime;
  // D – F# – A – D – F# – A (yuqoriga ko'tariluvchi arpedjio), so'ng yumshoq akkord
  const run = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0];
  run.forEach((f, i) => {
    const t = now + i * 0.18;
    playTone(ctx, f, t, 1.6, 0.12, 'sine');
    playTone(ctx, f * 2, t, 0.9, 0.025, 'triangle');
    // aks-sado
    playTone(ctx, f, t + 0.45, 1.2, 0.035, 'sine');
  });
  const chordAt = now + run.length * 0.18 + 0.25;
  [293.66, 440.0, 587.33, 739.99].forEach((f) => playTone(ctx, f, chordAt, 3.2, 0.07, 'sine'));
  return true;
}
