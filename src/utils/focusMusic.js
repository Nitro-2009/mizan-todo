// Fokus rejimi uchun sokin fon musiqasi — Web Audio API orqali real vaqtda yaratiladi.
// Internet va audio fayllar kerak emas; har bir vazifa turiga o'z "ovoz manzarasi".

export const SOUNDSCAPES = [
  { id: 'deep', emoji: '🎹', label: 'Chuqur ish', hint: 'Iliq akkordlar va mayin shovqin' },
  { id: 'rain', emoji: '🌧️', label: 'Yomg‘ir', hint: 'Yomg‘ir va kamdan-kam pianino' },
  { id: 'warm', emoji: '🎐', label: 'Iliq kayfiyat', hint: 'Musiqa qutisi va yumshoq fon' },
  { id: 'ocean', emoji: '🌊', label: 'Dengiz', hint: 'To‘lqinlar va past qo‘ng‘iroq' },
  { id: 'noise', emoji: '🌫️', label: 'Sokin shovqin', hint: 'Jigarrang shovqin — chalg‘ituvchi ovozlarni yopadi' },
];

/** Vazifa toifasiga mos ovoz manzarasi */
export const SOUNDSCAPE_BY_CATEGORY = {
  ish: 'deep',
  oqish: 'rain',
  shaxsiy: 'warm',
  sogliq: 'ocean',
  boshqa: 'noise',
};

const PREF_KEY = 'mizan_focus_music_v1';

export function readMusicPrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem(PREF_KEY) || '{}');
    return { muted: Boolean(raw.muted), volume: Number.isFinite(raw.volume) ? raw.volume : 0.6 };
  } catch {
    return { muted: false, volume: 0.6 };
  }
}

export function saveMusicPrefs(prefs) {
  try {
    localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

let ctx = null;
let master = null;
let current = null; // { id, stop() }

function getCtx() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!ctx) {
    ctx = new Ctx();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
  }
  return ctx;
}

/** Foydalanuvchi bosgan zahoti chaqiriladi (iPhone ovozni faqat bosishdan keyin ruxsat beradi) */
export function primeFocusMusic() {
  const c = getCtx();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

/* ----------------------------- yordamchi bloklar ----------------------------- */

function noiseBuffer(c, kind = 'brown', seconds = 4) {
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
    } else if (kind === 'pink') {
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.963 * b1 + w * 0.2965164;
      b2 = 0.57 * b2 + w * 1.0526913;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.12;
    } else {
      d[i] = w * 0.5;
    }
  }
  return buf;
}

function loopNoise(c, out, kind, gainValue, filter) {
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, kind);
  src.loop = true;
  const g = c.createGain();
  g.gain.value = gainValue;
  let node = src;
  if (filter) {
    const f = c.createBiquadFilter();
    f.type = filter.type;
    f.frequency.value = filter.freq;
    f.Q.value = filter.q ?? 0.7;
    node.connect(f);
    node = f;
  }
  node.connect(g);
  g.connect(out);
  src.start();
  return { src, gain: g };
}

/** Yumshoq "pianino / qo'ng'iroq" notasi */
function pluck(c, out, freq, t, { vol = 0.12, decay = 2.6, bright = 0.25, type = 'sine' } = {}) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  g.connect(out);
  [
    [1, 1],
    [2, bright],
    [3, bright * 0.35],
  ].forEach(([mult, amp]) => {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = freq * mult;
    const og = c.createGain();
    og.gain.value = amp;
    o.connect(og);
    og.connect(g);
    o.start(t);
    o.stop(t + decay + 0.1);
  });
}

/** Sekin almashinadigan akkordlar (pad) — 3 ta ovoz, har biri 2 ta biroz farqli osilator */
function createPad(c, out, { vol = 0.05, cutoff = 900, type = 'sawtooth' } = {}) {
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  filter.Q.value = 0.4;
  const g = c.createGain();
  g.gain.value = vol;
  filter.connect(g);
  g.connect(out);
  // filtrni sekin "nafas oldirish"
  const lfo = c.createOscillator();
  lfo.frequency.value = 0.05;
  const lfoGain = c.createGain();
  lfoGain.gain.value = cutoff * 0.35;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start();

  const voices = [0, 1, 2].map(() =>
    [-6, 6].map((detune) => {
      const o = c.createOscillator();
      o.type = type;
      o.detune.value = detune;
      o.frequency.value = 220;
      o.connect(filter);
      o.start();
      return o;
    })
  );
  return {
    setChord(freqs, t, glide = 2.5) {
      voices.forEach((pair, i) =>
        pair.forEach((o) => {
          o.frequency.cancelScheduledValues(t);
          o.frequency.setTargetAtTime(freqs[i % freqs.length], t, glide / 3);
        })
      );
    },
    stop(t) {
      voices.flat().forEach((o) => o.stop(t));
      lfo.stop(t);
    },
  };
}

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/* ----------------------------- ovoz manzaralari ----------------------------- */

function buildScape(id, c, out) {
  const timers = [];
  const nodes = [];
  const every = (ms, fn) => {
    fn();
    timers.push(setInterval(fn, ms));
  };

  if (id === 'deep') {
    // Cmaj7 – Am7 – Fmaj7 – G6, har biri ~12 soniya
    const chords = [
      [48, 55, 64],
      [45, 52, 60],
      [41, 52, 57],
      [43, 50, 59],
    ].map((ch) => ch.map(hz));
    const pad = createPad(c, out, { vol: 0.045, cutoff: 750 });
    nodes.push(pad);
    nodes.push(loopNoise(c, out, 'brown', 0.05, { type: 'lowpass', freq: 500 }).src);
    let i = 0;
    every(12000, () => {
      pad.setChord(chords[i % chords.length], c.currentTime + 0.05);
      // akkord ichidan bitta yumshoq nota
      const top = chords[i % chords.length][2] * 2;
      pluck(c, out, top, c.currentTime + 0.8 + Math.random(), { vol: 0.05, decay: 4, bright: 0.15 });
      i++;
    });
  } else if (id === 'rain') {
    nodes.push(loopNoise(c, out, 'pink', 0.22, { type: 'highpass', freq: 900 }).src);
    nodes.push(loopNoise(c, out, 'brown', 0.08, { type: 'lowpass', freq: 400 }).src);
    // tomchilar
    every(180, () => {
      if (Math.random() < 0.35) {
        const t = c.currentTime + Math.random() * 0.15;
        pluck(c, out, 2400 + Math.random() * 2600, t, { vol: 0.012, decay: 0.08, bright: 0 });
      }
    });
    // kamdan-kam pianino (D minor pentatonika)
    const scale = [62, 65, 67, 69, 72, 74, 77].map(hz);
    every(3500, () => {
      if (Math.random() < 0.6) {
        const f = scale[Math.floor(Math.random() * scale.length)];
        pluck(c, out, f, c.currentTime + Math.random() * 1.5, { vol: 0.07, decay: 3.5, bright: 0.2 });
      }
    });
  } else if (id === 'warm') {
    const pad = createPad(c, out, { vol: 0.03, cutoff: 600, type: 'triangle' });
    nodes.push(pad);
    const chords = [
      [53, 57, 60],
      [50, 57, 62],
      [46, 53, 58],
      [48, 55, 60],
    ];
    let bar = 0;
    every(8000, () => {
      const ch = chords[bar % chords.length];
      pad.setChord(ch.map(hz), c.currentTime + 0.05);
      // musiqa qutisi arpedjiosi
      const arp = [ch[0] + 24, ch[1] + 24, ch[2] + 24, ch[1] + 24, ch[2] + 26, ch[2] + 24];
      arp.forEach((m, k) => {
        if (Math.random() < 0.85) {
          pluck(c, out, hz(m), c.currentTime + 0.2 + k * 1.2, { vol: 0.045, decay: 2.2, bright: 0.4, type: 'triangle' });
        }
      });
      bar++;
    });
  } else if (id === 'ocean') {
    const wave = loopNoise(c, out, 'pink', 0.0, { type: 'lowpass', freq: 700 });
    nodes.push(wave.src);
    nodes.push(loopNoise(c, out, 'brown', 0.05, { type: 'lowpass', freq: 250 }).src);
    every(9000, () => {
      const t = c.currentTime + 0.05;
      const len = 7 + Math.random() * 2;
      wave.gain.gain.cancelScheduledValues(t);
      wave.gain.gain.setValueAtTime(0.03, t);
      wave.gain.gain.linearRampToValueAtTime(0.32, t + len * 0.45);
      wave.gain.gain.linearRampToValueAtTime(0.03, t + len);
    });
    every(14000, () => {
      if (Math.random() < 0.7) pluck(c, out, hz(57 + [0, 7, 12][Math.floor(Math.random() * 3)]), c.currentTime + 2, { vol: 0.05, decay: 6, bright: 0.1 });
    });
  } else {
    nodes.push(loopNoise(c, out, 'brown', 0.3, { type: 'lowpass', freq: 900 }).src);
    const pad = createPad(c, out, { vol: 0.012, cutoff: 300, type: 'sine' });
    pad.setChord([hz(38), hz(45), hz(50)], c.currentTime);
    nodes.push(pad);
  }

  return {
    stop(at) {
      timers.forEach(clearInterval);
      nodes.forEach((n) => {
        try {
          n.stop(at);
        } catch {
          // already stopped
        }
      });
    },
  };
}

/* ----------------------------- boshqaruv ----------------------------- */

function targetVolume() {
  const { muted, volume } = readMusicPrefs();
  return muted ? 0 : Math.max(0, Math.min(1, volume)) * 0.9;
}

export function startFocusMusic(id) {
  const c = getCtx();
  if (!c) return false;
  if (c.state === 'suspended') c.resume().catch(() => {});
  if (current?.id === id) {
    resumeFocusMusic();
    return true;
  }
  const now = c.currentTime;
  if (current) current.scape.stop(now + 0.05);
  // har bir manzara o'z gain'iga ulanadi — almashganda yumshoq o'tish
  const bus = c.createGain();
  bus.gain.setValueAtTime(0.0001, now);
  bus.gain.exponentialRampToValueAtTime(1, now + 2.5);
  bus.connect(master);
  current = { id, bus, scape: buildScape(id, c, bus) };
  master.gain.cancelScheduledValues(now);
  master.gain.setTargetAtTime(targetVolume(), now, 0.6);
  return true;
}

export function pauseFocusMusic() {
  if (!ctx || !master) return;
  master.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
}

export function resumeFocusMusic() {
  if (!ctx || !master) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  master.gain.setTargetAtTime(targetVolume(), ctx.currentTime, 0.4);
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
