import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Eye, EyeOff, Nfc, Pencil, Trash2 } from 'lucide-react';

export const CARD_THEMES = [
  { id: 'emerald', label: 'Zumrad', bg: 'linear-gradient(135deg,#022c22 0%,#047857 45%,#34d399 100%)', glow: '#10b981' },
  { id: 'midnight', label: 'Tun', bg: 'linear-gradient(135deg,#020617 0%,#1e293b 55%,#475569 100%)', glow: '#94a3b8' },
  { id: 'violet', label: 'Binafsha', bg: 'linear-gradient(135deg,#2e1065 0%,#6d28d9 50%,#c084fc 100%)', glow: '#8b5cf6' },
  { id: 'ocean', label: 'Okean', bg: 'linear-gradient(135deg,#082f49 0%,#0369a1 50%,#38bdf8 100%)', glow: '#0ea5e9' },
  { id: 'sunset', label: 'Shafaq', bg: 'linear-gradient(135deg,#431407 0%,#c2410c 50%,#fbbf24 100%)', glow: '#f97316' },
  { id: 'rose', label: 'Atirgul', bg: 'linear-gradient(135deg,#4c0519 0%,#be123c 50%,#fb7185 100%)', glow: '#f43f5e' },
  { id: 'gold', label: 'Oltin', bg: 'linear-gradient(135deg,#1c1917 0%,#78350f 40%,#d4a24c 75%,#fde68a 100%)', glow: '#eab308' },
];

export const CARD_SYSTEMS = [
  { id: 'uzcard', label: 'Uzcard' },
  { id: 'humo', label: 'Humo' },
  { id: 'visa', label: 'Visa' },
  { id: 'mastercard', label: 'Mastercard' },
  { id: 'other', label: 'Boshqa' },
];

/** 8600123412341234 → "8600 1234 1234 1234" */
export const formatCardNumber = (digits) => (digits || '').replace(/(.{4})/g, '$1 ').trim();

/** Raqam boshidan to'lov tizimini aniqlash */
export function detectCardSystem(digits) {
  const d = digits || '';
  if (/^8600|^5614/.test(d)) return 'uzcard';
  if (/^9860/.test(d)) return 'humo';
  if (/^4/.test(d)) return 'visa';
  if (/^5[1-5]|^2(2[2-9]|[3-6]\d|7[01]|720)/.test(d)) return 'mastercard';
  return null;
}

/** Luhn tekshiruvi — xato terilgan raqamni aniqlash uchun */
export function luhnValid(digits) {
  if (!/^\d{13,19}$/.test(digits || '')) return false;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let n = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return sum % 10 === 0;
}

export const cardTheme = (id) => CARD_THEMES.find((t) => t.id === id) || CARD_THEMES[0];

export const fmtSum = (n) => `${Math.round(Number(n) || 0).toLocaleString('ru-RU').replace(/[, ]/g, ' ')} so‘m`;

function SystemMark({ system }) {
  if (system === 'visa')
    return <span className="text-xl font-black italic tracking-tight text-white drop-shadow">VISA</span>;
  if (system === 'mastercard')
    return <span className="text-sm font-extrabold tracking-tight text-white drop-shadow">mastercard</span>;
  if (system === 'humo')
    return <span className="text-base font-extrabold tracking-[0.2em] text-white drop-shadow">HUMO</span>;
  if (system === 'uzcard')
    return <span className="text-base font-extrabold tracking-wide text-white drop-shadow">UZCARD</span>;
  return null;
}

function Chip() {
  return (
    <span className="relative block h-8 w-11 overflow-hidden rounded-md bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-600 shadow-inner">
      <span className="absolute inset-x-0 top-1/2 h-px bg-amber-800/40" />
      <span className="absolute inset-y-0 left-1/3 w-px bg-amber-800/40" />
      <span className="absolute inset-y-0 right-1/3 w-px bg-amber-800/40" />
      <span className="absolute left-1/3 right-1/3 top-1/4 bottom-1/4 rounded-sm border border-amber-800/30" />
    </span>
  );
}

/**
 * Bank kartasi ko'rinishi: 3D qiyshayish (sichqoncha), golografik yaltirash, bosilganda ag'dariladi.
 * Faqat ko'rinish uchun — to'liq karta raqami hech qachon saqlanmaydi.
 */
export default function BankCard({
  card,
  stats,
  onEdit,
  onDelete,
  flippable = true,
  selected = false,
  reveal = false,
  className = '',
  style,
}) {
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  const digits = card.number || '';

  // Ko'rsatilgan raqam 15 soniyadan keyin avtomatik yashiriladi
  useEffect(() => {
    if (!shown) return undefined;
    const t = setTimeout(() => setShown(false), 15000);
    return () => clearTimeout(t);
  }, [shown]);

  const copyNumber = async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(digits);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard ruxsati yo'q
    }
  };

  const ref = useRef(null);
  const [flipped, setFlipped] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0, mx: 50, my: 50 });
  const theme = cardTheme(card.theme);
  const last4 = (card.last4 || '').padStart(4, '•');

  const onMove = (e) => {
    if (e.pointerType === 'touch') return;
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    setTilt({ x: (0.5 - py) * 14, y: (px - 0.5) * 18, mx: px * 100, my: py * 100 });
  };

  return (
    <div
      className={`bank-card-wrap ${className}`}
      style={{ perspective: '1000px', ...style }}
      onPointerMove={onMove}
      onPointerLeave={() => setTilt({ x: 0, y: 0, mx: 50, my: 50 })}
    >
      <div
        ref={ref}
        role={flippable ? 'button' : undefined}
        tabIndex={flippable ? 0 : undefined}
        onClick={() => flippable && setFlipped((f) => !f)}
        onKeyDown={(e) => flippable && (e.key === 'Enter' || e.key === ' ') && setFlipped((f) => !f)}
        className={`relative aspect-[1.586] w-full select-none transition-transform duration-700 ${flippable ? 'cursor-pointer' : ''}`}
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y + (flipped ? 180 : 0)}deg)`,
          transitionDuration: tilt.x || tilt.y ? '120ms, 700ms' : '700ms',
        }}
      >
        {/* Old tomoni */}
        <div
          className={`absolute inset-0 overflow-hidden rounded-[1.1rem] p-4 sm:p-5 text-white shadow-2xl ${selected ? 'ring-2 ring-white/80' : ''}`}
          style={{ background: theme.bg, backfaceVisibility: 'hidden', boxShadow: `0 18px 40px -12px ${theme.glow}88` }}
        >
          <span className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/10 blur-sm" />
          <span className="pointer-events-none absolute -left-16 bottom-[-5rem] h-56 w-56 rounded-full bg-black/20" />
          <span className="bank-card-shine pointer-events-none absolute inset-0" />
          <span
            className="pointer-events-none absolute inset-0 opacity-60 mix-blend-soft-light"
            style={{ background: `radial-gradient(circle at ${tilt.mx}% ${tilt.my}%, rgba(255,255,255,.55), transparent 45%)` }}
          />

          <div className="relative flex h-full flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-sm font-bold drop-shadow">{card.name || 'Mening kartam'}</div>
                {card.bank && <div className="truncate text-[11px] text-white/70">{card.bank}</div>}
              </div>
              <SystemMark system={card.system} />
            </div>

            <div className="flex items-center gap-3">
              <Chip />
              <Nfc className="h-6 w-6 text-white/80" />
            </div>

            <div className="flex items-center gap-2">
              <div
                className={`font-mono-num min-w-0 flex-1 truncate font-semibold drop-shadow ${
                  reveal || (shown && digits)
                    ? 'text-[13px] sm:text-[15px] tracking-[0.06em]'
                    : 'text-[15px] sm:text-lg tracking-[0.14em]'
                }`}
              >
                {reveal
                  ? formatCardNumber(digits.padEnd(16, '•'))
                  : shown && digits
                    ? formatCardNumber(digits)
                    : `•••• •••• •••• ${last4}`}
              </div>
              {!reveal && digits && (
                <span className="flex shrink-0 gap-1">
                  {shown && (
                    <button
                      onClick={copyNumber}
                      className="rounded-lg bg-black/20 p-1.5 hover:bg-black/35 cursor-pointer"
                      aria-label="Raqamni nusxalash"
                      title="Nusxalash"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShown((v) => !v);
                    }}
                    className="rounded-lg bg-black/20 p-1.5 hover:bg-black/35 cursor-pointer"
                    aria-label={shown ? 'Raqamni yashirish' : 'Raqamni ko‘rsatish'}
                    title={shown ? 'Yashirish' : 'Ko‘rsatish'}
                  >
                    {shown ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </span>
              )}
            </div>

            <div className="flex items-end justify-between gap-2 text-[10px] uppercase tracking-wider">
              <div className="min-w-0">
                <div className="text-white/60">Karta egasi</div>
                <div className="truncate text-xs font-semibold">{card.holder || '—'}</div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-white/60">Muddat</div>
                <div className="font-mono-num text-xs font-semibold">{card.expiry || '••/••'}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Orqa tomoni */}
        <div
          className="absolute inset-0 overflow-hidden rounded-[1.1rem] text-white shadow-2xl"
          style={{ background: theme.bg, backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
        >
          <div className="mt-5 h-9 w-full bg-black/70" />
          <div className="flex h-[calc(100%-3.5rem)] flex-col justify-between p-4">
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-xl bg-black/25 p-2">
                <div className="text-white/60">Shu oy</div>
                <div className="font-mono-num text-sm font-bold">{fmtSum(stats?.month)}</div>
              </div>
              <div className="rounded-xl bg-black/25 p-2">
                <div className="text-white/60">{card.balance != null ? 'Balans' : 'To‘lovlar'}</div>
                <div className="font-mono-num text-sm font-bold">
                  {card.balance != null ? fmtSum(card.balance) : `${stats?.count || 0} ta`}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-white/60">Bosing — old tomoniga qaytish</span>
              <span className="flex gap-1.5">
                {onEdit && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit();
                    }}
                    className="rounded-lg bg-white/15 p-2 hover:bg-white/25 cursor-pointer"
                    aria-label="Tahrirlash"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
                {onDelete && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete();
                    }}
                    className="rounded-lg bg-white/15 p-2 hover:bg-rose-500/60 cursor-pointer"
                    aria-label="O‘chirish"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
