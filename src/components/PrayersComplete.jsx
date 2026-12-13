import { useEffect, useMemo } from 'react';

const WISHES = [
  'Alloh bugungi barcha namozlaringizni qabul qilsin, duolaringizni ijobat etsin!',
  'Ma’shaalloh! 5 mahal namoz ado etildi. Alloh savobingizni ziyoda qilsin.',
  'Qalbingizga xotirjamlik, xonadoningizga baraka, rizqingizga kenglik tilaymiz.',
  'Alloh sizni doimo shu yo‘lda sobitqadam qilsin va ertangi kuningizni bundan ham go‘zal qilsin.',
  'Har bir sajdangiz sizni Rabbingizga yanada yaqinlashtirsin. Qabul bo‘lsin!',
  'Bugungi kuningiz barakali o‘tdi. Alloh oilangizni ham o‘z rahmatida qilsin.',
];

const STARS = Array.from({ length: 18 }, (_, i) => ({
  left: (i * 37) % 100,
  top: (i * 53) % 70,
  delay: (i % 6) * 0.35,
  size: 6 + (i % 4) * 3,
}));

/** Barcha namozlar ado etilganda ko'rsatiladigan tabrik oynasi */
export default function PrayersComplete({ userName, onClose }) {
  const wish = useMemo(() => WISHES[Math.floor(Math.random() * WISHES.length)], []);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/75 p-5 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="ob-pop relative w-full max-w-sm overflow-hidden rounded-[2rem] border border-amber-400/30 bg-gradient-to-b from-[#0b1430] via-[#0a1024] to-[#070b14] p-7 text-center text-white shadow-2xl shadow-amber-500/20"
      >
        {STARS.map((s, i) => (
          <span
            key={i}
            className="prayer-star pointer-events-none absolute text-amber-200"
            style={{ left: `${s.left}%`, top: `${s.top}%`, fontSize: s.size, animationDelay: `${s.delay}s` }}
          >
            ✦
          </span>
        ))}

        <div className="relative mx-auto mb-4 flex h-24 w-24 items-center justify-center">
          <span className="ob-glow absolute inset-0 rounded-full bg-amber-400/25 blur-xl" />
          <span className="relative text-6xl">🌙</span>
        </div>

        <div className="relative font-[serif] text-2xl leading-relaxed text-amber-200" dir="rtl" lang="ar">
          تَقَبَّلَ اللهُ مِنَّا وَمِنْكُمْ
        </div>
        <div className="relative mt-1 text-[11px] uppercase tracking-[0.2em] text-amber-300/70">
          Taqabbalallohu minna va minkum
        </div>

        <h3 className="relative mt-5 text-xl font-extrabold">
          {userName ? `${userName}, barakalla!` : 'Barakalla!'}
        </h3>
        <p className="relative mt-1 text-sm text-slate-300">Bugungi 5 mahal namozning barchasi ado etildi.</p>
        <p className="relative mt-4 rounded-2xl border border-amber-400/20 bg-amber-400/10 p-3.5 text-sm leading-relaxed text-amber-50">
          🤲 {wish}
        </p>

        <button
          onClick={onClose}
          className="relative mt-6 w-full rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/30 active:scale-[0.98] cursor-pointer"
        >
          Omin 🤲
        </button>
      </div>
    </div>
  );
}
