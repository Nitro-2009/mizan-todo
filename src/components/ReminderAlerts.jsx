import { AlarmClockPlus, BellRing, CheckCircle2, MoonStar, Play, Sun, X } from 'lucide-react';

const KIND_STYLE = {
  task: { icon: BellRing, box: 'border-emerald-500/50 bg-emerald-500/15', dot: 'bg-emerald-500' },
  prayer: { icon: MoonStar, box: 'border-amber-500/50 bg-amber-500/15', dot: 'bg-amber-500' },
  'prayer-pre': { icon: MoonStar, box: 'border-amber-500/40 bg-amber-500/10', dot: 'bg-amber-400' },
  digest: { icon: Sun, box: 'border-sky-500/40 bg-sky-500/10', dot: 'bg-sky-500' },
  wrap: { icon: MoonStar, box: 'border-indigo-500/40 bg-indigo-500/10', dot: 'bg-indigo-500' },
  weekly: { icon: Sun, box: 'border-sky-500/40 bg-sky-500/10', dot: 'bg-sky-500' },
  bill: { icon: BellRing, box: 'border-violet-500/40 bg-violet-500/10', dot: 'bg-violet-500' },
  ramadan: { icon: MoonStar, box: 'border-amber-500/50 bg-amber-500/15', dot: 'bg-amber-500' },
};

/** Ilova ochiq paytda kelgan eslatmalar (ilova ichidagi banner) */
export default function ReminderAlerts({ alerts, onDismiss, onDone, onFocus, onSnooze }) {
  if (!alerts.length) return null;

  return (
    <div className="space-y-2.5">
      {alerts.map((a) => {
        const style = KIND_STYLE[a.kind] || KIND_STYLE.task;
        const Icon = style.icon;
        return (
          <div
            key={a.id}
            role="alert"
            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm shadow-lg backdrop-blur-md ${style.box}`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-950 ${style.dot}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-slate-900 dark:text-white">{a.title}</div>
                {a.body && (
                  <div className="whitespace-pre-line text-xs text-slate-600 dark:text-slate-300">{a.body}</div>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 self-end sm:self-center shrink-0">
              {a.kind !== 'digest' && (
                <button
                  onClick={() => onSnooze(a, 10)}
                  title="10 daqiqadan keyin yana eslatish"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300/70 dark:border-slate-600 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <AlarmClockPlus className="h-3.5 w-3.5" /> 10 daq
                </button>
              )}
              {a.kind === 'task' && (
                <button
                  onClick={() => onFocus(a)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-200 hover:bg-emerald-500/20 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" /> Fokus
                </button>
              )}
              {['task', 'prayer', 'wrap'].includes(a.kind) && (
                <button
                  onClick={() => onDone(a)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {a.kind === 'prayer' ? 'O‘qildi' : a.kind === 'wrap' ? 'Ertaga o‘tkazish' : 'Bajarildi'}
                </button>
              )}
              <button
                onClick={() => onDismiss(a.id)}
                className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Yopish"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
