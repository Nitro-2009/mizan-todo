import { pushConfigured } from '../utils/push';
import { useState } from 'react';
import {
  ChevronRight,
  Cloud,
  Keyboard,
  PlayCircle,
  Monitor,
  Moon,
  Send,
  Sun,
  Sunset,
  UserCheck,
} from 'lucide-react';
import { MODULES } from '../data/defaults';
import { VIEW_META } from './Navigation';
import InstallButton from './InstallButton';
import { useInstallPrompt } from '../hooks/useInstallPrompt';

function Card({ title, subtitle, children }) {
  return (
    <section className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-4 sm:p-5 shadow-lg">
      <h2 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h2>
      {subtitle && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
      <div className="mt-3.5">{children}</div>
    </section>
  );
}

function Switch({ on, color = 'bg-emerald-500' }) {
  return (
    <span className={`h-6 w-11 shrink-0 rounded-full p-0.5 transition ${on ? color : 'bg-slate-300 dark:bg-slate-700'}`}>
      <span className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : ''}`} />
    </span>
  );
}

/** Bitta "Bildirishnomalar" tugmasi ostidagi holat matni */
function notifStatus({ on, permission, pushStatus }) {
  if (permission === 'denied')
    return { label: 'Bloklangan', tone: 'text-rose-500', hint: 'Brauzer bu sayt uchun bildirishnomalarni bloklagan.' };
  if (permission === 'unsupported')
    return { label: 'Qo‘llanmaydi', tone: 'text-slate-400', hint: 'Bu brauzer bildirishnomalarni qo‘llamaydi.' };
  if (!on)
    return {
      label: 'O‘chiq',
      tone: 'text-slate-400',
      hint: 'Yoqing — vazifa vaqti kelganda ilova ochiq yoki yopiq bo‘lsa ham xabar keladi.',
    };
  switch (pushStatus) {
    case 'on':
      return { label: 'Faol', tone: 'text-emerald-500', hint: 'Ilova ochiq va yopiq bo‘lganda ham keladi.' };
    case 'pending':
      return { label: 'Ulanmoqda…', tone: 'text-amber-500', hint: 'Fon bildirishnomalari ulanmoqda.' };
    case 'ios-install':
      return {
        label: 'Faol',
        tone: 'text-emerald-500',
        hint: 'Ilova ochiq bo‘lganda keladi. Yopiq holat uchun ilovani bosh ekranga qo‘shib, o‘sha yerdan oching.',
      };
    case 'unsupported':
      return { label: 'Faol', tone: 'text-emerald-500', hint: 'Bu brauzerda faqat ilova ochiq bo‘lganda keladi.' };
    case 'error':
      return {
        label: 'Qisman',
        tone: 'text-amber-500',
        hint: 'Ilova ochiq bo‘lganda keladi. Fon xizmatiga ulanib bo‘lmadi — o‘chirib, qayta yoqib ko‘ring.',
      };
    default:
      return { label: 'Faol', tone: 'text-emerald-500', hint: 'Ilova ochiq bo‘lganda keladi.' };
  }
}

export default function SettingsView({
  views,
  onNavigate,
  modules,
  onToggleModule,
  permission,
  remindersEnabled,
  onToggleNotifications,
  onTestNotification,
  onTestClosed,
  pushStatus,
  digest,
  onUpdateDigest,
  theme,
  onSetTheme,
  ramadanMode = 'auto',
  onSetRamadanMode,
  showRamadan = false,
  userName,
  onUpdateName,
  cloudUser,
  syncStatus,
  onReplayOnboarding,
}) {
  const [nameDraft, setNameDraft] = useState(userName);
  const { installed } = useInstallPrompt();
  const extraViews = views.slice(4); // pastki panelga sig'magan bo'limlar (telefonda)
  const notifOn = remindersEnabled && permission === 'granted';
  const notif = notifStatus({ on: notifOn, permission, pushStatus });


  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {extraViews.length > 0 && (
        <div className="lg:hidden grid grid-cols-2 gap-2">
          {extraViews.map((id) => {
            const meta = VIEW_META[id];
            const Icon = meta.icon;
            return (
              <button
                key={id}
                onClick={() => onNavigate(id)}
                className="flex items-center gap-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/80 px-3.5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <Icon className={`h-5 w-5 ${meta.accent}`} />
                <span className="flex-1 text-left">{meta.label}</span>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </button>
            );
          })}
        </div>
      )}

      {!installed && (
        <section className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-3xl border border-emerald-500/40 bg-gradient-to-r from-emerald-500/15 to-teal-500/10 p-4 sm:p-5">
          <div className="flex-1">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Mizan’ni ilova sifatida o‘rnating</h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              Bosh ekrandan bir bosishda ochiladi, internetsiz ishlaydi va eslatmalar ishonchliroq keladi.
            </p>
          </div>
          <InstallButton variant="card" />
        </section>
      )}

      <Card
        title="Qo‘shimcha imkoniyatlar"
        subtitle="Asosiy bo‘lim — Vazifalar. Kerakli bo‘limlarni yoqing, ular menyuda paydo bo‘ladi."
      >
        <div className="space-y-2">
          {MODULES.map((m) => {
            const meta = VIEW_META[m.id];
            const Icon = meta.icon;
            const on = Boolean(modules[m.id]);
            return (
              <button
                key={m.id}
                onClick={() => onToggleModule(m.id, !on)}
                className={`flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition cursor-pointer ${
                  on
                    ? 'border-emerald-500/40 bg-emerald-500/5'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
                aria-pressed={on}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
                  <Icon className={`h-5 w-5 ${meta.accent}`} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-900 dark:text-white">{m.label}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">{m.description}</span>
                </span>
                <Switch on={on} />
              </button>
            );
          })}
        </div>
      </Card>

      <Card title="Bildirishnomalar" subtitle="Vazifa, namoz va boshqa eslatmalar vaqti kelganda xabar beriladi.">
        <div className="space-y-2.5">
          <button
            onClick={onToggleNotifications}
            disabled={pushStatus === 'pending' || permission === 'unsupported'}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 px-3.5 py-3 text-left disabled:cursor-default cursor-pointer"
          >
            <span className="min-w-0">
              <span className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                Bildirishnomalar
                <span className={`text-[11px] font-bold ${notif.tone}`}>· {notif.label}</span>
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">{notif.hint}</span>
            </span>
            <Switch on={notifOn} />
          </button>
          {permission === 'denied' && (
            <p className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-500">
              Ruxsat berish uchun: manzil satridagi qulf belgisi → “Bildirishnomalar” → “Ruxsat berish”, so‘ng sahifani
              yangilang.
            </p>
          )}

          <button
            onClick={() => onUpdateDigest({ enabled: !digest.enabled })}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 px-3.5 py-3 text-left cursor-pointer"
          >
            <span>
              <span className="block text-sm font-semibold text-slate-900 dark:text-white">Ertalabki kun rejasi</span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">Har kuni bugungi vazifalar ro‘yxati</span>
            </span>
            <span className="flex items-center gap-2">
              {digest.enabled && (
                <input
                  type="time"
                  value={digest.time}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => onUpdateDigest({ time: e.target.value || '08:00' })}
                  className="font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-xs"
                />
              )}
              <Switch on={digest.enabled} />
            </span>
          </button>

          <button
            onClick={onTestNotification}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-emerald-500/40 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" /> Sinov bildirishnomasi yuborish
          </button>
          {notifOn && pushStatus === 'on' && (
            <button
              onClick={onTestClosed}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-2.5 text-xs font-semibold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/10 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" /> Yopiq holatda sinash (1 daqiqa)
            </button>
          )}
        </div>
      </Card>

      <Card title="Ko‘rinish">
        <div className="grid grid-cols-4 gap-2">
          {[
            { id: 'light', label: 'Yorug‘', icon: Sun },
            { id: 'dark', label: 'Tungi', icon: Moon },
            { id: 'auto', label: 'Quyosh', icon: Sunset },
            { id: 'system', label: 'Tizim', icon: Monitor },
          ].map((opt) => (
            <button
              key={opt.id}
              onClick={() => onSetTheme(opt.id)}
              className={`flex flex-col items-center gap-1.5 rounded-2xl border py-3 text-xs font-semibold transition cursor-pointer ${
                theme === opt.id
                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <opt.icon className="h-5 w-5" />
              {opt.label}
            </button>
          ))}
        </div>
        {theme === 'auto' && (
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            Quyosh chiqqach yorug‘, shom kirgach qorong‘i rejimga o‘tadi.
          </p>
        )}
      </Card>

      {showRamadan && (
        <Card title="Ramazon rejimi">
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'auto', label: 'Avtomatik' },
              { id: 'on', label: 'Yoqilgan' },
              { id: 'off', label: 'O‘chiq' },
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => onSetRamadanMode(opt.id)}
                className={`rounded-2xl border py-2.5 text-xs font-semibold transition cursor-pointer ${
                  ramadanMode === opt.id
                    ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            Ramazon oyida saharlik va iftorgacha qolgan vaqt ko‘rsatiladi, saharlikdan 30 daqiqa oldin va iftor vaqtida eslatma keladi.
            “Avtomatik” — hijriy taqvim bo‘yicha o‘zi yoqiladi.
          </p>
        </Card>
      )}

      <Card title="Profil">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onUpdateName(nameDraft.trim());
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1 min-w-0">
            <UserCheck className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-500" />
            <input
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder="Ismingiz"
              className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 pl-10 pr-3 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-emerald-500"
            />
          </div>
          <button
            type="submit"
            disabled={nameDraft.trim() === userName}
            className="shrink-0 rounded-2xl bg-slate-900 dark:bg-slate-800 px-4 text-xs font-bold text-white disabled:opacity-40 cursor-pointer"
          >
            Saqlash
          </button>
        </form>
        {cloudUser && (
          <p className="mt-2.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Cloud className={`h-4 w-4 ${syncStatus === 'error' ? 'text-amber-500' : 'text-emerald-500'}`} />
            {syncStatus === 'error'
              ? 'Bulutga saqlab bo‘lmadi — internet qaytganda qayta urinadi'
              : 'Ma’lumotlaringiz avtomatik ravishda bulutda saqlanmoqda'}
          </p>
        )}
      </Card>

      <Card title="Yordam">
        <button
          onClick={onReplayOnboarding}
          className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 px-3.5 py-3 text-left hover:border-emerald-500/40 cursor-pointer"
        >
          <PlayCircle className="h-5 w-5 text-emerald-500" />
          <span className="flex-1 text-sm font-semibold text-slate-900 dark:text-white">Tanishuvni qayta ko‘rish</span>
          <ChevronRight className="h-4 w-4 text-slate-400" />
        </button>
        <div className="mt-3 hidden lg:block rounded-2xl bg-slate-50 dark:bg-slate-950/50 p-3.5">
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            <Keyboard className="h-4 w-4" /> Tezkor tugmalar
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300">
            {[
              ['N', 'Yangi vazifa'],
              ['/', 'Qidirish'],
              ['Ctrl + B', 'Menyuni yopish / ochish'],
              ['Esc', 'Oynani yopish'],
            ].map(([k, label]) => (
              <div key={k} className="flex items-center gap-2">
                <kbd className="min-w-[2rem] rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 text-center font-mono text-[11px] font-bold">
                  {k}
                </kbd>
                {label}
              </div>
            ))}
          </dl>
        </div>
        <p className="mt-3 lg:hidden text-xs text-slate-500 dark:text-slate-400">
          💡 Vazifani o‘ngga suring — bajarildi, chapga — o‘chirish.
        </p>
      </Card>

      <p className="pb-2 text-center text-[11px] text-slate-400">
        Mizan · versiya {__APP_VERSION__} · server {pushConfigured ? '✓' : '✗'}
      </p>
    </div>
  );
}
