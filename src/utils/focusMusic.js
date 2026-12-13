// Fokus rejimi uchun tinchlantiruvchi fon musiqasi.
// Ovozlar Web Audio orqali real vaqtda yaratiladi (faqat yumshoq sinus/uchburchak to'lqinlar,
// aks-sado va yuqori chastotalarni kesuvchi filtr bilan). Istasangiz — o'z musiqa faylingiz.

export const SOUNDSCAPES = [
  { id: 'piano', emoji: '🎹', label: 'Sokin pianino', hint: 'Sekin, yumshoq pianino notalari' },
  { id: 'rain', emoji: '🌧️', label: 'Yomg‘ir', hint: 'Bir tekis, mayin yomg‘ir shovqini' },
  { id: 'bowls', emoji: '🔔', label: 'Kuylovchi kosalar', hint: 'Uzoq sado beruvchi kosa tovushlari' },
  { id: 'ocean', emoji: '🌊', label: 'Dengiz', hint: 'Sekin kelib-ketuvchi to‘lqinlar' },
  { id: 'space', emoji: '🌌', label: 'Kosmik', hint: 'Iliq, sekin o‘zgaruvchi akkordlar' },
  { id: 'own', emoji: '🎵', label: 'O‘z musiqam', hint: 'Qurilmangizdagi musiqa fayli' },
];

/** Vazifa toifasiga mos ovoz manzarasi */
export const SOUNDSCAPE_BY_CATEGORY = {
  ish: 'piano',
  oqish: 'rain',
  shaxsiy: 'space',
  sogliq: 'ocean',
  boshqa: 'bowls',
};

const PREF_KEY = 'mizan_focus_music_v2';

export function readMusicPrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem(PREF_KEY) || '{}');
    return { muted: Boolean(raw.muted), volume: Number.isFinite(raw.volume) ? raw.volume : 0.5 };
  } catch {
    return { muted: false, volume: 0.5 };
  }
}

export function saveMusicPrefs(prefs) {
  try {
    localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

/* ----------------------------- O'z musiqam (IndexedDB) ----------------------------- */

const DB_NAME = 'mizan-media';
const STORE = 'files';
const OWN_KEY = 'focus-music';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveOwnMusic(file) {
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put({ blob: file, name: file.name, type: file.type }, OWN_KEY);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function loadOwnMusic() {
  try {
    const db = await openDb();
    const rec = await new Promise((resolve, reject) => {
      const req = db.transaction(STORE).objectStore(STORE).get(OWN_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return rec;
  } catch {
    return null;
  }
}

/* ----------------------------- audio zanjiri ----------------------------- */

let ctx = null;
let master = null; // ovoz balandligi
let input = null; // barcha manzaralar shu yerga ulanadi
let current = null; // { id, bus, scape }

function impulseResponse(c, seconds = 4, decay = 2.5) {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** decay;
  }
  return buf;
}

function getCtx() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!ctx) {
    ctx = new Ctx();
    master = ctx.createGain();
    master.gain.value = 0;
    // yumshatish: yuqori chastotalarni kesish + yengil kompressor
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 4200;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -22;
    comp.ratio.value = 3;
    input = ctx.createGain();
    // quruq + aks-sado
    const reverb = ctx.createConvolver();
    reverb.buffer = impulseResponse(ctx);
    const wet = ctx.createGain();
    wet.gain.value = 0.45;
    const dry = ctx.createGain();
    dry.gain.value = 0.75;
    input.connect(dry);
    input.connect(reverb);
    reverb.connect(wet);
    dry.connect(tone);
    wet.connect(tone);
    tone.connect(comp);
    comp.connect(master);
    master.connect(ctx.destination);
  }
  return ctx;
}

/** Foydalanuvchi bosgan zahoti chaqiriladi (iPhone ovozni faqat bosishdan keyin ruxsat beradi) */
export function primeFocusMusic() {
  const c = getCtx();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

/* ----------------------------- tovush bloklari ----------------------------- */

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

function noiseBuffer(c, kind, seconds = 6) {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'brown') {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    } else {
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.963 * b1 + w * 0.2965164;
      b2 = 0.57 * b2 + w * 1.0526913;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11;
    }
  }
  return buf;
}

function noiseLayer(c, out, kind, vol, lp, hp) {
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, kind);
  src.loop = true;
  let node = src;
  for (const [type, f] of [['lowpass', lp], ['highpass', hp]]) {
    if (!f) continue;
    const flt = c.createBiquadFilter();
    flt.type = type;
    flt.frequency.value = f;
    node.connect(flt);
    node = flt;
  }
  const g = c.createGain();
  g.gain.value = vol;
  node.connect(g);
  g.connect(out);
  src.start();
  return { src, gain: g, stop: (t) => src.stop(t) };
}

/** Yumshoq pianino notasi: sekin so'nuvchi sinus + ozgina garmonika */
function piano(c, out, freq, t, vol = 0.09) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 4.5);
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(2400, t);
  lp.frequency.exponentialRampToValueAtTime(700, t + 3);
  g.connect(lp);
  lp.connect(out);
  [
    [1, 1, 'sine'],
    [2, 0.18, 'sine'],
    [3, 0.05, 'triangle'],
  ].forEach(([m, a, type]) => {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = freq * m;
    const og = c.createGain();
    og.gain.value = a;
    o.connect(og);
    og.connect(g);
    o.start(t);
    o.stop(t + 4.7);
  });
}

/** Kuylovchi kosa: noharmonik partiallar, juda uzoq so'nish, yengil "to'lqinlanish" */
function bowl(c, out, freq, t, vol = 0.06) {
  [
    [1, 1, 12],
    [2.76, 0.4, 8],
    [5.4, 0.12, 5],
  ].forEach(([ratio, amp, dur], k) => {
    [0, 1.2].forEach((beat) => {
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq * ratio + beat * (k + 1);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * amp, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + dur + 0.1);
    });
  });
}

/** Sekin almashinadigan iliq akkordlar (faqat sinus va uchburchak) */
function warmPad(c, out, vol = 0.035) {
  const g = c.createGain();
  g.gain.value = vol;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 900;
  lp.connect(g);
  g.connect(out);
  const voices = [0, 1, 2, 3].map((i) => {
    const o = c.createOscillator();
    o.type = i % 2 ? 'triangle' : 'sine';
    o.detune.value = (i - 1.5) * 4;
    o.frequency.value = 220;
    o.connect(lp);
    o.start();
    return o;
  });
  return {
    setChord(freqs, t) {
      voices.forEach((o, i) => o.frequency.setTargetAtTime(freqs[i % freqs.length], t, 2.5));
    },
    stop(t) {
      voices.forEach((o) => o.stop(t));
    },
  };
}

/* ----------------------------- ovoz manzaralari ----------------------------- */

function buildScape(id, c, out, ownUrl) {
  const timers = [];
  const nodes = [];
  const every = (ms, fn) => {
    fn();
    timers.push(setInterval(fn, ms));
  };

  if (id === 'piano') {
    // C major pentatonika, sekin "o'ylanayotgan" kuy + juda past fon akkordi
    const pad = warmPad(c, out, 0.02);
    nodes.push(pad);
    const chords = [
      [48, 55, 60, 64],
      [45, 52, 57, 60],
      [41, 48, 53, 57],
      [43, 50, 55, 59],
    ];
    const scale = [60, 62, 64, 67, 69, 72, 74, 76];
    let bar = 0;
    let idx = 3;
    every(9600, () => {
      const t0 = c.currentTime + 0.1;
      pad.setChord(chords[bar % 4].map(hz), t0);
      piano(c, out, hz(chords[bar % 4][0]), t0, 0.06); // bas
      // to'rtta sekin nota — kuy qadam-baqadam yuradi
      for (let k = 0; k < 4; k++) {
        if (Math.random() < 0.2) continue;
        idx = Math.max(0, Math.min(scale.length - 1, idx + [-2, -1, 1, 2][Math.floor(Math.random() * 4)]));
        piano(c, out, hz(scale[idx]), t0 + 0.6 + k * 2.3 + Math.random() * 0.2, 0.07);
      }
      bar++;
    });
  } else if (id === 'rain') {
    // faqat bir tekis yomg'ir — keskin tovushlarsiz
    const rain = noiseLayer(c, out, 'pink', 0.5, 2600, 350);
    nodes.push(rain);
    nodes.push(noiseLayer(c, out, 'brown', 0.18, 300));
    every(7000, () => {
      const t = c.currentTime;
      rain.gain.gain.setTargetAtTime(0.38 + Math.random() * 0.2, t, 2.5);
    });
  } else if (id === 'bowls') {
    nodes.push(noiseLayer(c, out, 'brown', 0.06, 250));
    const notes = [hz(50), hz(55), hz(57), hz(62)];
    every(8000, () => {
      bowl(c, out, notes[Math.floor(Math.random() * notes.length)], c.currentTime + 0.1 + Math.random());
    });
  } else if (id === 'ocean') {
    const wave = noiseLayer(c, out, 'pink', 0.02, 900, 80);
    nodes.push(wave);
    nodes.push(noiseLayer(c, out, 'brown', 0.08, 200));
    every(10000, () => {
      const t = c.currentTime + 0.05;
      const len = 8 + Math.random() * 2;
      wave.gain.gain.cancelScheduledValues(t);
      wave.gain.gain.setValueAtTime(Math.max(wave.gain.gain.value, 0.02), t);
      wave.gain.gain.linearRampToValueAtTime(0.42, t + len * 0.4);
      wave.gain.gain.linearRampToValueAtTime(0.02, t + len);
    });
  } else if (id === 'space') {
    const pad = warmPad(c, out, 0.05);
    nodes.push(pad);
    const chords = [
      [45, 52, 57, 64],
      [41, 48, 57, 60],
      [43, 50, 55, 62],
      [40, 47, 55, 59],
    ];
    let i = 0;
    every(16000, () => {
      pad.setChord(chords[i % 4].map(hz), c.currentTime + 0.1);
      if (Math.random() < 0.6) bowl(c, out, hz(chords[i % 4][3] + 12), c.currentTime + 5, 0.02);
      i++;
    });
  } else if (id === 'own' && ownUrl) {
    const audio = new Audio(ownUrl);
    audio.loop = true;
    audio.crossOrigin = 'anonymous';
    const src = c.createMediaElementSource(audio);
    // o'z musiqasiga aks-sado kerak emas — to'g'ridan-to'g'ri master'ga
    src.connect(master);
    audio.play().catch(() => {});
    nodes.push({
      stop: () => {
        audio.pause();
        src.disconnect();
        URL.revokeObjectURL(ownUrl);
      },
      pause: () => audio.pause(),
      resume: () => audio.play().catch(() => {}),
    });
  }

  return {
    stop(at) {
      timers.forEach(clearInterval);
      nodes.forEach((n) => {
        try {
          n.stop(at);
        } catch {
          // allaqachon to'xtagan
        }
      });
    },
    pause: () => nodes.forEach((n) => n.pause?.()),
    resume: () => nodes.forEach((n) => n.resume?.()),
  };
}

/* ----------------------------- boshqaruv ----------------------------- */

function targetVolume() {
  const { muted, volume } = readMusicPrefs();
  return muted ? 0 : Math.max(0, Math.min(1, volume));
}

/** Musiqani boshlash. "own" uchun avval faylni IndexedDB'dan yuklaydi. */
export async function startFocusMusic(id) {
  const c = getCtx();
  if (!c) return false;
  if (c.state === 'suspended') c.resume().catch(() => {});
  if (current?.id === id) {
    resumeFocusMusic();
    return true;
  }
  let ownUrl = null;
  if (id === 'own') {
    const rec = await loadOwnMusic();
    if (!rec?.blob) return false;
    ownUrl = URL.createObjectURL(rec.blob);
  }
  const now = c.currentTime;
  if (current) {
    const old = current;
    old.bus.gain.setTargetAtTime(0.0001, now, 0.5);
    old.scape.stop(now + 2.5);
    setTimeout(() => old.bus.disconnect(), 3000);
  }
  const bus = c.createGain();
  bus.gain.setValueAtTime(0.0001, now);
  bus.gain.exponentialRampToValueAtTime(1, now + 3);
  bus.connect(input);
  current = { id, bus, scape: buildScape(id, c, bus, ownUrl) };
  master.gain.cancelScheduledValues(now);
  master.gain.setTargetAtTime(targetVolume(), now, 0.8);
  return true;
}

export function pauseFocusMusic() {
  if (!ctx || !master) return;
  master.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
  current?.scape.pause();
}

export function resumeFocusMusic() {
  if (!ctx || !master) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  current?.scape.resume();
  master.gain.setTargetAtTime(targetVolume(), ctx.currentTime, 0.5);
}

/** Ovoz balandligi yoki ovozsiz rejim o'zgarganda */
export function applyMusicPrefs() {
  if (!ctx || !master || !current) return;
  master.gain.setTargetAtTime(targetVolume(), ctx.currentTime, 0.15);
}

export function stopFocusMusic(fadeSeconds = 1.5) {
  if (!ctx || !current) return;
  const now = ctx.currentTime;
  const { scape, bus } = current;
  bus.gain.cancelScheduledValues(now);
  bus.gain.setValueAtTime(Math.max(bus.gain.value, 0.0001), now);
  bus.gain.exponentialRampToValueAtTime(0.0001, now + fadeSeconds);
  scape.stop(now + fadeSeconds + 0.1);
  setTimeout(() => bus.disconnect(), (fadeSeconds + 0.3) * 1000);
  current = null;
}
