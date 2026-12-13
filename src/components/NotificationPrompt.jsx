import { useState } from 'react';
import { BellRing, X } from 'lucide-react';

const DISMISS_KEY = 'mizan_notif_prompt_dismissed_v1';

/** Birinchi kirishda: bildirishnomalarga ruxsat so'rash kartasi */
export default function NotificationPrompt({ permission, onEnable }) {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === 'true';
    } catch {
      return false;
    }
  });

  if (permission !== 'default' || dismissed) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, 'true');
    } catch {
      // ignore
    }
  };

  return (
    <div className="relative flex items-center gap-3 rounded-2xl border border-emerald-500/40 bg-gradient-to-r from-emerald-500/15 to-teal-500/10 p-3.5 sm:p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-slate-950">
        <BellRing className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-bold text-slate-900 dark:text-white">Eslatmalarni yoqing</div>
        <div className="text-xs text-slate-600 dark:text-slate-300">
          Vazifa vaqti kelganda telefon yoki kompyuteringizga bildirishnoma yuboramiz.
        </div>
      </div>
      <button
        onClick={() => {
          dismiss();
          onEnable();
        }}
        className="shrink-0 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
      >
        Yoqish
      </button>
      <button
        onClick={dismiss}
        className="absolute -top-2 -right-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
        aria-label="Keyinroq"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}
