import { useState } from 'react';
import { Check, Compass, Copy, Ellipsis, Share, SquarePlus, ToggleRight } from 'lucide-react';
import { getIOSBrowser, getSafariMajor } from '../hooks/useInstallPrompt';

function Step({ n, icon, children }) {
  return (
    <li className="ob-up flex items-center gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3" style={{ animationDelay: `${n * 90}ms` }}>
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-500">
        {icon}
        <span className="absolute -left-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-bold text-slate-950">
          {n}
        </span>
      </span>
      <span className="text-sm text-slate-700 dark:text-slate-200">{children}</span>
    </li>
  );
}

/** Ekranning tegishli joyiga ishora qiluvchi sakrovchi o'q */
function Pointer({ where }) {
  const pos = {
    'bottom-center': 'bottom-[calc(0.5rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2',
    'bottom-right': 'bottom-[calc(0.5rem+env(safe-area-inset-bottom))] right-5',
    'top-right': 'top-[calc(0.5rem+env(safe-area-inset-top))] right-5',
  }[where];
  const up = where.startsWith('top');
  return (
    <div className={`pointer-events-none fixed z-[61] ${pos}`}>
      <div className={`ios-pointer flex flex-col items-center gap-1 ${up ? 'flex-col-reverse' : ''}`}>
        <span className="rounded-full bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 shadow-lg">Shu yerda</span>
        <span className={`text-3xl drop-shadow-lg ${up ? 'rotate-180' : ''}`}>👇</span>
      </div>
    </div>
  );
}

/** iPhone / iPad uchun brauzerga mos "Bosh ekranga qo'shish" ko'rsatmasi */
export default function IOSInstallGuide() {
  const browser = getIOSBrowser();
  const safariNew = browser === 'safari' && getSafariMajor() >= 26;
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.split('#')[0]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // eslint-disable-next-line no-alert
      window.prompt('Havolani nusxalang:', window.location.href);
    }
  };

  if (browser === 'inapp' || browser === 'firefox') {
    return (
      <div className="mt-4 space-y-3">
        <p className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-200">
          {browser === 'inapp'
            ? 'Siz ilova ichidagi brauzerdasiz (Telegram, Instagram va h.k.). Bu yerdan o‘rnatib bo‘lmaydi — saytni Safari’da oching.'
            : 'Firefox iPhone’da ilova o‘rnatishni qo‘llamaydi — saytni Safari’da oching.'}
        </p>
        <ol className="space-y-2.5">
          <Step n={1} icon={<Copy className="h-5 w-5" />}>
            Pastdagi tugma bilan <b>havolani nusxalang</b>
          </Step>
          <Step n={2} icon={<Compass className="h-5 w-5" />}>
            <b>Safari</b>’ni oching va havolani manzil satriga qo‘ying
          </Step>
          <Step n={3} icon={<SquarePlus className="h-5 w-5" />}>
            So‘ng yana <b>“Yuklab olish”</b> tugmasini bosing
          </Step>
        </ol>
        {browser === 'inapp' && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Yoki yuqori o‘ng burchakdagi <b>•••</b> → <b>“Safari’da ochish”</b> (Open in Safari).
          </p>
        )}
        <button
          onClick={copyLink}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 cursor-pointer"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Nusxalandi!' : 'Havolani nusxalash'}
        </button>
      </div>
    );
  }

  const isChromeLike = browser === 'chrome' || browser === 'edge';

  return (
    <>
      <ol className="mt-4 space-y-2.5">
        {isChromeLike ? (
          <Step n={1} icon={<Share className="h-5 w-5" />}>
            Manzil satri yonidagi <b>“Ulashish”</b> <Share className="inline h-3.5 w-3.5" /> belgisini bosing
          </Step>
        ) : safariNew ? (
          <>
            <Step n={1} icon={<Ellipsis className="h-5 w-5" />}>
              Pastdagi <b>•••</b> tugmasini bosing
            </Step>
            <Step n={2} icon={<Share className="h-5 w-5" />}>
              <b>“Ulashish”</b> (Share) ni tanlang
            </Step>
          </>
        ) : (
          <Step n={1} icon={<Share className="h-5 w-5" />}>
            Safari pastidagi <b>“Ulashish”</b> <Share className="inline h-3.5 w-3.5" /> tugmasini bosing
          </Step>
        )}
        <Step n={safariNew ? 3 : 2} icon={<SquarePlus className="h-5 w-5" />}>
          Ro‘yxatni pastga suring → <b>“Bosh ekranga qo‘shish”</b> (Add to Home Screen)
        </Step>
        <Step n={safariNew ? 4 : 3} icon={<ToggleRight className="h-5 w-5" />}>
          <b>“Veb-ilova sifatida ochish”</b> yoqilgan bo‘lsin → <b>Qo‘shish</b>
        </Step>
      </ol>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
        Keyin Mizan’ni bosh ekrandagi belgidan oching — shunda ilova to‘liq ekranda ishlaydi va fon bildirishnomalari keladi.
        Belgi ko‘rinmasa, iOS’ni yangilang (16.4 va undan yuqori kerak).
      </p>
      <Pointer where={isChromeLike ? 'top-right' : safariNew ? 'bottom-right' : 'bottom-center'} />
    </>
  );
}
