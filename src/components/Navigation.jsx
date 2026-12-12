import { isCloudConfigured } from '../lib/supabase';
import {
  BarChart3,
  Bell,
  BellOff,
  Clock,
  Cloud,
  CloudUpload,
  Droplets,
  ListTodo,
  Menu,
  Moon,
  MoonStar,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sun,
  Wallet,
} from 'lucide-react';
import { MODULES } from '../data/defaults';
import InstallButton from './InstallButton';

const assetBase = import.meta.env.BASE_URL || './';

export const VIEW_META = {
  tasks: { label: 'Vazifalar', short: 'Vazifalar', icon: ListTodo, accent: 'text-emerald-500' },
  prayers: { label: 'Namoz vaqtlari', short: 'Namoz', icon: MoonStar, accent: 'text-amber-500' },
  timeline: { label: 'Kun jadvali', short: 'Jadval', icon: Clock, accent: 'text-sky-500' },
  water: { label: 'Suv balansi', short: 'Suv', icon: Droplets, accent: 'text-cyan-500' },
  expenses: { label: 'Xarajatlar', short: 'Xarajat', icon: Wallet, accent: 'text-violet-500' },
  stats: { label: 'Statistika', short: 'Statistika', icon: BarChart3, accent: 'text-orange-500' },
  settings: { label: 'Sozlamalar', short: 'Menyu', icon: Settings, accent: 'text-slate-500' },
};

export function getEnabledViews(modules) {
  return ['tasks', ...MODULES.filter((m) => modules?.[m.id]).map((m) => m.id)];
}

/* --------------------------- Kompyuter: yon panel --------------------------- */

export function Sidebar({
  views,
  active,
  onNavigate,
  badges = {},
  isDark,
  onToggleTheme,
  cloudUser,
  onOpenAuth,
  remindersOn,
  open = true,
  onToggle,
}) {
  return (
    <>
      {/* Yon panel yopiq bo'lganda — uni ochish tugmasi */}
      <button
        onClick={onToggle}
        className={`hidden lg:flex fixed top-5 left-4 z-30 h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 text-slate-600 dark:text-slate-300 shadow-lg backdrop-blur hover:border-emerald-500/50 transition-all duration-300 cursor-pointer ${
          open ? 'pointer-events-none opacity-0 -translate-x-4' : 'opacity-100 translate-x-0'
        }`}
        title="Menyuni ochish (Ctrl+B)"
        aria-label="Menyuni ochish"
      >
        <PanelLeftOpen className="h-5 w-5" />
      </button>

    <aside
      className={`hidden lg:flex fixed inset-y-0 left-0 z-30 w-64 flex-col border-r border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-[#0a0f1c]/90 backdrop-blur-xl transition-transform duration-300 ease-out ${
        open ? 'translate-x-0' : '-translate-x-full'
      }`}
      aria-hidden={!open}
    >
      <div className="flex items-center gap-3 px-5 pt-6 pb-5">
        <img src={`${assetBase}icons/icon-192.png`} alt="" className="h-10 w-10 rounded-xl shadow-md" />
        <div className="flex-1 min-w-0">
          <div className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
            Mizan
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Vaqt, tartib va baraka</div>
        </div>
        <button
          onClick={onToggle}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-white transition cursor-pointer"
          title="Menyuni yopish (Ctrl+B)"
          aria-label="Menyuni yopish"
        >
          <PanelLeftClose className="h-[18px] w-[18px]" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 space-y-1">
        {views.map((id) => {
          const meta = VIEW_META[id];
          const Icon = meta.icon;
          const isActive = active === id;
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className={`group flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-md'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
              }`}
            >
              <Icon className={`h-[18px] w-[18px] ${isActive ? '' : meta.accent}`} />
              <span className="flex-1 text-left">{meta.label}</span>
              {badges[id] > 0 && (
                <span
                  className={`font-mono-num rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    isActive ? 'bg-emerald-500 text-slate-950' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                  }`}
                >
                  {badges[id]}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-3 mt-3 border-t border-slate-200/80 dark:border-slate-800/80">
          <button
            onClick={() => onNavigate('settings')}
            className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition cursor-pointer ${
              active === 'settings'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-md'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
            }`}
          >
            <Settings className="h-[18px] w-[18px]" />
            <span className="flex-1 text-left">Sozlamalar</span>
          </button>
          {views.length === 1 && (
            <p className="px-3.5 pt-2 text-[11px] leading-relaxed text-slate-400">
              Namoz vaqtlari, suv balansi, xarajatlar va boshqa imkoniyatlarni Sozlamalardan yoqing.
            </p>
          )}
        </div>
      </nav>

      <div className="space-y-2 p-4">
        <InstallButton variant="sidebar" />
        <div className="flex items-center gap-2">
          {(isCloudConfigured || cloudUser) ? (
          <button
            onClick={onOpenAuth}
            className={`flex flex-1 min-w-0 items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
              cloudUser
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:border-emerald-500/40'
            }`}
            title={cloudUser ? cloudUser.email : 'Bulutli sinxronizatsiya'}
          >
            {cloudUser ? <Cloud className="h-4 w-4 shrink-0" /> : <CloudUpload className="h-4 w-4 shrink-0 text-sky-500" />}
            <span className="truncate">{cloudUser ? cloudUser.email : 'Akkauntga kirish'}</span>
          </button>
          ) : (
            <div className="flex-1" />
          )}
          <button
            onClick={() => onNavigate('settings')}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer ${
              remindersOn
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
                : 'border-slate-200 dark:border-slate-800 text-slate-400'
            }`}
            title={remindersOn ? 'Eslatmalar yoqilgan' : 'Eslatmalar o‘chiq'}
          >
            {remindersOn ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
          </button>
          <button
            onClick={onToggleTheme}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-300 hover:border-emerald-500/40 transition cursor-pointer"
            title={isDark ? 'Yorug‘ rejim' : 'Tungi rejim'}
          >
            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </aside>
    </>
  );
}

/* --------------------------- Telefon: yuqori sarlavha --------------------------- */

export function MobileHeader({ title, remindersOn, onOpenSettings }) {
  return (
    <header className="lg:hidden sticky top-0 z-30 border-b border-slate-200/70 dark:border-slate-800/70 bg-white/85 dark:bg-[#070b14]/85 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
      <div className="flex items-center justify-between gap-2 px-4 h-14">
        <div className="flex items-center gap-2.5 min-w-0">
          <img src={`${assetBase}icons/icon-192.png`} alt="" className="h-8 w-8 rounded-lg shrink-0" />
          <div className="min-w-0">
            <div className="text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white truncate leading-tight">
              {title}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">Mizan</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <InstallButton variant="compact" />
          <button
            onClick={onOpenSettings}
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition cursor-pointer ${
              remindersOn ? 'text-emerald-500' : 'text-slate-400'
            }`}
            aria-label="Eslatmalar sozlamasi"
          >
            {remindersOn ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
          </button>
        </div>
      </div>
    </header>
  );
}

/* --------------------------- Telefon: pastki tab-bar --------------------------- */

export function BottomNav({ views, active, onNavigate, badges = {}, hidden = false }) {
  // Pastda ko'pi bilan 4 ta bo'lim + "Menyu" (qolganlari Menyu ichida)
  const visible = views.slice(0, 4);
  const items = [...visible, 'settings'];
  const settingsActive = active === 'settings' || (!visible.includes(active) && active !== 'settings');

  return (
    <nav className={`lg:hidden fixed bottom-0 inset-x-0 z-30 transition-transform duration-300 ${hidden ? 'translate-y-full' : 'translate-y-0'} border-t border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-[#0a0f1c]/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]`}>
      <div className="mx-auto flex max-w-lg items-stretch justify-around px-1">
        {items.map((id) => {
          const meta = VIEW_META[id];
          const Icon = id === 'settings' ? Menu : meta.icon;
          const isActive = id === 'settings' ? settingsActive : active === id;
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className={`relative flex flex-1 flex-col items-center gap-0.5 pt-2 pb-1.5 text-[11px] font-semibold transition cursor-pointer ${
                isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <span
                className={`flex h-8 w-14 items-center justify-center rounded-full transition ${
                  isActive ? 'bg-emerald-500/15' : ''
                }`}
              >
                <Icon className="h-5 w-5" />
              </span>
              <span className="truncate max-w-full">{meta.short}</span>
              {badges[id] > 0 && (
                <span className="font-mono-num absolute top-1 right-[calc(50%-24px)] min-w-[18px] rounded-full bg-emerald-500 px-1 text-[10px] font-bold leading-[18px] text-slate-950">
                  {badges[id]}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
