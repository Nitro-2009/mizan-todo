import { useEffect } from 'react';

// Markazdan tarqaluvchi yulduzlar yo'nalishi
const BURST = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2;
  const dist = 120 + (i % 3) * 40;
  return { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, delay: (i % 4) * 0.06, size: 10 + (i % 3) * 5 };
});

/** Barcha namozlar ado etilganda — matnsiz, qisqa tantanali animatsiya (o'zi yopiladi) */
export default function PrayersComplete({ onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3500);
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div
      className="prayers-done-fade fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm cursor-pointer"
      onClick={onClose}
      aria-hidden="true"
    >
      <div className="relative flex h-40 w-40 items-center justify-center">
        <span className="prayers-ring absolute inset-0 rounded-full border-2 border-amber-300/70" />
        <span className="prayers-ring absolute inset-0 rounded-full border border-amber-200/50" style={{ animationDelay: '0.35s' }} />
        <span className="ob-glow absolute inset-4 rounded-full bg-amber-400/30 blur-2xl" />
        {BURST.map((s, i) => (
          <span
            key={i}
            className="prayers-burst absolute text-amber-200"
            style={{ '--x': `${s.x}px`, '--y': `${s.y}px`, fontSize: s.size, animationDelay: `${0.15 + s.delay}s` }}
          >
            ✦
          </span>
        ))}
        <span className="ob-pop relative text-7xl drop-shadow-[0_0_25px_rgba(251,191,36,0.6)]">🌙</span>
      </div>
    </div>
  );
}
