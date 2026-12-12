import { useEffect, useState } from 'react';
import { X, Clock, Flag, Tag, CalendarClock, Repeat, CalendarDays, Bell } from 'lucide-react';
import { CATEGORIES, PRIORITIES, REMIND_BEFORE_OPTIONS } from '../data/defaults';
import { getTodayKey, getTomorrowKey } from '../utils/storage';

const DURATION_PRESETS = [15, 25, 45, 60, 90];

export default function TaskModal({ isOpen, onClose, onSave, editingTask }) {
  const todayKey = getTodayKey();
  const tomorrowKey = getTomorrowKey();
  const [title, setTitle] = useState(editingTask?.title || '');
  const [description, setDescription] = useState(editingTask?.description || '');
  const [category, setCategory] = useState(editingTask?.category || 'ish');
  const [priority, setPriority] = useState(editingTask?.priority || 'orta');
  const [duration, setDuration] = useState(editingTask?.duration || 25);
  const [scheduledTime, setScheduledTime] = useState(editingTask?.scheduledTime || '');
  const [dueDate, setDueDate] = useState(
    (editingTask?.carriedOver && editingTask?.carriedOverFor) || editingTask?.dueDate || todayKey
  );
  const [remindBefore, setRemindBefore] = useState(Number(editingTask?.remindBefore) || 0);
  const [isDaily, setIsDaily] = useState(Boolean(editingTask?.isDaily));

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: editingTask?.id || `task-${Date.now()}`,
      title: title.trim(),
      description: description.trim(),
      category,
      priority,
      duration: Math.max(5, Number(duration) || 25),
      scheduledTime: scheduledTime.trim(),
      remindBefore: scheduledTime.trim() ? Number(remindBefore) || 0 : 0,
      dueDate: isDaily ? null : dueDate || todayKey,
      isDaily,
      // Sana qo'lda tanlangani uchun "ertaga ko'chirilgan" belgisi olib tashlanadi
      carriedOver: false,
      carriedOverFor: null,
      completed: editingTask?.completed || false,
      createdAt: editingTask?.createdAt || new Date().toISOString(),
      completedAt: editingTask?.completedAt || null,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 sm:p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            {editingTask ? 'Vazifani tahrirlash' : 'Yangi vazifa qo‘shish'}
          </h2>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Vazifa nomi *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Masalan: Loyiha dizaynini yakunlash"
              className="w-full min-w-0 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 px-3.5 py-2.5 text-base sm:text-sm text-slate-900 dark:text-white outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Qisqacha izoh (ixtiyoriy)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Qo'shimcha tafsilotlar yoki eslatma..."
              className="w-full min-w-0 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-emerald-500 resize-none"
            />
          </div>

          {/* Category */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
              <Tag className="h-3.5 w-3.5 text-emerald-500" /> Kategoriya
            </label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${active
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                  >
                    <span
                      className="mr-1.5 inline-block h-2 w-2 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Priority */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
              <Flag className="h-3.5 w-3.5 text-amber-500" /> Muhimlilik darajasi
            </label>
            <div className="grid grid-cols-3 gap-2">
              {Object.values(PRIORITIES).map((p) => {
                const active = priority === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPriority(p.id)}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2 text-xs font-semibold transition cursor-pointer ${active
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 text-slate-600 dark:text-slate-400'
                      }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${p.dotClass}`} />
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Duration & Scheduled Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                <Clock className="h-3.5 w-3.5 text-sky-500" /> Davomiyligi (daq)
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {DURATION_PRESETS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDuration(mins)}
                    className={`font-mono-num rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${Number(duration) === mins
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                  >
                    {mins}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={5}
                max={480}
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="font-mono-num w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 px-3 py-1.5 text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                <CalendarClock className="h-3.5 w-3.5 text-violet-500" /> Rejalangan vaqt
              </label>
              <input
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="font-mono-num w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-emerald-500"
              />
              {scheduledTime ? (
                <label className="mt-2 flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5">
                  <Bell className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <select
                    value={remindBefore}
                    onChange={(e) => setRemindBefore(Number(e.target.value))}
                    className="flex-1 min-w-0 bg-transparent text-xs font-semibold text-emerald-700 dark:text-emerald-200 outline-none cursor-pointer"
                  >
                    {REMIND_BEFORE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value} className="bg-white dark:bg-slate-900">
                        Eslatma: {o.label}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <p className="mt-1 text-[11px] text-slate-400">
                  Soat belgilasangiz — vaqtida bildirishnoma keladi
                </p>
              )}
            </div>
          </div>

          {/* Due Date */}
          {!isDaily && (
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                <CalendarDays className="h-3.5 w-3.5 text-emerald-500" /> Sana (Muddat)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDueDate(todayKey)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    dueDate === todayKey
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Bugun
                </button>
                <button
                  type="button"
                  onClick={() => setDueDate(tomorrowKey)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    dueDate === tomorrowKey
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Ertaga
                </button>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="font-mono-num flex-1 min-w-[140px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 px-3 py-1.5 text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          )}

          {/* Daily Habit Toggle */}
          <button
            type="button"
            onClick={() => setIsDaily((d) => !d)}
            className={`w-full flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition cursor-pointer ${isDaily
                ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 text-slate-600 dark:text-slate-300'
              }`}
          >
            <div className="flex items-center gap-2.5">
              <Repeat className={`h-4 w-4 ${isDaily ? 'text-emerald-500' : 'text-slate-400'}`} />
              <div>
                <div className="text-xs font-semibold">Har kunlik odat (Daily Habit)</div>
                <div className="text-[11px] opacity-75">
                  Har kuni avtomatik qayta faollashadi
                </div>
              </div>
            </div>
            <div
              className={`h-5 w-9 rounded-full p-0.5 transition ${isDaily ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                }`}
            >
              <div
                className={`h-4 w-4 rounded-full bg-white transition-transform ${isDaily ? 'translate-x-4' : 'translate-x-0'
                  }`}
              />
            </div>
          </button>

          <div className="sticky bottom-0 -mx-4 sm:mx-0 flex justify-end gap-2.5 border-t border-slate-200 dark:border-slate-800 sm:border-0 bg-white dark:bg-slate-900 px-4 sm:px-0 pt-3 pb-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              className="flex-1 sm:flex-none rounded-xl bg-emerald-500 px-5 py-3 sm:py-2 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/25 hover:bg-emerald-400 cursor-pointer"
            >
              {editingTask ? 'Saqlash' : 'Qo‘shish'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
