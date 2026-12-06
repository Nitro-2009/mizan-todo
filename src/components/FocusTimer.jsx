import { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, CheckCircle2, X, Flame } from 'lucide-react';

export default function FocusTimer({ task, onClose, onCompleteTask, onLogMinutes }) {
  const totalSeconds = Math.max(60, (task?.duration || 25) * 60);
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [running, setRunning] = useState(true);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!running || !task) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          onLogMinutes(Math.max(1, Math.round((elapsedSeconds + 1) / 60)));
          return 0;
        }
        return prev - 1;
      });
      setElapsedSeconds((e) => e + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [running, task, elapsedSeconds, onLogMinutes]);

  if (!task) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const progress = Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100);

  const handleFinish = () => {
    const logged = Math.max(1, Math.round(elapsedSeconds / 60));
    if (logged > 0) onLogMinutes(logged);
    onCompleteTask(task.id);
    onClose();
  };

  return (
    <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-96 z-40 rounded-3xl border border-emerald-500/40 bg-slate-900/95 text-white p-4 shadow-2xl shadow-emerald-950/60 backdrop-blur-xl">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
            <Flame className="h-5 w-5" />
            {running && (
              <span className="animate-pulse-ring absolute inset-0 rounded-xl border border-emerald-400" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              Fokus rejimi
            </div>
            <div className="truncate text-sm font-bold text-white">{task.title}</div>
          </div>
        </div>

        <button
          onClick={onClose}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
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
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition cursor-pointer"
            title={running ? 'To‘xtatish' : 'Davom ettirish'}
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button
            onClick={() => {
              setRunning(false);
              setSecondsLeft(totalSeconds);
              setElapsedSeconds(0);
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
