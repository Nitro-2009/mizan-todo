import { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Clock, MoonStar, Play } from 'lucide-react';
import { CATEGORIES } from '../data/defaults';
import { getTodayKey, isTaskForToday } from '../utils/storage';

function toMinutes(hhmm) {
  const [h, m] = (hhmm || '00:00').split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

export default function TimelineView({
  tasks,
  prayers,
  onToggleTask,
  onTogglePrayer,
  onStartFocus,
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const todayKey = getTodayKey(now);
  const nowMins = now.getHours() * 60 + now.getMinutes();

  const todayTasks = tasks.filter((t) => isTaskForToday(t, todayKey));

  const scheduledItems = [
    ...prayers.map((p) => ({
      kind: 'prayer',
      id: `prayer-${p.id}`,
      rawId: p.id,
      time: p.time,
      mins: toMinutes(p.time),
      title: p.name,
      subtitle: p.rakat || p.note,
      completed: p.completed,
      data: p,
    })),
    ...todayTasks
      .filter((t) => Boolean(t.scheduledTime))
      .map((t) => ({
        kind: 'task',
        id: `task-${t.id}`,
        rawId: t.id,
        time: t.scheduledTime,
        mins: toMinutes(t.scheduledTime),
        title: t.title,
        subtitle: `${t.duration} daqiqa`,
        completed: t.completed,
        data: t,
      })),
  ].sort((a, b) => a.mins - b.mins);

  const unscheduledTasks = todayTasks.filter((t) => !t.scheduledTime);
  const nextUpcomingId = scheduledItems.find((item) => !item.completed && item.mins >= nowMins)?.id;

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-4 sm:p-6 shadow-xl backdrop-blur-md">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-500">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Bugungi kun tartibi
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {prayers.length ? 'Namozlar va rejalangan vazifalar' : 'Soat belgilangan vazifalar'} vaqt bo‘yicha
              </p>
            </div>
          </div>
        </div>

        {scheduledItems.length === 0 && (
          <p className="mt-5 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 py-8 text-center text-sm text-slate-500">
            Bugun soat belgilangan vazifa yo‘q. Vazifaga vaqt qo‘shing — u shu yerda paydo bo‘ladi.
          </p>
        )}

        <div className="mt-5 relative space-y-3 pl-4 sm:pl-6 before:absolute before:left-[15px] sm:before:left-[23px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
          {scheduledItems.map((item) => {
            const isPrayer = item.kind === 'prayer';
            const isNext = item.id === nextUpcomingId;
            const cat = !isPrayer
              ? CATEGORIES.find((c) => c.id === item.data.category) || CATEGORIES[4]
              : null;

            return (
              <div key={item.id} className="relative flex items-start gap-3 sm:gap-4">
                {/* Timeline Dot */}
                <span
                  className={`relative z-10 mt-3.5 -ml-[15px] sm:-ml-[23px] h-3.5 w-3.5 rounded-full border-2 border-white dark:border-slate-900 shrink-0 ${
                    item.completed
                      ? 'bg-emerald-500'
                      : isNext
                      ? 'bg-amber-400 ring-4 ring-amber-400/25'
                      : isPrayer
                      ? 'bg-amber-500/80'
                      : 'bg-sky-500'
                  }`}
                />

                <div
                  className={`flex flex-1 min-w-0 items-center justify-between gap-3 rounded-2xl border p-3 sm:p-3.5 transition ${
                    isPrayer
                      ? item.completed
                        ? 'border-emerald-500/30 bg-emerald-500/10'
                        : 'border-amber-500/30 bg-amber-500/10'
                      : item.completed
                      ? 'border-slate-200/60 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-950/30 opacity-75'
                      : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50'
                  }`}
                >
                  <button
                    onClick={() =>
                      isPrayer ? onTogglePrayer(item.rawId) : onToggleTask(item.rawId)
                    }
                    className="flex flex-1 min-w-0 items-center gap-3 text-left cursor-pointer"
                  >
                    {item.completed ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                    ) : (
                      <Circle
                        className={`h-5 w-5 shrink-0 ${
                          isPrayer ? 'text-amber-500' : 'text-slate-400'
                        }`}
                      />
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-num text-xs font-bold text-slate-500 dark:text-slate-400">
                          {item.time}
                        </span>
                        {isPrayer && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-300">
                            <MoonStar className="h-2.5 w-2.5" /> Namoz
                          </span>
                        )}
                        {!isPrayer && cat && (
                          <span
                            className="inline-block h-2 w-2 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                        )}
                        <span
                          className={`text-sm font-semibold truncate ${
                            item.completed
                              ? 'line-through opacity-75 text-slate-500'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {item.title}
                        </span>
                      </div>
                      {item.subtitle && (
                        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                  </button>

                  {!isPrayer && !item.completed && (
                    <button
                      onClick={() => onStartFocus(item.data)}
                      className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500 hover:text-slate-950 transition cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" /> Fokus
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {unscheduledTasks.length > 0 && (
        <section className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-4 sm:p-5 shadow-lg">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Soat belgilanmagan bugungi vazifalar ({unscheduledTasks.length})
          </h3>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {unscheduledTasks.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 px-3.5 py-2.5"
              >
                <button
                  onClick={() => onToggleTask(t.id)}
                  className="flex flex-1 min-w-0 items-center gap-2.5 text-left cursor-pointer"
                >
                  {t.completed ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-slate-400" />
                  )}
                  <span
                    className={`truncate text-xs sm:text-sm font-medium ${
                      t.completed ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {t.title}
                  </span>
                </button>
                <span className="font-mono-num shrink-0 text-[11px] text-slate-400">
                  {t.duration} daq
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
