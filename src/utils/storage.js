import { DEFAULT_MODULES, DEFAULT_PRAYERS, INITIAL_TASKS } from '../data/defaults';

const STORAGE_KEY = 'mizan_app_state_v1';
export const STATE_VERSION = 3;

export function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function getTomorrowKey(date = new Date()) {
  return getTodayKey(addDays(date, 1));
}

/** "2026-12-12" -> Date (mahalliy vaqt, 00:00) */
export function keyToDate(key) {
  const [y, m, d] = String(key).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export const UZ_MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
export const UZ_WEEKDAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];

/** Brauzerlar "uz-UZ" lokalini to'liq qo'llamaydi — shuning uchun o'zimiz formatlaymiz */
export function formatUzDate(date = new Date()) {
  return `${UZ_WEEKDAYS[date.getDay()]}, ${date.getDate()}-${UZ_MONTHS[date.getMonth()]}`;
}

export function formatHHMM(date = new Date(), withSeconds = false) {
  const pad = (n) => String(n).padStart(2, '0');
  const base = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return withSeconds ? `${base}:${pad(date.getSeconds())}` : base;
}

export function toMinutes(hhmm) {
  const [h, m] = String(hhmm || '').split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
}

/** Vazifa qaysi kunga tegishli ekanini aniqlash (ertaga ko'chirilganlarni hisobga olib) */
export function getTaskDate(task) {
  if (task.isDaily) return null;
  if (task.carriedOver && task.carriedOverFor) return task.carriedOverFor;
  return task.dueDate || null;
}

/** Vazifa bugungi ro'yxatga kiradimi (kunlik, bugungi, muddati o'tgan yoki sanasiz) */
export function isTaskForToday(task, todayKey = getTodayKey()) {
  if (task.isDaily) return true;
  const date = getTaskDate(task);
  return !date || date <= todayKey;
}

function createDefaultState(today) {
  return {
    version: STATE_VERSION,
    userName: '',
    theme: 'dark',
    city: 'Tashkent',
    lastPrayerSyncDate: '',
    prayerMethodVersion: 2,
    preReminderMinutes: 10,
    tasks: INITIAL_TASKS.map((t) => ({ ...t })),
    prayers: DEFAULT_PRAYERS.map((p) => ({ ...p })),
    prayerCalendar: { city: '', days: {} },
    lastPrayerDate: today,
    history: {},
    focusMinutesTotal: 0,
    modules: { ...DEFAULT_MODULES },
    digest: { enabled: true, time: '08:00' },
    expenses: [],
    cards: [],
    expenseBudget: 0,
    bills: [],
    ramadanMode: 'auto',
    snoozes: [],
    onboarded: false,
  };
}

function normalizeTask(t) {
  return {
    id: String(t.id || `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`),
    title: String(t.title || 'Nomsiz vazifa'),
    description: t.description || '',
    category: t.category || 'ish',
    priority: t.priority || 'orta',
    duration: Math.max(5, Number(t.duration) || 25),
    scheduledTime: t.scheduledTime || '',
    remindBefore: Number(t.remindBefore) || 0,
    dueDate: t.dueDate || null,
    isDaily: Boolean(t.isDaily),
    carriedOver: Boolean(t.carriedOver),
    carriedOverFor: t.carriedOverFor || null,
    completed: Boolean(t.completed),
    createdAt: t.createdAt || new Date().toISOString(),
    completedAt: t.completedAt || null,
  };
}

/**
 * Yangi kun boshlanganda: kechagi natijalarni tarixga yozish,
 * namozlar va kunlik odatlarni qayta faollashtirish, bugungi namoz vaqtlarini qo'yish.
 */
export function applyDayRollover(state, today = getTodayKey()) {
  let { prayers, tasks } = state;
  const history = { ...state.history };

  if (state.lastPrayerDate && state.lastPrayerDate !== today) {
    const prev = state.lastPrayerDate;
    const prevEntry = history[prev] || { tasksDone: 0, focusMinutes: 0, prayersDone: 0 };
    history[prev] = {
      ...prevEntry,
      prayersDone: Math.max(prevEntry.prayersDone || 0, prayers.filter((p) => p.completed).length),
      // Faqat o'sha kuni bajarilganlar (avvalgi kunlarda bajarilganlar qayta sanalmaydi)
      tasksDone: Math.max(
        prevEntry.tasksDone || 0,
        tasks.filter((t) => t.completed && t.completedAt && getTodayKey(new Date(t.completedAt)) === prev).length
      ),
    };
    prayers = prayers.map((p) => ({ ...p, completed: false }));
    tasks = tasks.map((t) =>
      t.isDaily ? { ...t, completed: false, completedAt: null } : t
    );
  }

  // Ertaga ko'chirilgan reja kuni kelganda — u oddiy bugungi vazifaga aylanadi
  tasks = tasks.map((t) => {
    if (t.carriedOver && (!t.carriedOverFor || today >= t.carriedOverFor)) {
      return { ...t, carriedOver: false, dueDate: t.carriedOverFor || t.dueDate, carriedOverFor: null };
    }
    return t;
  });

  // Oldindan yuklangan oylik taqvimdan bugungi namoz vaqtlari
  const todayTimes = state.prayerCalendar?.days?.[today];
  if (todayTimes) {
    prayers = prayers.map((p) => ({ ...p, time: todayTimes[p.id] || p.time }));
  }

  return { ...state, prayers, tasks, history, lastPrayerDate: today };
}

/** Har qanday manbadan (localStorage, bulut, import) kelgan holatni xavfsiz shaklga keltirish */
export function normalizeState(raw, today = getTodayKey()) {
  const base = createDefaultState(today);
  if (!raw || typeof raw !== 'object') return base;

  const prayers =
    Array.isArray(raw.prayers) && raw.prayers.length === 5 ? raw.prayers : base.prayers;
  const tasks = Array.isArray(raw.tasks) ? raw.tasks.map(normalizeTask) : base.tasks;

  const state = {
    ...base,
    userName: typeof raw.userName === 'string' ? raw.userName : '',
    theme: ['light', 'dark', 'system', 'auto'].includes(raw.theme) ? raw.theme : 'dark',
    city: raw.city || 'Tashkent',
    lastPrayerSyncDate: raw.prayerMethodVersion === 2 ? raw.lastPrayerSyncDate || '' : '',
    preReminderMinutes: Number.isFinite(Number(raw.preReminderMinutes))
      ? Number(raw.preReminderMinutes)
      : 10,
    tasks,
    prayers,
    prayerCalendar:
      raw.prayerCalendar && typeof raw.prayerCalendar.days === 'object'
        ? raw.prayerCalendar
        : base.prayerCalendar,
    lastPrayerDate: raw.lastPrayerDate || today,
    history: raw.history && typeof raw.history === 'object' ? { ...raw.history } : {},
    focusMinutesTotal: Number(raw.focusMinutesTotal) || 0,
    modules: Object.fromEntries(
      Object.keys(DEFAULT_MODULES).map((k) => [k, Boolean({ ...DEFAULT_MODULES, ...(raw.modules || {}) }[k])])
    ),
    digest: { ...base.digest, ...(raw.digest || {}) },
    expenses: Array.isArray(raw.expenses) ? raw.expenses : [],
    // Kartalar: to'liq raqam faqat shu qurilmada saqlanadi (bulutga yuborilmaydi), CVV hech qachon
    cards: Array.isArray(raw.cards)
      ? raw.cards
          .filter((c) => c && c.id)
          .map((c) => {
            const number = String(c.number || '').replace(/\D/g, '').slice(0, 19);
            return {
              ...c,
              number,
              last4: number ? number.slice(-4) : String(c.last4 || '').replace(/\D/g, '').slice(-4),
            };
          })
      : [],
    expenseBudget: Math.max(0, Number(raw.expenseBudget) || 0),
    // Oylik takrorlanuvchi to'lovlar (internet, ijara...)
    bills: Array.isArray(raw.bills)
      ? raw.bills
          .filter((b) => b && b.id && b.title)
          .map((b) => ({
            id: String(b.id),
            title: String(b.title).slice(0, 60),
            amount: Math.max(0, Number(b.amount) || 0),
            day: Math.min(31, Math.max(1, Number(b.day) || 1)),
            category: b.category || 'kommunal',
            cardId: b.cardId || null,
            lastPaid: b.lastPaid || '',
          }))
      : [],
    ramadanMode: ['auto', 'on', 'off'].includes(raw.ramadanMode) ? raw.ramadanMode : 'auto',
    // "Keyinroq eslat" — bir martalik eslatmalar (1 kundan eskisi tashlanadi)
    snoozes: Array.isArray(raw.snoozes)
      ? raw.snoozes.filter((z) => z && Number(z.at) > Date.now() - 24 * 60 * 60 * 1000)
      : [],
    onboarded: Boolean(raw.onboarded),
  };

  return applyDayRollover(state, today);
}

export function loadState() {
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return normalizeState(raw ? JSON.parse(raw) : null, today);
  } catch {
    return normalizeState(null, today);
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Xotira to'lgan bo'lsa — e'tiborsiz qoldiramiz
  }
}

export function getNextPrayer(prayers, now = new Date()) {
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const parsed = prayers
    .map((p) => ({ ...p, totalMinutes: toMinutes(p.time) ?? 0 }))
    .sort((a, b) => a.totalMinutes - b.totalMinutes);

  const upcoming = parsed.find((p) => p.totalMinutes > currentMinutes);
  if (upcoming) {
    return {
      prayer: upcoming,
      diffMinutes: upcoming.totalMinutes - currentMinutes,
      isTomorrow: false,
    };
  }
  const firstTomorrow = parsed[0];
  if (!firstTomorrow) return null;
  return {
    prayer: firstTomorrow,
    diffMinutes: 24 * 60 - currentMinutes + firstTomorrow.totalMinutes,
    isTomorrow: true,
  };
}

export function formatCountdown(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m} daq`;
  if (m === 0) return `${h} soat`;
  return `${h} s ${m} daq`;
}

export function calculateStreak(history, tasks, prayers) {
  const todayKey = getTodayKey();
  const hasActivityToday =
    tasks.some(
      (t) => t.completed && t.completedAt && getTodayKey(new Date(t.completedAt)) === todayKey
    ) || prayers.some((p) => p.completed);

  let streak = hasActivityToday ? 1 : 0;
  const d = addDays(new Date(), -1);

  for (let i = 0; i < 3650; i++) {
    const entry = history[getTodayKey(d)];
    if (entry && ((entry.tasksDone || 0) > 0 || (entry.prayersDone || 0) > 0)) {
      streak += 1;
      d.setDate(d.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function getLast7DaysStats(history, tasks, prayers) {
  const todayKey = getTodayKey();
  const todayTasksDone = tasks.filter(
    (t) => t.completed && t.completedAt && getTodayKey(new Date(t.completedAt)) === todayKey
  ).length;
  const todayPrayersDone = prayers.filter((p) => p.completed).length;
  const days = [];
  const weekDays = ['Yak', 'Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan'];

  for (let i = 6; i >= 0; i--) {
    const d = addDays(new Date(), -i);
    const key = getTodayKey(d);
    const hist = history[key] || { tasksDone: 0, focusMinutes: 0, prayersDone: 0 };
    const isToday = key === todayKey;

    days.push({
      key,
      label: isToday ? 'Bugun' : weekDays[d.getDay()],
      tasksDone: isToday ? Math.max(hist.tasksDone || 0, todayTasksDone) : hist.tasksDone || 0,
      prayersDone: isToday ? todayPrayersDone : hist.prayersDone || 0,
      focusMinutes: hist.focusMinutes || 0,
      isToday,
    });
  }
  return days;
}
