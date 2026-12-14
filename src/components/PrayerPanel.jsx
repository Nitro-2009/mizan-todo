import { useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  Circle,
  Compass,
  MoonStar,
  Pencil,
  Save,
  Volume2,
  X,
} from 'lucide-react';
import { formatCountdown, getNextPrayer, toMinutes } from '../utils/storage';
import SunPath from './SunPath';
import QiblaModal from './QiblaModal';

const PRE_REMINDER_OPTIONS = [
  { value: 0, label: 'O‘z vaqtida' },
  { value: 5, label: '5 daq oldin' },
  { value: 10, label: '10 daq oldin' },
  { value: 15, label: '15 daq oldin' },
];

export default function PrayerPanel({
  prayers,
  sunrise,
  streak = 0,
  ramadan = null,
  syncError,
  preReminderMinutes,
  onChangePreReminder,
  onTogglePrayer,
  onUpdatePrayer,
  remindersEnabled,
  onToggleReminders,
  onTestReminder,
}) {
  const [editingId, setEditingId] = useState(null);
  const [qiblaOpen, setQiblaOpen] = useState(false);
  const [draft, setDraft] = useState({ name: '', time: '', rakat: '', note: '' });

  const completedCount = prayers.filter((p) => p.completed).length;
  const progress = Math.round((completedCount / prayers.length) * 100);
  const nextInfo = getNextPrayer(prayers);

  const startEdit = (prayer) => {
    setEditingId(prayer.id);
    setDraft({
      name: prayer.name,
      time: prayer.time,
      rakat: prayer.rakat || '',
      note: prayer.note || '',
    });
  };

  const saveEdit = (id) => {
    onUpdatePrayer(id, {
      name: draft.name.trim() || 'Namoz',
      time: draft.time || '00:00',
      rakat: draft.rakat.trim(),
      note: draft.note.trim(),
    });
    setEditingId(null);
  };

  return (
    <section
      id="namoz"
      className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-4 sm:p-5 shadow-xl shadow-slate-200/30 dark:shadow-black/25 backdrop-blur-md overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
            <MoonStar className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
              5 Mahal Namoz
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {completedCount}/5 ado etildi
              {streak > 0 && (
                <span className="ml-1.5 font-bold text-orange-500" title="Ketma-ket 5 mahal to‘liq o‘qilgan kunlar">
                  · 🔥 {streak} kun
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setQiblaOpen(true)}
            title="Qibla yo‘nalishi"
            className="rounded-xl p-2 text-emerald-500 hover:bg-emerald-500/15 transition cursor-pointer"
          >
            <Compass className="h-4 w-4" />
          </button>
          <button
            onClick={onTestReminder}
            title="Ovozli eslatmani sinab ko'rish"
            className="rounded-xl p-2 text-slate-400 hover:bg-amber-500/15 hover:text-amber-500 transition cursor-pointer"
          >
            <Volume2 className="h-4 w-4" />
          </button>
          <button
            onClick={onToggleReminders}
            title={remindersEnabled ? 'Ovozli eslatma yoqilgan' : 'Ovozli eslatmani yoqish'}
            className={`rounded-xl p-2 transition cursor-pointer ${
              remindersEnabled
                ? 'bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25'
                : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {remindersEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {ramadan && <RamadanCard prayers={prayers} day={ramadan.day} />}

      <SunPath prayers={prayers} sunrise={sunrise} fasting={Boolean(ramadan)} />

      {/* Namozdan oldin eslatish */}
      <div className="mt-3.5">
        <div className="flex items-center gap-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 px-2.5 py-1.5">
          <Bell className="h-3.5 w-3.5 shrink-0 text-amber-500" />
          <select
            value={preReminderMinutes}
            onChange={(e) => onChangePreReminder(Number(e.target.value))}
            className="flex-1 min-w-0 bg-transparent text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none cursor-pointer"
            title="Namozdan oldin eslatish"
          >
            {PRE_REMINDER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-white dark:bg-slate-900">
                Eslatma: {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {syncError && (
        <p className="mt-2 text-[11px] text-rose-500">
          {syncError} (oflayn vaqtlar saqlanib qoldi)
        </p>
      )}

      {/* Progress bar */}
      <div className="mt-3.5">
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-500 transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Prayer List */}
      <div className="mt-4 space-y-2.5">
        {prayers.map((prayer) => {
          const isNext = nextInfo?.prayer?.id === prayer.id && !prayer.completed;
          const isEditing = editingId === prayer.id;

          if (isEditing) {
            return (
              <div
                key={prayer.id}
                className="rounded-2xl border border-emerald-500/40 bg-slate-50 dark:bg-slate-950/70 p-3.5 space-y-2.5"
              >
                <div className="grid grid-cols-2 gap-2">
                  <div className="min-w-0">
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Nomi
                    </label>
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      className="w-full min-w-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Vaqti
                    </label>
                    <input
                      type="time"
                      value={draft.time}
                      onChange={(e) => setDraft({ ...draft, time: e.target.value })}
                      className="font-mono-num w-full min-w-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Rakatlar (masalan: 2 sunnat + 2 farz)"
                    value={draft.rakat}
                    onChange={(e) => setDraft({ ...draft, rakat: e.target.value })}
                    className="w-full min-w-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                  />
                  <input
                    type="text"
                    placeholder="Eslatma / Zikr"
                    value={draft.note}
                    onChange={(e) => setDraft({ ...draft, note: e.target.value })}
                    className="w-full min-w-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    onClick={() => setEditingId(null)}
                    className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" /> Bekor
                  </button>
                  <button
                    onClick={() => saveEdit(prayer.id)}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" /> Saqlash
                  </button>
                </div>
              </div>
            );
          }

          return (
            <div
              key={prayer.id}
              className={`group flex items-center justify-between gap-2 sm:gap-3 rounded-2xl border px-3 sm:px-3.5 py-3 transition-all overflow-hidden ${
                prayer.completed
                  ? 'border-emerald-500/30 bg-emerald-500/10'
                  : isNext
                  ? 'border-amber-500/40 bg-amber-500/10 shadow-sm'
                  : 'border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <button
                onClick={() => onTogglePrayer(prayer.id)}
                className="flex flex-1 min-w-0 items-center gap-2.5 sm:gap-3 text-left cursor-pointer"
                aria-label={`${prayer.name}: ${prayer.completed ? 'o‘qilmagan deb belgilash' : 'o‘qildi deb belgilash'}`}
              >
                {prayer.completed ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                ) : (
                  <Circle
                    className={`h-5 w-5 shrink-0 ${
                      isNext ? 'text-amber-500' : 'text-slate-400 dark:text-slate-600'
                    }`}
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                    <span
                      className={`text-sm font-semibold ${
                        prayer.completed
                          ? 'text-emerald-700 dark:text-emerald-300 line-through opacity-80'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {prayer.name}
                    </span>
                    {isNext && (
                      <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-600 dark:text-amber-300">
                        Keyingi
                      </span>
                    )}
                  </div>
                  {(prayer.rakat || prayer.note) && (
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {prayer.rakat}
                      {prayer.rakat && prayer.note ? ' · ' : ''}
                      {prayer.note}
                    </p>
                  )}
                </div>
              </button>

              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <span className="font-mono-num rounded-lg bg-white/80 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 px-2 sm:px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {prayer.time}
                </span>
                <button
                  onClick={() => startEdit(prayer)}
                  className="rounded-lg p-1.5 text-slate-400 opacity-80 group-hover:opacity-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-white transition cursor-pointer"
                  title="Tahrirlash"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {qiblaOpen && <QiblaModal onClose={() => setQiblaOpen(false)} />}
    </section>
  );
}

/** Ramazon: saharlik (og'iz yopish) va iftorgacha qolgan vaqt */
function RamadanCard({ prayers, day }) {
  const time = (id) => prayers.find((p) => p.id === id)?.time || '';
  const d = new Date();
  const now = d.getHours() * 60 + d.getMinutes();
  const fajr = toMinutes(time('bomdod'));
  const maghrib = toMinutes(time('shom'));
  const fasting = fajr !== null && maghrib !== null && now >= fajr && now < maghrib;
  const target = fasting ? maghrib : fajr;
  const left = target === null ? null : (target - now + 1440) % 1440;
  const pct = fasting ? Math.round(((now - fajr) / (maghrib - fajr)) * 100) : 0;

  return (
    <div className="mt-3.5 overflow-hidden rounded-2xl border border-amber-500/40 bg-gradient-to-br from-amber-500/15 via-emerald-500/10 to-indigo-500/15 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="text-sm font-bold text-slate-900 dark:text-white">
          🌙 Ramazon{day ? ` · ${day}-kun` : ''}
        </div>
        <div className="font-mono-num text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          Saharlik {time('bomdod')} · Iftor {time('shom')}
        </div>
      </div>
      <div className="mt-2 flex items-end justify-between gap-2">
        <div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {fasting ? 'Iftorgacha' : 'Saharlik tugashiga'}
          </div>
          <div className="font-mono-num text-2xl font-extrabold text-amber-600 dark:text-amber-300">
            {left === null ? '—' : formatCountdown(left)}
          </div>
        </div>
        <span className="text-3xl ramadan-lantern" aria-hidden="true">
          🏮
        </span>
      </div>
      {fasting && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-amber-500/15">
          <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-500 transition-all duration-700" style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}
