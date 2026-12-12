import { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, CheckCircle2, X, Flame } from 'lucide-react';
import { playSoftSuccess } from '../utils/sound';

/**
 * Fokus taymeri. Vaqt "tugash vaqti" (timestamp) asosida hisoblanadi —
 * shuning uchun tab fon rejimida bo'lsa ham to'g'ri ishlaydi.
 * Fokus daqiqalari faqat bir marta (yopilganda / tugaganda) yoziladi.
 */
export default function FocusTimer({ task, onClose, onCompleteTask, onLogMinutes }) {
  const totalMs = Math.max(1, Number(task?.duration) || 25) * 60 * 1000;
  const [running, setRunning] = useState(true);
  const [remainingMs, setRemainingMs] = useState(totalMs);
  const endAtRef = useRef(Date.now() + totalMs);
  const focusedMsRef = useRef(0);
  const lastTickRef = useRef(Date.now());
  const loggedRef = useRef(false);

  useEffect(() => {
    if (!running || !task) return;
    endAtRef.current = Date.now() + remainingMs;
    lastTickRef.current = Date.now();

    const id = setInterval(() => {
      const now = Date.now();
      focusedMsRef.current += now - lastTickRef.current;
      lastTickRef.current = now;
      const left = Math.max(0, endAtRef.current - now);
      setRemainingMs(left);
      if (left === 0) {
        setRunning(false);
        playSoftSuccess();
        if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
          navigator.serviceWorker?.getRegistration().then((reg) =>
            reg?.showNotification('🔥 Fokus sessiyasi tugadi', {
              body: `${task.title} — dam oling yoki vazifani yakunlang.`,
              tag: 'mizan-focus',
            })
          );
        }
      }
    }, 500);
    return () => clearInterval(id);
    // remainingMs faqat start/pauza paytida kerak
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, task]);

  if (!task) return null;

  const logOnce = () => {
    if (loggedRef.current) return;
    loggedRef.current = true;
    const mins = Math.round(focusedMsRef.current / 60000);
    if (mins > 0) onLogMinutes(mins);
  };

  const handleClose = () => {
    logOnce();
    onClose();
  };

  const handleFinish = () => {
    logOnce();
    if (!task.completed) onCompleteTask(task.id);
    onClose();
  };

  const secondsLeft = Math.ceil(remainingMs / 1000);
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const progress = Math.round(((totalMs - remainingMs) / totalMs) * 100);

  return (
    <div className="fixed z-40 left-3 right-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-6 lg:left-auto lg:right-6 lg:w-96 rounded-3xl border border-emerald-500/40 bg-slate-900/95 text-white p-4 shadow-2xl shadow-emerald-950/60 backdrop-blur-xl">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
            <Flame className="h-5 w-5" />
            {running && <span className="animate-pulse-ring absolute inset-0 rounded-xl border border-emerald-400" />}
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              {remainingMs === 0 ? 'Sessiya tugadi' : 'Fokus rejimi'}
            </div>
            <div className="truncate text-sm font-bold text-white">{task.title}</div>
          </div>
        </div>
        <button
          onClick={handleClose}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          aria-label="Yopish"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="font-mono-num text-3xl font-bold tracking-tight text-white">
          {mins}:{secs}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setRunning((r) => !r)}
            disabled={remainingMs === 0}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:opacity-40 transition cursor-pointer"
            title={running ? 'To‘xtatish' : 'Davom ettirish'}
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button
            onClick={() => {
              setRunning(false);
              setRemainingMs(totalMs);
            }}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 transition cursor-pointer"
            title="Qayta boshlash"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            onClick={handleFinish}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 transition cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
            Bitdi
          </button>
        </div>
      </div>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
