import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  ArrowRightCircle,
  Bell,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  GripVertical,
  Mic,
  Pencil,
  Play,
  Plus,
  Repeat,
  Search,
  Trash2,
  Zap,
} from 'lucide-react';
import { CATEGORIES, PRIORITIES } from '../data/defaults';
import { formatUzDate, getTaskDate, getTodayKey, getTomorrowKey, isTaskForToday, keyToDate } from '../utils/storage';
import { parseQuickInput } from '../utils/quickParse';

const TABS = [
  { id: 'today', label: 'Bugun' },
  { id: 'upcoming', label: 'Rejalar' },
  { id: 'done', label: 'Bajarilgan' },
  { id: 'all', label: 'Barchasi' },
];

function dateLabel(key, todayKey, tomorrowKey) {
  if (key === todayKey) return 'Bugun';
  if (key === tomorrowKey) return 'Ertaga';
  return formatUzDate(keyToDate(key));
}

const SWIPE_TRIGGER = 90;

/**
 * Telefonda: o'ngga surish — bajarildi, chapga surish — o'chirish.
 * Faqat gorizontal harakatda ishlaydi, sahifani aylantirishga xalaqit bermaydi.
 */
function SwipeRow({ children, onSwipeRight, onSwipeLeft, rightLabel }) {
  const [dx, setDx] = useState(0);
  const start = useRef(null);
  const active = useRef(false);

  const onTouchStart = (e) => {
    const t = e.touches[0];
    start.current = { x: t.clientX, y: t.clientY };
    active.current = false;
  };
  const onTouchMove = (e) => {
    if (!start.current) return;
    const t = e.touches[0];
    const mx = t.clientX - start.current.x;
    const my = t.clientY - start.current.y;
    if (!active.current) {
      if (Math.abs(mx) < 12 || Math.abs(mx) < Math.abs(my) * 1.5) return;
      active.current = true;
    }
    setDx(Math.max(-140, Math.min(140, mx)));
  };
  const onTouchEnd = () => {
    if (active.current) {
      if (dx > SWIPE_TRIGGER) {
        navigator.vibrate?.(15);
        onSwipeRight();
      } else if (dx < -SWIPE_TRIGGER) {
        navigator.vibrate?.(15);
        onSwipeLeft();
      }
    }
    start.current = null;
    active.current = false;
    setDx(0);
  };

  const progress = Math.min(1, Math.abs(dx) / SWIPE_TRIGGER);
  return (
    <div className="relative overflow-hidden rounded-2xl">
      {dx !== 0 && (
        <div
          className={`absolute inset-0 flex items-center px-5 text-sm font-bold text-white ${
            dx > 0 ? 'justify-start bg-emerald-500' : 'justify-end bg-rose-500'
          }`}
          style={{ opacity: 0.35 + progress * 0.65 }}
        >
          {dx > 0 ? (
            <span className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5" /> {rightLabel}</span>
          ) : (
            <span className="flex items-center gap-2">O‘chirish <Trash2 className="h-5 w-5" /></span>
          )}
        </div>
      )}
      <div
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
        className={`relative ${dx === 0 ? 'transition-transform duration-200' : ''} ${dx !== 0 ? 'bg-white dark:bg-slate-900 rounded-2xl' : ''}`}
        style={{ transform: `translateX(${dx}px)` }}
      >
        {children}
      </div>
    </div>
  );
}

function TaskRow({ task, isDark, todayKey, tomorrowKey, onToggle, onEdit, onDelete, onFocus, drag }) {
  const cat = CATEGORIES.find((c) => c.id === task.category) || CATEGORIES[4];
  const prio = PRIORITIES[task.priority] || PRIORITIES.orta;
  const date = getTaskDate(task);
  const overdue = !task.completed && date && date < todayKey;

  return (
    <div
      {...drag.props}
      className={`group flex items-start gap-2.5 sm:gap-3 rounded-2xl border p-3 sm:p-3.5 transition-all ${
        drag.isOver
          ? 'border-emerald-500 ring-2 ring-emerald-500/30'
          : task.completed
          ? 'border-slate-200/50 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-950/30 opacity-70'
          : overdue
          ? 'border-rose-500/30 bg-rose-500/5'
          : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 hover:border-emerald-500/40'
      } ${drag.isDragging ? 'opacity-40 scale-[0.98]' : ''}`}
    >
      {drag.enabled && (
        <span className="mt-1 hidden lg:inline-flex shrink-0 cursor-grab active:cursor-grabbing text-slate-300 dark:text-slate-600" title="Sudrab tartiblash">
          <GripVertical className="h-4 w-4" />
        </span>
      )}

      <button
        onClick={() => onToggle(task.id)}
        className="-m-1.5 shrink-0 p-1.5 cursor-pointer"
        title={task.completed ? 'Qayta faollashtirish' : 'Bajarildi deb belgilash'}
        aria-label={task.completed ? 'Qayta faollashtirish' : 'Bajarildi'}
      >
        {task.completed ? (
          <CheckCircle2 className="h-6 w-6 sm:h-5 sm:w-5 text-emerald-500" />
        ) : (
          <Circle className="h-6 w-6 sm:h-5 sm:w-5 text-slate-400 hover:text-emerald-500 transition" />
        )}
      </button>

      <button onClick={() => onEdit(task)} className="min-w-0 flex-1 text-left cursor-pointer">
        <span
          className={`block text-[15px] sm:text-sm font-semibold leading-snug ${
            task.completed ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-900 dark:text-white'
          }`}
        >
          {task.title}
        </span>
        {task.description && (
          <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{task.description}</span>
        )}
        <span className="mt-2 flex flex-wrap items-center gap-1.5">
          {task.scheduledTime && (
            <span className="font-mono-num inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              <Bell className="h-3 w-3" />
              {task.scheduledTime}
            </span>
          )}
          {overdue && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-600 dark:text-rose-300">
              <AlarmClock className="h-3 w-3" /> Muddati o‘tgan
            </span>
          )}
          {date && !overdue && date !== todayKey && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold text-sky-600 dark:text-sky-300">
              <CalendarDays className="h-3 w-3" />
              {dateLabel(date, todayKey, tomorrowKey)}
            </span>
          )}
          {task.isDaily && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
              <Repeat className="h-3 w-3" /> Har kuni
            </span>
          )}
          <span className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${isDark ? cat.badgeClass : cat.lightBadgeClass}`}>
            {cat.label}
          </span>
          {task.priority === 'yuqori' && (
            <span className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${isDark ? prio.badgeClass : prio.lightBadgeClass}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${prio.dotClass}`} />
              {prio.label}
            </span>
          )}
          <span className="font-mono-num inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
            <Clock className="h-3 w-3" />
            {task.duration} daq
          </span>
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
        {!task.completed && (
          <button
            onClick={() => onFocus(task)}
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/15 p-2 sm:px-2.5 sm:py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500 hover:text-slate-950 transition cursor-pointer"
            title="Fokus taymerini boshlash"
            aria-label="Fokus"
          >
            <Play className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            <span className="hidden sm:inline">Fokus</span>
          </button>
        )}
        <button
          onClick={() => onEdit(task)}
          className="hidden sm:inline-flex rounded-xl p-2 text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-white transition cursor-pointer"
          title="Tahrirlash"
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button
          onClick={() => onDelete(task.id)}
          className="rounded-xl p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-500 transition cursor-pointer"
          title="O‘chirish"
          aria-label="O‘chirish"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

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
  const [tab, setTab] = useState('today');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [quickTitle, setQuickTitle] = useState('');
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);

  const todayKey = getTodayKey();
  const tomorrowKey = getTomorrowKey();
  const parsed = quickTitle.trim() ? parseQuickInput(quickTitle) : null;

  const [listening, setListening] = useState(false);

  const handleVoiceFinal = (text) => {
    const p = parseQuickInput(text);
    if (!p.title) return;
    onQuickAddTask(p);
    setQuickTitle('');
  };

  const handleQuickSubmit = (e) => {
    e.preventDefault();
    if (!parsed) return;
    onQuickAddTask(parsed);
    setQuickTitle('');
  };

  const matches = (t) => {
    if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return t.title.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q);
  };

  const groups = useMemo(() => {
    const list = tasks.filter(matches);
    if (tab === 'today') {
      const today = list.filter((t) => isTaskForToday(t, todayKey));
      const overdue = today.filter((t) => !t.completed && !t.isDaily && getTaskDate(t) && getTaskDate(t) < todayKey);
      const active = today.filter((t) => !t.completed && !overdue.includes(t));
      const done = today.filter(
        (t) => t.completed && (t.isDaily || !t.completedAt || getTodayKey(new Date(t.completedAt)) === todayKey)
      );
      return [
        { id: 'overdue', title: 'Muddati o‘tgan', tone: 'text-rose-500', items: overdue },
        { id: 'today', title: null, items: active },
        { id: 'done', title: 'Bugun bajarildi', tone: 'text-emerald-500', items: done },
      ].filter((g) => g.items.length);
    }
    if (tab === 'upcoming') {
      const future = list.filter((t) => !t.completed && !t.isDaily && getTaskDate(t) && getTaskDate(t) > todayKey);
      const byDate = {};
      for (const t of future) (byDate[getTaskDate(t)] ||= []).push(t);
      return Object.keys(byDate)
        .sort()
        .map((key) => ({ id: key, title: dateLabel(key, todayKey, tomorrowKey), items: byDate[key] }));
    }
    if (tab === 'done') {
      return [{ id: 'done', title: null, items: list.filter((t) => t.completed) }].filter((g) => g.items.length);
    }
    return [{ id: 'all', title: null, items: list }].filter((g) => g.items.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, tab, search, categoryFilter, todayKey, tomorrowKey]);

  const todayAll = tasks.filter((t) => isTaskForToday(t, todayKey));
  const todayDone = todayAll.filter((t) => t.completed).length;
  const remainingMinutes = todayAll.filter((t) => !t.completed).reduce((s, t) => s + (Number(t.duration) || 0), 0);
  const carryCount = todayAll.filter((t) => !t.completed && !t.isDaily).length;
  const upcomingCount = tasks.filter((t) => !t.completed && !t.isDaily && getTaskDate(t) > todayKey).length;

  const canDrag = !search.trim() && categoryFilter === 'all';
  const dragFor = (task) => ({
    enabled: canDrag,
    isDragging: draggedId === task.id,
    isOver: dragOverId === task.id && draggedId !== task.id,
    props: canDrag
      ? {
          draggable: true,
          onDragStart: () => setDraggedId(task.id),
          onDragOver: (e) => {
            e.preventDefault();
            setDragOverId(task.id);
          },
          onDrop: () => {
            if (draggedId && draggedId !== task.id) onReorderTasks(draggedId, task.id);
            setDraggedId(null);
            setDragOverId(null);
          },
          onDragEnd: () => {
            setDraggedId(null);
            setDragOverId(null);
          },
        }
      : {},
  });

  const isEmpty = groups.length === 0;

  return (
    <section className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-3.5 sm:p-6 shadow-xl shadow-slate-200/30 dark:shadow-black/25 backdrop-blur-md">
      {/* Sarlavha */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Vazifalar</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Bugun: {todayDone}/{todayAll.length} bajarildi
            {remainingMinutes > 0 && ` · ~${remainingMinutes} daq qoldi`}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {carryCount > 0 && tab === 'today' && (
            <button
              onClick={onCarryOverTasks}
              title="Bajarilmagan bugungi vazifalarni ertaga ko‘chirish"
              aria-label="Ertaga ko‘chirish"
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-2.5 2xl:px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-amber-500/50 hover:text-amber-500 transition cursor-pointer"
            >
              <ArrowRightCircle className="h-4 w-4 shrink-0 text-amber-500" />
              <span className="hidden sm:inline lg:hidden 2xl:inline">Ertaga ko‘chirish</span>
            </button>
          )}
          <button
            onClick={onAddTask}
            className="hidden lg:inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-2xl bg-emerald-500 px-4 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 transition cursor-pointer"
            title="Yangi vazifa (N)"
          >
            <Plus className="h-4 w-4 shrink-0" /> Yangi vazifa
            <kbd className="hidden xl:inline rounded-md bg-slate-950/15 px-1.5 text-[10px] font-mono">N</kbd>
          </button>
        </div>
      </div>

      {/* Tezkor qo'shish */}
      <form onSubmit={handleQuickSubmit} className="mt-4">
        <div className="flex gap-2">
          <div className="relative flex-1 min-w-0">
            <Zap className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-500" />
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder={listening ? 'Gapiring… masalan: “ertaga soat 3 da dars”' : 'Tezkor: “Dars 14:30 ertaga”'}
              enterKeyHint="done"
              className="w-full min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 pl-10 pr-11 py-3 sm:py-2.5 text-base sm:text-sm text-slate-900 dark:text-white outline-none focus:border-emerald-500"
            />
            <VoiceButton
              listening={listening}
              setListening={setListening}
              onInterim={setQuickTitle}
              onFinal={handleVoiceFinal}
            />
          </div>
          <button
            type="submit"
            disabled={!parsed}
            className="shrink-0 rounded-2xl bg-slate-900 dark:bg-slate-800 px-4 text-sm font-bold text-white hover:bg-emerald-500 hover:text-slate-950 disabled:opacity-40 transition cursor-pointer"
            aria-label="Qo‘shish"
          >
            <Plus className="h-5 w-5 sm:hidden" />
            <span className="hidden sm:inline">Qo‘shish</span>
          </button>
        </div>
        {parsed && (parsed.scheduledTime || parsed.dueDate || parsed.isDaily) && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
            <span>Aniqlandi:</span>
            {parsed.scheduledTime && (
              <span className="font-mono-num rounded-md bg-emerald-500/15 px-1.5 py-0.5 font-bold text-emerald-600 dark:text-emerald-300">
                ⏰ {parsed.scheduledTime}
              </span>
            )}
            {parsed.dueDate && (
              <span className="rounded-md bg-sky-500/15 px-1.5 py-0.5 font-bold text-sky-600 dark:text-sky-300">
                {dateLabel(parsed.dueDate, todayKey, tomorrowKey)}
              </span>
            )}
            {parsed.isDaily && (
              <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 font-bold text-emerald-600 dark:text-emerald-300">
                Har kuni
              </span>
            )}
          </div>
        )}
      </form>

      {/* Bo'limlar */}
      <div className="mt-4 flex rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 rounded-xl px-2 py-2 sm:py-1.5 text-xs font-semibold transition cursor-pointer ${
              tab === t.id
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            {t.label}
            {t.id === 'upcoming' && upcomingCount > 0 && (
              <span className="ml-1 font-mono-num text-[10px] text-sky-500">{upcomingCount}</span>
            )}
          </button>
        ))}
      </div>

      {/* Qidiruv va toifalar */}
      <div className="mt-3 flex flex-col lg:flex-row gap-2.5">
        <div className="relative lg:w-64">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            data-task-search
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Qidirish..."
            className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-emerald-500"
          />
        </div>
        <div className="flex flex-1 items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          {[{ id: 'all', label: 'Hammasi' }, ...CATEGORIES].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategoryFilter(cat.id)}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                categoryFilter === cat.id
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300'
              }`}
            >
              {cat.color && <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.color }} />}
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Ro'yxat */}
      <div className="mt-4 space-y-4">
        {isEmpty ? (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 py-10 text-center">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              {tab === 'today'
                ? 'Bugun uchun vazifa yo‘q — ajoyib kun!'
                : tab === 'upcoming'
                ? 'Kelgusi kunlar uchun reja yo‘q'
                : 'Hech narsa topilmadi'}
            </p>
            <button onClick={onAddTask} className="mt-2 text-xs font-semibold text-emerald-500 hover:underline cursor-pointer">
              + Vazifa qo‘shish
            </button>
          </div>
        ) : (
          groups.map((g) => (
            <div key={g.id}>
              {g.title && (
                <h3 className={`mb-2 px-1 text-xs font-bold uppercase tracking-wider ${g.tone || 'text-slate-400'}`}>
                  {g.title} <span className="font-mono-num opacity-70">· {g.items.length}</span>
                </h3>
              )}
              <div className="space-y-2">
                {g.items.map((task) => (
                  <SwipeRow
                    key={task.id}
                    onSwipeRight={() => onToggleTask(task.id)}
                    onSwipeLeft={() => onDeleteTask(task.id)}
                    rightLabel={task.completed ? 'Qaytarish' : 'Bajarildi'}
                  >
                  <TaskRow
                    task={task}
                    isDark={isDark}
                    todayKey={todayKey}
                    tomorrowKey={tomorrowKey}
                    onToggle={onToggleTask}
                    onEdit={onEditTask}
                    onDelete={onDeleteTask}
                    onFocus={onStartFocus}
                    drag={dragFor(task)}
                  />
                  </SwipeRow>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

const SpeechRecognitionImpl =
  typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

/** Mikrofon: gapirilgan gap vazifaga aylanadi (vaqt va sana ham aniqlanadi) */
function VoiceButton({ listening, setListening, onInterim, onFinal }) {
  const recRef = useRef(null);

  useEffect(() => () => recRef.current?.abort?.(), []);

  if (!SpeechRecognitionImpl) return null;

  const start = (lang = 'uz-UZ') => {
    const rec = new SpeechRecognitionImpl();
    rec.lang = lang;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    let finalText = '';
    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interim += r[0].transcript;
      }
      onInterim((finalText + interim).trim());
    };
    rec.onerror = (e) => {
      // O'zbek tili qo'llanmasa — rus tilida urinib ko'ramiz
      if (e.error === 'language-not-supported' && lang === 'uz-UZ') {
        finalText = '';
        setTimeout(() => start('ru-RU'), 50);
      }
    };
    rec.onend = () => {
      if (recRef.current !== rec) return;
      setListening(false);
      recRef.current = null;
      if (finalText.trim()) onFinal(finalText.trim());
    };
    recRef.current = rec;
    setListening(true);
    try {
      navigator.vibrate?.(15);
    } catch {
      // ignore
    }
    rec.start();
  };

  const toggle = () => {
    if (recRef.current) {
      recRef.current.stop();
      return;
    }
    start();
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className={`absolute right-1.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-xl transition cursor-pointer ${
        listening ? 'bg-rose-500 text-white voice-pulse' : 'text-slate-400 hover:bg-emerald-500/15 hover:text-emerald-500'
      }`}
      aria-label={listening ? 'To‘xtatish' : 'Ovoz bilan qo‘shish'}
      title="Ovoz bilan qo‘shish"
    >
      <Mic className="h-4 w-4" />
    </button>
  );
}
