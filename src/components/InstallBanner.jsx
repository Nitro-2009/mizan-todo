import { useEffect, useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';

export default function InstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  });
  const [showHelpModal, setShowHelpModal] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const handleDisplayChange = (e) => {
      if (e.matches) setIsInstalled(true);
    };

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowHelpModal(false);
    };

    mediaQuery.addEventListener?.('change', handleDisplayChange);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      mediaQuery.removeEventListener?.('change', handleDisplayChange);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // Yuklab olingandan keyin tugma butunlay yo'qoladi
  if (isInstalled) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
    } else {
      setShowHelpModal(true);
    }
  };

  return (
    <>
      <button
        onClick={handleInstallClick}
        className="group relative inline-flex shrink-0 items-center gap-1.5 sm:gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/25 transition-all hover:scale-[1.02] hover:shadow-emerald-500/40 active:scale-[0.98] cursor-pointer"
        title="Ilovani qurilmangizga o'rnating"
      >
        <Download className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-0.5" />
        <span className="sm:hidden">Yuklab olish</span>
        <span className="hidden sm:inline">Ilovani yuklab olish</span>
      </button>

      {showHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Mizan ilovasini o‘rnatish
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Qurilmangizga ilova sifatida saqlang
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowHelpModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
              <p>
                Brauzeringiz hozircha avtomatik o‘rnatish oynasini bermadi. O‘rnatish uchun:
              </p>
              <ul className="list-disc space-y-1.5 pl-5 text-xs sm:text-sm">
                <li>
                  <strong>Chrome / Edge (Kompyuter):</strong> Manzil satri o‘ng tomonidagi{' '}
                  <span className="font-semibold text-emerald-500">O‘rnatish (Install)</span> belgisini bosing.
                </li>
                <li>
                  <strong>Android (Chrome):</strong> Yuqori o‘ng menyu (⋮) →{' '}
                  <span className="font-semibold text-emerald-500">Ilovani o‘rnatish</span>.
                </li>
                <li>
                  <strong>iPhone / iPad (Safari):</strong> Pastdagi ulashish tugmasi →{' '}
                  <span className="font-semibold text-emerald-500">Asosiy ekranga qo‘shish</span>.
                </li>
              </ul>
              <p className="rounded-xl bg-emerald-500/10 p-3 text-xs text-emerald-600 dark:text-emerald-300">
                Ilova o‘rnatilgach, “Ilovani yuklab olish” tugmasi avtomatik tarzda yo‘qoladi.
              </p>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setShowHelpModal(false)}
                className="rounded-xl bg-slate-900 dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
              >
                Tushunarli
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
