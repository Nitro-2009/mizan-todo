import { useState } from 'react';
import {
  ArrowRightCircle,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  GripVertical,
  Pencil,
  Play,
  Plus,
  Repeat,
  Search,
  Trash2,
  Zap,
} from 'lucide-react';
import { CATEGORIES, PRIORITIES } from '../data/defaults';
import { getTodayKey, getTomorrowKey } from '../utils/storage';

export default function TaskList({
  tasks,
  onToggleTask,
  onDeleteTask,
  onEditTask,
  onAddTask,
  onQuickAddTask,
  onStartFocus,
  onReorderTasks,
  onCarryOverTasks,
  isDark,
}) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [quickTitle, setQuickTitle] = useState('');
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);

  const todayKey = getTodayKey();
  const tomorrowKey = getTomorrowKey();

  const handleQuickSubmit = (e) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    onQuickAddTask(quickTitle.trim());
    setQuickTitle('');
  };

  const canDrag =
    !search.trim() && categoryFilter === 'all' && statusFilter === 'all';

  const filteredTasks = tasks.filter((t) => {
    if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
    if (statusFilter === 'active' && t.completed) return false;
    if (statusFilter === 'done' && !t.completed) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        (t.description && t.description.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const doneCount = tasks.filter((t) => t.completed).length;
  const activeNonDailyCount = tasks.filter((t) => !t.completed && !t.isDaily).length;
  const totalMinutes = tasks
    .filter((t) => !t.completed)
    .reduce((sum, t) => sum + (Number(t.duration) || 0), 0);

  const handleDrop = (targetId) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    onReorderTasks(draggedId, targetId);
    setDraggedId(null);
    setDragOverId(null);
  };

  return (
    <section className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-4 sm:p-6 shadow-xl shadow-slate-200/30 dark:shadow-black/25 backdrop-blur-md">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Vazifalar boshqaruvi
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {doneCount}/{tasks.length} bajarildi · Qolgan reja: ~{totalMinutes} daqiqa
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeNonDailyCount > 0 && (
            <button
              onClick={onCarryOverTasks}
              title="Bajarilmagan vazifalarni ertangi kunga o'tkazish"
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-amber-500/50 hover:text-amber-500 transition cursor-pointer"
            >
              <ArrowRightCircle className="h-4 w-4 text-amber-500" />
              <span>Ertaga ko‘chirish</span>
            </button>
          )}
          <button
            onClick={onAddTask}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Yangi vazifa
          </button>
        </div>
      </div>

      {/* Quick Add Bar */}
      <form onSubmit={handleQuickSubmit} className="mt-4 flex gap-2">
        <div className="relative flex-1 min-w-0">
          <Zap className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-500" />
          <input
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="Tezkor vazifa yozing va Enter bosing..."
            className="w-full min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white outline-none focus:border-emerald-500"
          />
        </div>
        <button
          type="submit"
          disabled={!quickTitle.trim()}
          className="shrink-0 rounded-2xl bg-slate-900 dark:bg-slate-800 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 hover:text-slate-950 disabled:opacity-40 transition cursor-pointer"
        >
          Qo‘shish
        </button>
      </form>

      {/* Filters & Search */}
      <div className="mt-4 flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Vazifalarni qidirish..."
              className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 pl-10 pr-4 py-2 text-xs sm:text-sm text-slate-900 dark:text-white outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-1">
            {[
              { id: 'all', label: 'Barchasi' },
              { id: 'active', label: 'Faol' },
              { id: 'done', label: 'Bajarilgan' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`flex-1 sm:flex-none rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setCategoryFilter('all')}
            className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300'
            }`}
          >
            Hammasi
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategoryFilter(cat.id)}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                categoryFilter === cat.id
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: cat.color }}
              />
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Task Items */}
      <div className="mt-4 space-y-2.5">
        {filteredTasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 py-10 text-center">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Hozircha mos vazifalar topilmadi
            </p>
            <button
              onClick={onAddTask}
              className="mt-2 text-xs font-semibold text-emerald-500 hover:underline cursor-pointer"
            >
              + Birinchi vazifani qo‘shing
            </button>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const cat = CATEGORIES.find((c) => c.id === task.category) || CATEGORIES[4];
            const prio = PRIORITIES[task.priority] || PRIORITIES.orta;
            const isDragging = draggedId === task.id;
            const isDragOver = dragOverId === task.id && draggedId !== task.id;

            return (
              <div
                key={task.id}
                draggable={canDrag}
                onDragStart={() => setDraggedId(task.id)}
                onDragOver={(e) => {
                  if (!canDrag) return;
                  e.preventDefault();
                  setDragOverId(task.id);
                }}
                onDrop={() => handleDrop(task.id)}
                onDragEnd={() => {
                  setDraggedId(null);
                  setDragOverId(null);
                }}
                className={`group flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border p-3.5 sm:p-4 transition-all ${
                  isDragOver
                    ? 'border-emerald-500 ring-2 ring-emerald-500/30'
                    : task.completed
                    ? 'border-slate-200/50 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-950/30 opacity-75'
                    : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 hover:border-emerald-500/40'
                } ${isDragging ? 'opacity-40 scale-[0.98]' : ''}`}
              >
                <div className="flex items-start gap-2.5 sm:gap-3 min-w-0 flex-1">
                  {canDrag && (
                    <span
                      className="mt-1 hidden sm:inline-flex shrink-0 cursor-grab active:cursor-grabbing text-slate-300 dark:text-slate-600 hover:text-slate-500 dark:hover:text-slate-400"
                      title="Sudrab tartiblash"
                    >
                      <GripVertical className="h-4 w-4" />
                    </span>
                  )}

                  <button
                    onClick={() => onToggleTask(task.id)}
                    className="mt-0.5 shrink-0 cursor-pointer"
                    title={task.completed ? 'Qayta faollashtirish' : 'Bajarildi deb belgilash'}
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <Circle className="h-5 w-5 text-slate-400 hover:text-emerald-500 transition" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          task.completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {task.title}
                      </span>
                    </div>

                    {task.description && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {task.description}
                      </p>
                    )}

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${
                          isDark ? cat.badgeClass : cat.lightBadgeClass
                        }`}
                      >
                        {cat.label}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${
                          isDark ? prio.badgeClass : prio.lightBadgeClass
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${prio.dotClass}`} />
                        {prio.label}
                      </span>
                      {task.isDaily && (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
                          <Repeat className="h-3 w-3" />
                          Har kunlik
                        </span>
                      )}
                      {task.carriedOver && !task.isDaily && (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                          Ertangi reja
                        </span>
                      )}
                      <span className="font-mono-num inline-flex items-center gap-1 rounded-lg bg-slate-200/60 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                        <Clock className="h-3 w-3" />
                        {task.duration} daq
                      </span>
                      {task.scheduledTime && (
                        <span className="font-mono-num rounded-lg bg-slate-200/60 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                          {task.scheduledTime}
                        </span>
                      )}
                      {task.dueDate && !task.isDaily && task.dueDate !== todayKey && (
                        <span className="font-mono-num inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold text-sky-600 dark:text-sky-300">
                          <CalendarDays className="h-3 w-3" />
                          {task.dueDate === tomorrowKey ? 'Ertaga' : task.dueDate}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-1.5 shrink-0">
                  {!task.completed && (
                    <button
                      onClick={() => onStartFocus(task)}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500 hover:text-slate-950 transition cursor-pointer"
                      title="Fokus taymerini boshlash"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Fokus
                    </button>
                  )}
                  <button
                    onClick={() => onEditTask(task)}
                    className="rounded-xl p-2 text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-white transition cursor-pointer"
                    title="Tahrirlash"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => onDeleteTask(task.id)}
                    className="rounded-xl p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-500 transition cursor-pointer"
                    title="O'chirish"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
