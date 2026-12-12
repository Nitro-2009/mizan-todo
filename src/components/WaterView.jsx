import { Bell, BellOff, Droplets, GlassWater, Minus, Plus } from 'lucide-react';
import { addDays, getTodayKey } from '../utils/storage';

const INTERVALS = [1, 1.5, 2, 3];

export default function WaterView({ water, onAdd, onUpdate }) {
  const todayKey = getTodayKey();
  const drank = water.log?.[todayKey] || 0;
  const goal = water.goal || 8;
  const pct = Math.min(100, Math.round((drank / goal) * 100));

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(new Date(), i - 6);
    const key = getTodayKey(d);
    return { key, count: water.log?.[key] || 0, label: ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'][d.getDay()] };
  });

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <section className="relative overflow-hidden rounded-3xl border border-cyan-500/30 bg-white/90 dark:bg-slate-900/80 p-5 sm:p-6 shadow-xl">
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-cyan-500/25 to-cyan-400/5 transition-all duration-700"
          style={{ height: `${pct}%` }}
        />
        <div className="relative flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-500">
            <Droplets className="h-6 w-6" />
          </div>
          <div className="mt-3 font-mono-num text-5xl font-bold text-slate-900 dark:text-white">
            {drank}
            <span className="text-xl font-medium text-slate-400">/{goal}</span>
          </div>
          <div className="text-sm text-slate-500 dark:text-slate-400">
            stakan (≈ {(drank * 0.25).toFixed(1)} l) · {pct >= 100 ? 'Maqsad bajarildi! 🎉' : `${goal - drank} ta qoldi`}
          </div>

          <div className="mt-5 flex items-center gap-4">
            <button
              onClick={() => onAdd(-1)}
              disabled={drank === 0}
              className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900 text-slate-600 dark:text-slate-300 disabled:opacity-40 cursor-pointer"
              aria-label="Bir stakan ayirish"
            >
              <Minus className="h-5 w-5" />
            </button>
            <button
              onClick={() => onAdd(1)}
              className="inline-flex h-14 items-center gap-2 rounded-2xl bg-cyan-500 px-6 text-base font-bold text-slate-950 shadow-lg shadow-cyan-500/30 hover:bg-cyan-400 active:scale-95 transition cursor-pointer"
            >
              <GlassWater className="h-5 w-5" /> +1 stakan
            </button>
          </div>

          <div className="mt-5 flex flex-wrap justify-center gap-1.5">
            {Array.from({ length: goal }, (_, i) => (
              <span
                key={i}
                className={`h-6 w-4 rounded-b-md rounded-t-sm border transition ${
                  i < drank ? 'border-cyan-500 bg-cyan-500' : 'border-slate-300 dark:border-slate-700'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-5 shadow-lg">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">So‘nggi 7 kun</h3>
        <div className="mt-4 flex h-28 items-end justify-between gap-2">
          {week.map((d) => (
            <div key={d.key} className="flex flex-1 flex-col items-center gap-1.5 h-full justify-end">
              <span className="font-mono-num text-[10px] text-slate-400">{d.count}</span>
              <div
                className={`w-full max-w-[32px] rounded-t-lg ${
                  d.count >= goal ? 'bg-cyan-500' : 'bg-cyan-500/40'
                }`}
                style={{ height: `${Math.max(6, Math.min(100, (d.count / goal) * 100))}%` }}
              />
              <span className={`text-[11px] ${d.key === todayKey ? 'font-bold text-cyan-500' : 'text-slate-500'}`}>
                {d.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-5 shadow-lg space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Sozlamalar</h3>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-slate-600 dark:text-slate-300">Kunlik maqsad</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onUpdate({ goal: Math.max(1, goal - 1) })}
              className="rounded-lg bg-slate-100 dark:bg-slate-800 p-1.5 cursor-pointer"
              aria-label="Kamaytirish"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono-num w-16 text-center text-sm font-bold">{goal} stakan</span>
            <button
              onClick={() => onUpdate({ goal: Math.min(20, goal + 1) })}
              className="rounded-lg bg-slate-100 dark:bg-slate-800 p-1.5 cursor-pointer"
              aria-label="Oshirish"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <button
          onClick={() => onUpdate({ remind: !water.remind })}
          className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
            water.remind ? 'border-cyan-500/50 bg-cyan-500/10' : 'border-slate-200 dark:border-slate-800'
          }`}
        >
          <span className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
            {water.remind ? <Bell className="h-4 w-4 text-cyan-500" /> : <BellOff className="h-4 w-4 text-slate-400" />}
            Suv ichishni eslatish
          </span>
          <span className={`h-5 w-9 rounded-full p-0.5 transition ${water.remind ? 'bg-cyan-500' : 'bg-slate-300 dark:bg-slate-700'}`}>
            <span className={`block h-4 w-4 rounded-full bg-white transition-transform ${water.remind ? 'translate-x-4' : ''}`} />
          </span>
        </button>

        {water.remind && (
          <div className="space-y-3">
            <div>
              <div className="mb-1.5 text-xs font-semibold text-slate-500">Har necha soatda</div>
              <div className="flex gap-2">
                {INTERVALS.map((h) => (
                  <button
                    key={h}
                    onClick={() => onUpdate({ intervalHours: h })}
                    className={`flex-1 rounded-xl py-1.5 text-xs font-semibold cursor-pointer ${
                      Number(water.intervalHours) === h
                        ? 'bg-cyan-500 text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {h} soat
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-semibold text-slate-500">
                Boshlanish
                <input
                  type="time"
                  value={water.start}
                  onChange={(e) => onUpdate({ start: e.target.value || '08:00' })}
                  className="font-mono-num mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-cyan-500"
                />
              </label>
              <label className="text-xs font-semibold text-slate-500">
                Tugash
                <input
                  type="time"
                  value={water.end}
                  onChange={(e) => onUpdate({ end: e.target.value || '22:00' })}
                  className="font-mono-num mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-cyan-500"
                />
              </label>
            </div>
            <p className="text-[11px] text-slate-400">Maqsadga yetganingizdan keyin o‘sha kuni eslatma kelmaydi.</p>
          </div>
        )}
      </section>
    </div>
  );
}
