import { useState } from 'react';
import { Download, EllipsisVertical, Monitor, Share, SquarePlus, X } from 'lucide-react';
import { useInstallPrompt } from '../hooks/useInstallPrompt';

/**
 * "Yuklab olish" tugmasi.
 * - Chrome / Edge / Android: bitta bosish → tizim o'rnatish oynasi → ilova qurilmaga o'rnatiladi
 * - iPhone / iPad (Safari): 2 qadamli ko'rsatma (Apple avtomatik o'rnatishga ruxsat bermaydi)
 * - Ilova o'rnatilgach tugma umuman ko'rinmaydi
 */
export default function InstallButton({ variant = 'compact' }) {
  const { installed, canPrompt, platform, promptInstall } = useInstallPrompt();
  const [helpOpen, setHelpOpen] = useState(false);

  if (installed) return null;

  const handleClick = async () => {
    if (canPrompt) {
      const outcome = await promptInstall();
      if (outcome !== 'unavailable') return;
    }
    setHelpOpen(true);
  };

  const styles = {
    compact:
      'inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/25 active:scale-95',
    sidebar:
      'flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/25 hover:brightness-110',
    card:
      'inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400',
  };

  return (
    <>
      <button
        onClick={handleClick}
        className={`${styles[variant]} transition cursor-pointer whitespace-nowrap`}
        title="Ilovani qurilmangizga o‘rnatish"
      >
        <Download className="h-4 w-4 shrink-0" />
        {variant === 'compact' ? 'Yuklab olish' : 'Ilovani yuklab olish'}
      </button>

      {helpOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-slate-950/70 p-0 sm:p-4 backdrop-blur-sm"
          onClick={() => setHelpOpen(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-2xl pb-[max(1.25rem,env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Mizan’ni o‘rnatish
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ikki qadam — va ilova bosh ekraningizda
                </p>
              </div>
              <button
                onClick={() => setHelpOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Yopish"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {platform === 'ios' ? (
              <ol className="mt-4 space-y-3 text-sm text-slate-700 dark:text-slate-200">
                <li className="flex items-center gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-500">
                    <Share className="h-5 w-5" />
                  </span>
                  <span>
                    Safari pastidagi <b>“Ulashish”</b> tugmasini bosing
                  </span>
                </li>
                <li className="flex items-center gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                    <SquarePlus className="h-5 w-5" />
                  </span>
                  <span>
                    <b>“Bosh ekranga qo‘shish”</b> (Add to Home Screen) → <b>Qo‘shish</b>
                  </span>
                </li>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  iPhone’da fon bildirishnomalari faqat ilova bosh ekrandan ochilganda ishlaydi.
                </p>
              </ol>
            ) : (
              <ol className="mt-4 space-y-3 text-sm text-slate-700 dark:text-slate-200">
                <li className="flex items-center gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-500">
                    <Monitor className="h-5 w-5" />
                  </span>
                  <span>
                    <b>Kompyuter (Chrome / Edge):</b> manzil satrining o‘ng tomonidagi “O‘rnatish”
                    belgisini bosing
                  </span>
                </li>
                <li className="flex items-center gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                    <EllipsisVertical className="h-5 w-5" />
                  </span>
                  <span>
                    <b>Android:</b> brauzer menyusi (⋮) → <b>“Ilovani o‘rnatish”</b>
                  </span>
                </li>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Firefox kompyuter versiyasi ilova o‘rnatishni qo‘llamaydi — Chrome yoki Edge’dan
                  foydalaning.
                </p>
              </ol>
            )}

            <button
              onClick={() => setHelpOpen(false)}
              className="mt-5 w-full rounded-2xl bg-slate-900 dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              Tushunarli
            </button>
          </div>
        </div>
      )}
    </>
  );
}
