import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, Share } from 'lucide-react';
import {
  getAndroidBrowser,
  getIOSBrowser,
  getSafariMajor,
  openInChrome,
  useInstallPrompt,
} from '../hooks/useInstallPrompt';

/**
 * "Yuklab olish" tugmasi — ko'rsatmalarsiz.
 * - Chrome / Edge / Android / Samsung: bosilishi bilan tizimning o'rnatish oynasi ochiladi.
 * - iPhone / iPad: Apple saytga o'zi o'rnatishga ruxsat bermaydi — faqat "Ulashish" tugmasiga
 *   ishora qiluvchi kichik belgi chiqadi (6 soniyada yo'qoladi).
 * - Android'dagi boshqa brauzerlar (Mi, Yandex, Opera, Telegram ichidagi...): sahifa Chrome'da ochiladi,
 *   u yerda bir bosishda o'rnatiladi.
 * - O'rnatilgach tugma ko'rinmaydi.
 */
export default function InstallButton({ variant = 'compact' }) {
  const { installed, canPrompt, platform, promptInstall } = useInstallPrompt();
  // null | 'ios' | 'inapp' | 'menu' | 'tap' (Chrome'ga o'tilgandan so'ng: "endi bosing")
  const [hint, setHint] = useState(() => {
    if (variant !== 'compact' || typeof window === 'undefined') return null;
    const url = new URL(window.location.href);
    if (url.searchParams.get('install') !== '1') return null;
    url.searchParams.delete('install');
    window.history.replaceState(null, '', url.href);
    return 'tap';
  });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!hint) return undefined;
    const t = setTimeout(() => setHint(null), hint === 'inapp' ? 9000 : 6000);
    return () => clearTimeout(t);
  }, [hint]);

  if (installed) return null;

  const handleClick = async () => {
    if (platform === 'ios') {
      setHint(['inapp', 'firefox'].includes(getIOSBrowser()) ? 'inapp' : 'ios');
      return;
    }
    if (canPrompt) {
      setHint(null);
      const outcome = await promptInstall();
      if (outcome !== 'unavailable') return;
    }
    // Bu brauzer o'zi o'rnatolmaydi — Chrome'da ochamiz
    if (getAndroidBrowser() === 'other') {
      openInChrome();
      return;
    }
    setHint('menu');
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.split('#')[0]);
      setCopied(true);
    } catch {
      // ignore
    }
  };

  const styles = {
    compact:
      'inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/25 active:scale-95',
    sidebar:
      'flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/25 hover:brightness-110',
    card:
      'inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400',
  };

  const iosChrome = ['chrome', 'edge'].includes(getIOSBrowser());
  const where = (hint === 'ios' && iosChrome) || hint === 'tap' ? 'top' : 'bottom';
  const iosText =
    !iosChrome && getSafariMajor() >= 26
      ? '••• → Ulashish → “Bosh ekranga qo‘shish”'
      : 'Ulashish → “Bosh ekranga qo‘shish”';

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

      {hint &&
        createPortal(
          <div
            className={`fixed inset-x-0 z-[80] flex ${hint === 'tap' ? 'justify-end pr-14' : 'justify-center'} px-4 ${
              where === 'top'
                ? 'top-[calc(0.75rem+env(safe-area-inset-top))]'
                : 'bottom-[calc(1rem+env(safe-area-inset-bottom))]'
            }`}
            onClick={() => setHint(null)}
          >
            <div className={`flex flex-col ${hint === 'tap' ? 'items-end' : 'items-center'} ${where === 'top' ? 'flex-col-reverse' : ''}`}>
              <div className="flex items-center gap-2 rounded-2xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-2xl shadow-emerald-500/40">
                {hint === 'ios' && (
                  <>
                    <Share className="h-4 w-4 shrink-0" /> {iosText}
                  </>
                )}
                {hint === 'menu' && <>Brauzer menyusi (⋮) → “Ilovani o‘rnatish”</>}
                {hint === 'tap' && (
                  <>
                    <Download className="h-4 w-4 shrink-0" /> Endi “Yuklab olish”ni bosing
                  </>
                )}
                {hint === 'inapp' && (
                  <>
                    Safari’da oching
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        copyLink();
                      }}
                      className="ml-1 inline-flex items-center gap-1 rounded-lg bg-slate-950/15 px-2 py-1 text-xs cursor-pointer"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? 'Nusxalandi' : 'Havola'}
                    </button>
                  </>
                )}
              </div>
              {(hint === 'ios' || hint === 'tap') && (
                <span className={`ios-pointer text-3xl ${where === 'top' ? 'rotate-180' : ''}`}>👇</span>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
