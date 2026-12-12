import { useState } from 'react';
import {
  BellRing,
  ChevronRight,
  Cloud,
  CloudUpload,
  Keyboard,
  PlayCircle,
  Download,
  Monitor,
  Moon,
  Send,
  Sun,
  Trash2,
  Upload,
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

const PUSH_TEXT = {
  on: { label: 'Faol', tone: 'text-emerald-500', hint: 'Ilova va brauzer yopiq bo‘lsa ham eslatmalar keladi.' },
  off: { label: 'O‘chiq', tone: 'text-slate-400', hint: 'Yoqsangiz, ilova yopiq bo‘lganda ham eslatmalar keladi.' },
  pending: { label: 'Ulanmoqda…', tone: 'text-amber-500', hint: '' },
  error: { label: 'Xatolik', tone: 'text-rose-500', hint: 'Server bilan bog‘lanib bo‘lmadi. Keyinroq qayta urinib ko‘ring.' },
  blocked: {
    label: 'Ruxsat yo‘q',
    tone: 'text-rose-500',
    hint: 'Brauzer sozlamalarida ushbu sayt uchun bildirishnomalarga ruxsat bering.',
  },
  'ios-install': {
    label: 'Avval o‘rnating',
    tone: 'text-amber-500',
    hint: 'iPhone’da fon bildirishnomalari uchun ilovani bosh ekranga qo‘shib, o‘sha yerdan oching.',
  },
  unsupported: {
    label: 'Qo‘llanmaydi',
    tone: 'text-slate-400',
    hint: 'Bu brauzer fon bildirishnomalarini qo‘llamaydi. Ilova ochiq bo‘lganda eslatmalar keladi.',
  },
  unconfigured: {
    label: 'Server sozlanmagan',
    tone: 'text-slate-400',
    hint: 'Hozircha eslatmalar ilova (yoki brauzer oynasi) ochiq bo‘lganda keladi. To‘liq fon rejimi uchun server sozlanishi kerak (README).',
  },
};

export default function SettingsView({
  views,
  onNavigate,
  modules,
  onToggleModule,
  permission,
  remindersEnabled,
  onToggleReminders,
  onEnableNotifications,
  onTestNotification,
  pushStatus,
  onTogglePush,
  digest,
  onUpdateDigest,
  theme,
  onSetTheme,
  userName,
  onUpdateName,
  cloudUser,
  onOpenAuth,
  onExport,
  onImport,
  onClearCompleted,
  completedCount,
  onReplayOnboarding,
}) {
  const [nameDraft, setNameDraft] = useState(userName);
  const { installed } = useInstallPrompt();
  const extraViews = views.slice(4); // pastki panelga sig'magan bo'limlar (telefonda)
  const push = PUSH_TEXT[pushStatus] || PUSH_TEXT.off;

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        onImport(JSON.parse(ev.target.result));
      } catch {
        alert('Noto‘g‘ri JSON fayl!');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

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
          {permission === 'default' && (
            <button
              onClick={onEnableNotifications}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
            >
              <BellRing className="h-4 w-4" /> Bildirishnomalarga ruxsat berish
            </button>
          )}
          {permission === 'denied' && (
            <p className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-500">
              Bildirishnomalar brauzerda bloklangan. Manzil satridagi qulf belgisi → “Bildirishnomalar” →
              “Ruxsat berish” ni tanlang.
            </p>
          )}

          <button
            onClick={onToggleReminders}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 px-3.5 py-3 text-left cursor-pointer"
          >
            <span>
              <span className="block text-sm font-semibold text-slate-900 dark:text-white">Eslatmalar</span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">Ovoz, ilova ichidagi banner va bildirishnoma</span>
            </span>
            <Switch on={remindersEnabled} />
          </button>

          <button
            onClick={onTogglePush}
            disabled={['unconfigured', 'unsupported', 'pending', 'ios-install'].includes(pushStatus) || !remindersEnabled}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 px-3.5 py-3 text-left disabled:cursor-default cursor-pointer"
          >
            <span className="min-w-0">
              <span className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                Ilova yopiq bo‘lganda ham
                <span className={`text-[11px] font-bold ${push.tone}`}>· {push.label}</span>
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">{push.hint}</span>
            </span>
            <Switch on={pushStatus === 'on'} />
          </button>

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
        </div>
      </Card>

      <Card title="Ko‘rinish">
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'light', label: 'Yorug‘', icon: Sun },
            { id: 'dark', label: 'Tungi', icon: Moon },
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
      </Card>

      <Card title="Profil va bulut">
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
        <button
          onClick={onOpenAuth}
          className="mt-2.5 flex w-full items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 px-3.5 py-3 text-left cursor-pointer hover:border-emerald-500/40"
        >
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              cloudUser ? 'bg-emerald-500/15 text-emerald-500' : 'bg-sky-500/15 text-sky-500'
            }`}
          >
            {cloudUser ? <Cloud className="h-5 w-5" /> : <CloudUpload className="h-5 w-5" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              {cloudUser ? 'Bulut bilan ulangan' : 'Akkauntga kirish'}
              {!cloudUser && (
                <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
                  ixtiyoriy
                </span>
              )}
            </span>
            <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
              {cloudUser
                ? cloudUser.email
                : 'Telefon va kompyuterda bir xil vazifalar. Bildirishnomalar uchun shart emas.'}
            </span>
          </span>
          <ChevronRight className="h-4 w-4 text-slate-400" />
        </button>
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

      <Card title="Ma’lumotlar" subtitle="Barcha ma’lumotlar qurilmangizda saqlanadi.">
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onExport}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800 px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Download className="h-4 w-4" /> Zaxira nusxa
          </button>
          <label className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800 px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer">
            <Upload className="h-4 w-4" /> Tiklash
            <input type="file" accept="application/json,.json" onChange={handleFile} className="hidden" />
          </label>
        </div>
        <button
          onClick={onClearCompleted}
          disabled={completedCount === 0}
          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-rose-500/30 px-3 py-2.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 disabled:opacity-40 cursor-pointer"
        >
          <Trash2 className="h-4 w-4" /> Bajarilgan vazifalarni tozalash ({completedCount})
        </button>
      </Card>

      <p className="pb-2 text-center text-[11px] text-slate-400">
        Mizan · versiya {__APP_VERSION__}
      </p>
    </div>
  );
}
