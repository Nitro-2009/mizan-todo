import { BellRing, Droplets, MoonStar, Plus, Sparkles } from 'lucide-react';
import { formatCountdown, formatHHMM, getNextPrayer, getTodayKey, isTaskForToday } from '../utils/storage';

const KIND_LABEL = {
  task: 'Vazifa',
  prayer: 'Namoz',
  'prayer-pre': 'Namozdan oldin',
  water: 'Suv',
  digest: 'Kun rejasi',
};

function formatWhen(ms, now) {
  const d = new Date(ms);
  const time = formatHHMM(d);
  const todayKey = getTodayKey(now);
  const key = getTodayKey(d);
  if (key === todayKey) return time;
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (key === getTodayKey(tomorrow)) return `Ertaga ${time}`;
  return `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')} ${time}`;
}

/** Kompyuter ekranida o'ng ustun: kun yakuni, yaqin eslatmalar, mini-vidjetlar */
export default function TodayPanel({ state, reminders, remindersOn, onAddWater, onNavigate }) {
  const now = new Date();
  const todayKey = getTodayKey(now);
  const todayTasks = state.tasks.filter((t) => isTaskForToday(t, todayKey));
  const done = todayTasks.filter((t) => t.completed).length;
  const total = todayTasks.length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const circumference = 2 * Math.PI * 34;

  const upcoming = reminders.filter((r) => r.at >= now.getTime()).slice(0, 5);
  const nextPrayer = state.modules.prayers ? getNextPrayer(state.prayers, now) : null;
  const water = state.water;
  const drank = water.log?.[todayKey] || 0;

  return (
    <div className="space-y-4">
      {/* Kunlik progress */}
      <section className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-5 shadow-lg">
        <div className="flex items-center gap-4">
          <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90 shrink-0">
            <circle cx="40" cy="40" r="34" className="stroke-slate-200 dark:stroke-slate-800" strokeWidth="8" fill="none" />
            <circle
              cx="40"
              cy="40"
              r="34"
              stroke="url(#todayGrad)"
              strokeWidth="8"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - pct / 100)}
              className="transition-all duration-700"
            />
            <defs>
              <linearGradient id="todayGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="100%" stopColor="#fbbf24" />
              </linearGradient>
            </defs>
          </svg>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Bugun</div>
            <div className="font-mono-num text-3xl font-bold text-slate-900 dark:text-white">
              {done}
              <span className="text-base font-medium text-slate-400">/{total}</span>
            </div>
            <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
              {total === 0 ? 'Reja bo‘sh' : pct === 100 ? 'Barchasi bajarildi! 🎉' : `${pct}% bajarildi`}
            </div>
          </div>
        </div>
      </section>

      {/* Yaqin eslatmalar */}
      <section className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-5 shadow-lg">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <BellRing className="h-4 w-4 text-emerald-500" /> Yaqin eslatmalar
          </h3>
          {!remindersOn && (
            <button
              onClick={() => onNavigate('settings')}
              className="text-[11px] font-semibold text-amber-500 hover:underline cursor-pointer"
            >
              O‘chiq — yoqish
            </button>
          )}
        </div>
        {upcoming.length === 0 ? (
          <p className="mt-3 text-xs text-slate-400">
            Hozircha eslatma yo‘q. Vazifaga soat belgilasangiz, shu yerda ko‘rinadi.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {upcoming.map((r) => (
              <li key={r.id} className="flex items-start gap-3 rounded-2xl bg-slate-50 dark:bg-slate-950/50 px-3 py-2">
                <span className="font-mono-num mt-0.5 shrink-0 text-[11px] font-bold text-slate-500 dark:text-slate-400 w-14">
                  {formatWhen(r.at, now)}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {r.title.replace(/^\S+\s/, '')}
                  </div>
                  <div className="text-[10px] uppercase tracking-wide text-slate-400">{KIND_LABEL[r.kind]}</div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {nextPrayer && (
        <button
          onClick={() => onNavigate('prayers')}
          className="w-full text-left rounded-3xl border border-amber-500/30 bg-amber-500/10 p-4 shadow-lg cursor-pointer hover:border-amber-500/60 transition"
        >
          <div className="flex items-center gap-3">
            <MoonStar className="h-5 w-5 text-amber-500" />
            <div>
              <div className="text-xs text-slate-500 dark:text-amber-100/70">Keyingi namoz</div>
              <div className="text-sm font-bold text-slate-900 dark:text-amber-100">
                {nextPrayer.prayer.name}{' '}
                <span className="font-mono-num text-amber-600 dark:text-amber-300">{nextPrayer.prayer.time}</span>{' '}
                <span className="text-xs font-medium opacity-70">({formatCountdown(nextPrayer.diffMinutes)})</span>
              </div>
            </div>
          </div>
        </button>
      )}

      {state.modules.water && (
        <div className="flex items-center gap-3 rounded-3xl border border-cyan-500/30 bg-cyan-500/10 p-4 shadow-lg">
          <Droplets className="h-5 w-5 text-cyan-500" />
          <button onClick={() => onNavigate('water')} className="flex-1 text-left cursor-pointer">
            <div className="text-xs text-slate-500 dark:text-cyan-100/70">Suv balansi</div>
            <div className="font-mono-num text-sm font-bold text-slate-900 dark:text-cyan-100">
              {drank}/{water.goal} stakan
            </div>
          </button>
          <button
            onClick={() => onAddWater(1)}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500 text-slate-950 hover:bg-cyan-400 cursor-pointer"
            aria-label="Bir stakan qo'shish"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      )}

      {!state.modules.prayers && !state.modules.water && (
        <button
          onClick={() => onNavigate('settings')}
          className="w-full rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-left text-xs text-slate-500 dark:text-slate-400 hover:border-emerald-500/50 cursor-pointer"
        >
          <Sparkles className="mb-1 h-4 w-4 text-emerald-500" />
          Namoz vaqtlari, suv balansi, xarajatlar daftari kabi qo‘shimcha imkoniyatlarni Sozlamalardan
          yoqishingiz mumkin.
        </button>
      )}
    </div>
  );
}
