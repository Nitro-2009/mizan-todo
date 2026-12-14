import { useEffect, useMemo, useState } from 'react';
import { formatCountdown, getNextPrayer, toMinutes } from '../utils/storage';

/**
 * Quyosh yo'li: quyosh osmonda qayerdaligi va namoz vaqtlari shu yo'lning qaysi nuqtasida
 * ekanligi animatsiya bilan ko'rsatiladi. Quyosh hozirgi vaqtga qarab harakatlanadi.
 */

const W = 360;
const H = 150;
const HORIZON = 104; // ufq chizig'i (y)
const AMP_DAY = 78; // kunduzgi yoy balandligi
const AMP_NIGHT = 30; // ufq ostidagi chuqurlik

const LABEL = {
  bomdod: { dy: 16, anchor: 'start', dx: -4 },
  peshin: { dy: -12, anchor: 'middle', dx: 0 },
  asr: { dy: -12, anchor: 'middle', dx: 4 },
  shom: { dy: -10, anchor: 'start', dx: 7 },
  xufton: { dy: 16, anchor: 'end', dx: 4 },
};

function nowMinutes() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
}

export default function SunPath({ prayers, sunrise, fasting = false }) {
  const [now, setNow] = useState(nowMinutes);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(nowMinutes()), 30 * 1000);
    const t = setTimeout(() => setEntered(true), 60);
    return () => {
      clearInterval(id);
      clearTimeout(t);
    };
  }, []);

  const geo = useMemo(() => {
    const byId = Object.fromEntries(prayers.map((p) => [p.id, toMinutes(p.time)]));
    const fajr = byId.bomdod ?? 6 * 60;
    const set = byId.shom ?? 18 * 60; // shom = quyosh botishi
    const isha = byId.xufton ?? set + 80;
    // Quyosh chiqishi: taqvimdan; bo'lmasa bomdoddan ~1,5 soat keyin (taxminiy)
    const rise = toMinutes(sunrise) ?? Math.min(fajr + 88, (byId.peshin ?? 12 * 60) - 60);

    const start = fajr - 50;
    const end = isha + 50;
    const x = (m) => 14 + ((m - start) / (end - start)) * (W - 28);
    const alt = (m) => {
      if (m >= rise && m <= set) return Math.sin((Math.PI * (m - rise)) / (set - rise));
      const d = m < rise ? rise - m : m - set;
      const D = m < rise ? rise - start : end - set;
      return -(AMP_NIGHT / AMP_DAY) * Math.sin((Math.PI / 2) * Math.min(1, d / D));
    };
    const y = (m) => HORIZON - alt(m) * AMP_DAY;
    const pt = (m) => [x(m), y(m)];

    const path = [];
    for (let m = start; m <= end; m += (end - start) / 120) {
      const [px, py] = pt(m);
      path.push(`${path.length ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`);
    }
    // Ro'za vaqti (bomdoddan shomgacha) — Ramazonda alohida belgilanadi
    const fast = [];
    for (let m = fajr; m <= set; m += (set - fajr) / 60) {
      const [px, py] = pt(m);
      fast.push(`${fast.length ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`);
    }
    return { start, end, rise, set, pt, alt, d: path.join(' '), fastD: fast.join(' ') };
  }, [prayers, sunrise]);

  const clamped = Math.min(geo.end, Math.max(geo.start, now));
  const altitude = geo.alt(clamped);
  const isDay = now >= geo.rise && now <= geo.set;
  // Tunda oy osmonda o'ngdan chapga suzadi (botishdan ertangi chiqishgacha)
  const nightLen = geo.rise + 1440 - geo.set;
  const nightP = (((now - geo.set) % 1440) + 1440) % 1440 / nightLen;
  const [sx, sy] = !entered
    ? geo.pt(isDay ? geo.rise : geo.set)
    : isDay
    ? geo.pt(clamped)
    : [W - 40 - Math.min(1, nightP) * (W - 80), 40 - Math.sin(Math.PI * Math.min(1, nightP)) * 16];
  const nightLevel = isDay ? 0 : Math.min(1, -altitude / (AMP_NIGHT / AMP_DAY));
  const dusk = Math.max(0, 1 - Math.abs(altitude) * 4); // ufqqa yaqin — shafaq

  const next = getNextPrayer(prayers);
  const fmt = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;

  return (
    <div className="sunpath relative mt-3.5 overflow-hidden rounded-2xl border border-slate-200/70 dark:border-slate-800">
      {/* Osmon: kun / shafaq / tun */}
      <div className="absolute inset-0 bg-gradient-to-b from-sky-400/60 via-sky-200/40 to-amber-100/40 dark:from-sky-900/70 dark:via-slate-900/40 dark:to-slate-950/40" />
      <div
        className="absolute inset-0 bg-gradient-to-b from-orange-400/50 via-rose-400/25 to-transparent transition-opacity duration-[1500ms]"
        style={{ opacity: dusk * 0.9 }}
      />
      <div
        className="absolute inset-0 bg-gradient-to-b from-[#060a1c] via-[#0b1433] to-[#121a3a] transition-opacity duration-[1500ms]"
        style={{ opacity: nightLevel * 0.92 }}
      />

      <svg viewBox={`0 0 ${W} ${H}`} className="relative block w-full" role="img" aria-label="Quyosh yo‘li va namoz vaqtlari">
        <defs>
          <radialGradient id="sun-glow">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#fbbf24" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="path-grad" x1="0" x2="1">
            <stop offset="0%" stopColor="#818cf8" />
            <stop offset="30%" stopColor="#fbbf24" />
            <stop offset="70%" stopColor="#f97316" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>
          <clipPath id="above">
            <rect x="0" y="0" width={W} height={HORIZON} />
          </clipPath>
        </defs>

        {/* Yulduzlar (tunda) */}
        <g style={{ opacity: nightLevel }} className="transition-opacity duration-[1500ms]">
          {[
            [30, 22], [72, 40], [118, 16], [160, 34], [204, 12], [248, 30], [292, 18], [330, 42], [96, 64], [268, 60],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r={i % 3 ? 1 : 1.4} fill="#fff" className="sun-star" style={{ animationDelay: `${i * 0.37}s` }} />
          ))}
        </g>

        {/* Yo'l */}
        <path d={geo.d} fill="none" stroke="url(#path-grad)" strokeWidth="2" strokeDasharray="3 5" strokeLinecap="round" opacity="0.55" />
        <path d={geo.d} fill="none" stroke="url(#path-grad)" strokeWidth="2.5" strokeLinecap="round" clipPath="url(#above)" className="sun-path-draw" />

        {fasting && (
          <>
            <path d={geo.fastD} fill="none" stroke="#10b981" strokeWidth="8" strokeLinecap="round" opacity="0.22" />
            <text x="12" y="16" className="text-[9px] font-bold fill-emerald-600 dark:fill-emerald-300">
              🌙 Ro‘za vaqti
            </text>
          </>
        )}

        {/* Ufq */}
        <line x1="0" x2={W} y1={HORIZON} y2={HORIZON} className="stroke-slate-400/50 dark:stroke-slate-500/40" strokeWidth="1" />
        <rect x="0" y={HORIZON} width={W} height={H - HORIZON} className="fill-slate-900/[0.06] dark:fill-black/25" />

        {/* Namoz nuqtalari */}
        {prayers.map((p) => {
          const m = toMinutes(p.time);
          if (m === null) return null;
          const [px, py] = geo.pt(m);
          const l = LABEL[p.id] || { dy: -12, anchor: 'middle', dx: 0 };
          const isNext = next?.prayer?.id === p.id && !p.completed;
          return (
            <g key={p.id}>
              {isNext && <circle cx={px} cy={py} r="9" className="fill-amber-400/30 sun-ping" />}
              <circle
                cx={px}
                cy={py}
                r={isNext ? 5 : 4}
                className={p.completed ? 'fill-emerald-500' : isNext ? 'fill-amber-400' : 'fill-white dark:fill-slate-300'}
                stroke={p.completed ? '#065f46' : '#334155'}
                strokeWidth="1"
              />
              <text
                x={px + l.dx}
                y={py + l.dy}
                textAnchor={l.anchor}
                className={`text-[10px] font-bold ${
                  p.completed
                    ? 'fill-emerald-700 dark:fill-emerald-300'
                    : isNext
                    ? 'fill-amber-700 dark:fill-amber-300'
                    : 'fill-slate-700 dark:fill-slate-200'
                }`}
              >
                {p.name}
              </text>
            </g>
          );
        })}

        {/* Quyosh chiqishi belgisi */}
        <text x={geo.pt(geo.rise)[0]} y={HORIZON + 13} textAnchor="middle" className="text-[9px] font-semibold fill-amber-600 dark:fill-amber-400">
          ☀ {fmt(geo.rise)}
        </text>

        {/* Quyosh / Oy */}
        <g className="sun-body" style={{ transform: `translate(${sx}px, ${sy}px)` }}>
          {isDay ? (
            <>
              <circle r="22" fill="url(#sun-glow)" className="sun-pulse" />
              <g className="sun-rays">
                {Array.from({ length: 8 }, (_, i) => (
                  <line key={i} x1="0" y1="-11" x2="0" y2="-15" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" transform={`rotate(${i * 45})`} />
                ))}
              </g>
              <circle r="8" fill="#fbbf24" stroke="#f59e0b" strokeWidth="1.5" />
            </>
          ) : (
            <>
              <circle r="16" fill="#c7d2fe" opacity="0.18" className="sun-pulse" />
              <circle r="7.5" fill="#e0e7ff" />
              <circle r="6.5" cx="3.6" cy="-2.4" fill="#0b1433" />
            </>
          )}
        </g>
      </svg>

      {/* Pastki qator */}
      <div className="relative flex items-center justify-between gap-2 px-3 pb-2.5 -mt-1 text-[11px] font-semibold">
        <span className={nightLevel > 0.5 ? 'text-indigo-200' : 'text-slate-600 dark:text-slate-300'}>
          {isDay ? `🌇 Quyosh botishi ${fmt(geo.set)}` : `🌅 Quyosh chiqishi ${fmt(geo.rise)}`}
        </span>
        {next && (
          <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-amber-700 dark:text-amber-300">
            {next.prayer.name} · {formatCountdown(next.diffMinutes)} qoldi
          </span>
        )}
      </div>
    </div>
  );
}
