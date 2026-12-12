import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BellRing,
  Check,
  ChevronLeft,
  Download,
  Hand,
  ListTodo,
  Sparkles,
  Zap,
} from 'lucide-react';
import { MODULES } from '../data/defaults';
import { VIEW_META } from './Navigation';

const assetBase = import.meta.env.BASE_URL || './';
const DEMO_TEXT = 'Dars 14:30 ertaga';

/* ----------------------------- Slayd rasmlari ----------------------------- */

function WelcomeArt() {
  return (
    <div className="relative mx-auto flex h-40 w-40 items-center justify-center">
      <div className="ob-glow absolute inset-0 rounded-full bg-gradient-to-br from-emerald-400/40 to-amber-400/30 blur-2xl" />
      <img src={`${assetBase}icons/icon-512.png`} alt="" className="ob-pop relative h-32 w-32 rounded-[2rem] shadow-2xl" />
    </div>
  );
}

function TasksArt() {
  const [typed, setTyped] = useState('');
  useEffect(() => {
    let i = 0;
    const id = setInterval(() => {
      i = i >= DEMO_TEXT.length + 12 ? 0 : i + 1;
      setTyped(DEMO_TEXT.slice(0, Math.min(i, DEMO_TEXT.length)));
    }, 110);
    return () => clearInterval(id);
  }, []);
  const done = typed.length === DEMO_TEXT.length;

  return (
    <div className="mx-auto w-full max-w-xs space-y-2.5">
      <div className="flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/80 px-3.5 py-3 text-left">
        <Zap className="h-4 w-4 shrink-0 text-amber-400" />
        <span className="text-sm text-white">
          {typed}
          <span className="ob-caret ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 bg-emerald-400" />
        </span>
      </div>
      <div className={`flex gap-1.5 transition-opacity duration-300 ${done ? 'opacity-100' : 'opacity-0'}`}>
        <span className="rounded-lg bg-emerald-500/20 px-2 py-1 text-[11px] font-bold text-emerald-300">⏰ 14:30</span>
        <span className="rounded-lg bg-sky-500/20 px-2 py-1 text-[11px] font-bold text-sky-300">Ertaga</span>
      </div>
      <div className="ob-up flex items-center gap-3 rounded-2xl border border-slate-700 bg-slate-900/60 px-3.5 py-3 text-left" style={{ animationDelay: '0.2s' }}>
        <span className="h-5 w-5 shrink-0 rounded-full border-2 border-slate-500" />
        <span className="flex-1 text-sm font-semibold text-white">Kitob o‘qish</span>
        <Hand className="h-4 w-4 text-slate-400 -scale-x-100" />
      </div>
      <p className="text-[11px] text-slate-400">Telefonda: o‘ngga suring — bajarildi, chapga — o‘chirish</p>
    </div>
  );
}

function RemindersArt() {
  return (
    <div className="mx-auto w-full max-w-xs space-y-3">
      <div className="ob-pop mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-500 text-slate-950 shadow-xl shadow-emerald-500/30">
        <BellRing className="ob-ring h-10 w-10" />
      </div>
      <div className="ob-up flex items-start gap-3 rounded-2xl border border-slate-700 bg-slate-900/90 p-3 text-left shadow-xl" style={{ animationDelay: '0.25s' }}>
        <img src={`${assetBase}icons/icon-192.png`} alt="" className="h-9 w-9 rounded-lg" />
        <div className="min-w-0">
          <div className="text-[11px] text-slate-400">Mizan · hozir</div>
          <div className="truncate text-sm font-bold text-white">⏰ Vazifa vaqti: Dars</div>
          <div className="mt-1.5 inline-flex rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">✅ Bajarildi</div>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------- Asosiy --------------------------------- */

export default function Onboarding({
  initialName = '',
  modules,
  onToggleModule,
  permission,
  onEnableNotifications,
  onFinish,
}) {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState('right');
  const [name, setName] = useState(initialName);
  const touch = useRef(null);
  const nameRef = useRef(null);

  const slides = [
    {
      id: 'welcome',
      art: <WelcomeArt />,
      title: 'Mizan’ga xush kelibsiz!',
      text: 'Kunlik vazifalaringizni tartibga soluvchi, vaqtida eslatib turuvchi shaxsiy yordamchingiz.',
    },
    {
      id: 'tasks',
      art: <TasksArt />,
      title: 'Vazifani bir qatorda qo‘shing',
      text: 'Vaqt va sanani oddiy yozing — Mizan o‘zi tushunadi. “Har kuni 7:00 zaryadka” — kunlik odat bo‘ladi.',
    },
    {
      id: 'reminders',
      art: <RemindersArt />,
      title: 'Vaqtida eslatamiz',
      text: 'Vazifa vaqti kelganda bildirishnoma keladi — ilova yopiq bo‘lsa ham. “Bajarildi”ni bildirishnomaning o‘zidan bosing.',
      action:
        permission === 'granted' ? (
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400">
            <Check className="h-4 w-4" /> Bildirishnomalar yoqilgan
          </span>
        ) : permission === 'default' ? (
          <button
            onClick={onEnableNotifications}
            className="inline-flex items-center gap-2 rounded-2xl border border-emerald-500/50 bg-emerald-500/10 px-4 py-2.5 text-sm font-bold text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
          >
            <BellRing className="h-4 w-4" /> Bildirishnomalarga ruxsat berish
          </button>
        ) : null,
    },
    {
      id: 'modules',
      art: (
        <div className="mx-auto grid w-full max-w-sm grid-cols-2 gap-2">
          {MODULES.map((m, i) => {
            const meta = VIEW_META[m.id];
            const Icon = meta.icon;
            const on = Boolean(modules[m.id]);
            return (
              <button
                key={m.id}
                onClick={() => onToggleModule(m.id, !on)}
                className={`ob-up flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition cursor-pointer ${
                  on ? 'border-emerald-500 bg-emerald-500/15' : 'border-slate-700 bg-slate-900/60 hover:border-slate-500'
                } ${i === MODULES.length - 1 ? 'col-span-2' : ''}`}
                style={{ animationDelay: `${i * 0.07}s` }}
                aria-pressed={on}
              >
                <Icon className={`h-5 w-5 shrink-0 ${meta.accent}`} />
                <span className="flex-1 text-sm font-semibold text-white">{m.label}</span>
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                    on ? 'border-emerald-500 bg-emerald-500 text-slate-950' : 'border-slate-600'
                  }`}
                >
                  {on && <Check className="h-3.5 w-3.5" />}
                </span>
              </button>
            );
          })}
        </div>
      ),
      title: 'Kerakli bo‘limlarni tanlang',
      text: 'Asosiysi — Vazifalar. Qolganlarini hozir yoki keyinroq Menyu → Sozlamalar’dan yoqishingiz mumkin.',
    },
    {
      id: 'name',
      art: (
        <div className="ob-pop mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-400 to-amber-400 text-4xl shadow-xl">
          👋
        </div>
      ),
      title: 'Sizga qanday murojaat qilaylik?',
      text: 'Ismingiz faqat salomlashish uchun ishlatiladi va qurilmangizda saqlanadi.',
    },
  ];

  const last = slides.length - 1;
  const slide = slides[step];
  const canFinish = name.trim().length > 0;

  const go = (next) => {
    if (next < 0 || next > last) return;
    setDir(next > step ? 'right' : 'left');
    setStep(next);
  };

  const finish = () => {
    if (!canFinish) {
      nameRef.current?.focus();
      return;
    }
    onFinish(name.trim());
  };

  useEffect(() => {
    if (slide.id === 'name') setTimeout(() => nameRef.current?.focus(), 350);
  }, [slide.id]);

  useEffect(() => {
    const onKey = (e) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') go(step + 1);
      if (e.key === 'ArrowLeft') go(step - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div
      className="fixed inset-0 z-[70] flex items-stretch sm:items-center justify-center bg-[#070b14] sm:bg-slate-950/80 sm:p-6 sm:backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Mizan bilan tanishuv"
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 60) go(step + (dx < 0 ? 1 : -1));
        touch.current = null;
      }}
    >
      <div className="relative flex w-full flex-col overflow-hidden bg-[#070b14] text-white sm:max-w-lg sm:rounded-[2rem] sm:border sm:border-slate-800 sm:shadow-2xl pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <div className="pointer-events-none absolute -top-32 -left-24 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-24 h-72 w-72 rounded-full bg-amber-500/10 blur-3xl" />

        {/* Yuqori qator */}
        <div className="relative flex items-center justify-between px-5 pt-5">
          <button
            onClick={() => go(step - 1)}
            className={`flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 cursor-pointer ${
              step === 0 ? 'invisible' : ''
            }`}
            aria-label="Orqaga"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="flex gap-1.5">
            {slides.map((s, i) => (
              <button
                key={s.id}
                onClick={() => go(i)}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  i === step ? 'w-6 bg-emerald-400' : i < step ? 'w-1.5 bg-emerald-400/60' : 'w-1.5 bg-slate-700'
                }`}
                aria-label={`${i + 1}-slayd`}
              />
            ))}
          </div>
          <button
            onClick={() => go(last)}
            className={`rounded-xl px-2 py-1.5 text-xs font-semibold text-slate-400 hover:text-white cursor-pointer ${
              step === last ? 'invisible' : ''
            }`}
          >
            O‘tkazish
          </button>
        </div>

        {/* Slayd */}
        <div
          key={slide.id}
          className={`relative flex flex-1 flex-col items-center justify-center px-6 py-6 text-center sm:min-h-[460px] ${
            dir === 'right' ? 'ob-in-right' : 'ob-in-left'
          }`}
        >
          <div className="mb-7 flex min-h-[170px] w-full items-center justify-center">{slide.art}</div>
          <h2 className="text-2xl font-extrabold tracking-tight">{slide.title}</h2>
          <p className="mt-2.5 max-w-sm text-sm leading-relaxed text-slate-300">{slide.text}</p>
          {slide.action && <div className="mt-5">{slide.action}</div>}

          {slide.id === 'name' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                finish();
              }}
              className="mt-6 w-full max-w-xs"
            >
              <input
                ref={nameRef}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ismingiz"
                maxLength={30}
                autoComplete="given-name"
                enterKeyHint="go"
                className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3.5 text-center text-lg font-semibold text-white outline-none focus:border-emerald-500"
              />
            </form>
          )}
        </div>

        {/* Pastki tugma */}
        <div className="relative px-6 pb-6">
          {step < last ? (
            <button
              onClick={() => go(step + 1)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-base font-bold text-slate-950 shadow-lg shadow-emerald-500/25 hover:bg-emerald-400 active:scale-[0.98] transition cursor-pointer"
            >
              {step === 0 ? 'Boshlaymiz' : 'Davom etish'} <ArrowRight className="h-5 w-5" />
            </button>
          ) : (
            <button
              onClick={finish}
              disabled={!canFinish}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-base font-bold text-slate-950 shadow-lg shadow-emerald-500/25 hover:bg-emerald-400 disabled:opacity-40 active:scale-[0.98] transition cursor-pointer"
            >
              <Sparkles className="h-5 w-5" /> Boshlash
            </button>
          )}
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            {step === last ? (
              <>
                <ListTodo className="h-3.5 w-3.5" /> Tanishuvni Sozlamalardan qayta ko‘rish mumkin
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" /> Bepul · Internetsiz ishlaydi · Ilova sifatida o‘rnatiladi
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
