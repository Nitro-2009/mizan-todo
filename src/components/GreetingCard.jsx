import { useEffect, useState } from 'react';
import { RefreshCw, Sparkles, Clock, UserCheck, Pencil, Flame } from 'lucide-react';
import { getTimePeriod, pickRandomGreeting, pickRandomWisdom } from '../data/greetings';
import { formatCountdown, formatHHMM, formatUzDate, getNextPrayer } from '../utils/storage';

export default function GreetingCard({ userName, onUpdateName, prayers, streak = 0, showPrayer = false }) {
  const [now, setNow] = useState(() => new Date());
  const [period, setPeriod] = useState(() => getTimePeriod(new Date()));
  const [greetingState, setGreetingState] = useState(() =>
    pickRandomGreeting(getTimePeriod(new Date()))
  );
  const [wisdomState, setWisdomState] = useState(() => pickRandomWisdom());
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(userName);

  useEffect(() => {
    const timer = setInterval(() => {
      const current = new Date();
      setNow(current);
      const nextPeriod = getTimePeriod(current);
      setPeriod((prev) => {
        if (prev.id !== nextPeriod.id) {
          setGreetingState(pickRandomGreeting(nextPeriod));
          return nextPeriod;
        }
        return prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const refreshGreeting = () => {
    setGreetingState((prev) => pickRandomGreeting(period, prev.index));
    setWisdomState((prev) => pickRandomWisdom(prev.index));
  };

  const handleSaveName = (e) => {
    e.preventDefault();
    onUpdateName(nameInput.trim());
    setEditingName(false);
  };

  const nextPrayerInfo = showPrayer ? getNextPrayer(prayers, now) : null;

  const timeString = formatHHMM(now, true);

  const dateString = formatUzDate(now);

  return (
    <section
      className={`relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-4 sm:p-6 shadow-xl shadow-slate-200/40 dark:shadow-black/30 backdrop-blur-md`}
    >
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${period.gradient}`}
      />

      <div className="relative flex flex-col gap-3 sm:gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2 sm:space-y-3 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              {period.label} · {period.badge}
            </span>

            {streak > 0 && (
              <span
                className="inline-flex items-center gap-1 rounded-full border border-orange-500/30 bg-orange-500/10 px-2.5 py-1 text-xs font-bold text-orange-600 dark:text-orange-300"
                title="Ketma-ket faol kunlar seriyasi"
              >
                <Flame className="h-3.5 w-3.5 text-orange-500" />
                {streak} kunlik seriya
              </span>
            )}

            {!editingName ? (
              <button
                onClick={() => {
                  setNameInput(userName);
                  setEditingName(true);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700/80 bg-slate-100/80 dark:bg-slate-800/70 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-emerald-500/40 transition cursor-pointer"
                title="Ismingizni kiritish yoki o'zgartirish"
              >
                <UserCheck className="h-3 w-3 text-emerald-500" />
                {userName ? userName : 'Ism kiritish'}
                <Pencil className="h-2.5 w-2.5 opacity-60" />
              </button>
            ) : (
              <form onSubmit={handleSaveName} className="inline-flex items-center gap-1.5">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Ismingiz..."
                  autoFocus
                  className="w-32 rounded-full border border-emerald-500/50 bg-white dark:bg-slate-800 px-3 py-1 text-xs text-slate-900 dark:text-white outline-none"
                />
                <button
                  type="submit"
                  className="rounded-full bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-slate-950 cursor-pointer"
                >
                  Saqlash
                </button>
              </form>
            )}
          </div>

          <h1 className="text-base sm:text-2xl lg:text-[28px] font-bold tracking-tight text-slate-900 dark:text-white leading-snug">
            {userName ? (
              <>
                <span className="text-emerald-600 dark:text-emerald-400">{userName}, </span>
                {greetingState.text.charAt(0).toLowerCase() + greetingState.text.slice(1)}
              </>
            ) : (
              greetingState.text
            )}
          </h1>

          <p className="hidden sm:block text-xs sm:text-sm italic text-slate-500 dark:text-slate-400">
            {wisdomState.text}
          </p>

          <div className="flex flex-wrap items-center gap-3 sm:pt-1">
            <button
              onClick={refreshGreeting}
              title="Yangi tilak"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-emerald-500/40 hover:text-emerald-600 dark:hover:text-emerald-300 transition cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Yangi tilak</span>
            </button>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {dateString}
            </span>
          </div>
        </div>

        {/* Live Clock & Next Prayer Pill */}
        <div className={`${nextPrayerInfo ? 'flex' : 'hidden sm:flex'} flex-wrap sm:flex-nowrap lg:flex-col items-center lg:items-end justify-between gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/60 px-3 py-2 sm:px-5 sm:py-3`}>
          <div className="text-left lg:text-right">
            <div className="font-mono-num text-lg sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {timeString}
            </div>
            <div className="hidden sm:block text-[11px] uppercase tracking-wider text-slate-400">
              Joriy vaqt
            </div>
          </div>

          {nextPrayerInfo && (
            <div className="flex items-center gap-2 rounded-xl bg-amber-500/10 border border-amber-500/25 px-3 py-1.5 text-xs">
              <Clock className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              <div className="text-slate-700 dark:text-amber-200">
                <span className="font-semibold">{nextPrayerInfo.prayer.name}</span>{' '}
                <span className="font-mono-num text-amber-600 dark:text-amber-300">
                  {nextPrayerInfo.prayer.time}
                </span>
                <span className="ml-1.5 text-[11px] opacity-80">
                  ({formatCountdown(nextPrayerInfo.diffMinutes)})
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
