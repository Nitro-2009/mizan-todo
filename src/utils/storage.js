import { DEFAULT_PRAYERS, INITIAL_TASKS } from '../data/defaults';

const STORAGE_KEY = 'mizan_app_state_v1';

export function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTomorrowKey(date = new Date()) {
  const next = new Date(date);
  next.setDate(next.getDate() + 1);
  return getTodayKey(next);
}

export function loadState() {
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        userName: '',
        theme: 'dark',
        city: 'Tashkent',
        lastPrayerSyncDate: '',
        prayerMethodVersion: 2,
        preReminderMinutes: 10,
        tasks: INITIAL_TASKS,
        prayers: DEFAULT_PRAYERS,
        lastPrayerDate: today,
        history: {},
        focusMinutesTotal: 0,
      };
    }
    const parsed = JSON.parse(raw);
    let prayers =
      Array.isArray(parsed.prayers) && parsed.prayers.length === 5
        ? parsed.prayers
        : DEFAULT_PRAYERS;
    let tasks = Array.isArray(parsed.tasks) ? parsed.tasks : INITIAL_TASKS;
    const history =
      parsed.history && typeof parsed.history === 'object' ? { ...parsed.history } : {};

    // Yangi kun boshlanganda kechagi natijalarni arxivlab, namozlar va kunlik odatlarni yangilash
    if (parsed.lastPrayerDate && parsed.lastPrayerDate !== today) {
      const prevPrayersDone = prayers.filter((p) => p.completed).length;
      const prevTasksDone = tasks.filter((t) => t.completed).length;
      const prevEntry = history[parsed.lastPrayerDate] || {
        tasksDone: 0,
        focusMinutes: 0,
        prayersDone: 0,
      };
      history[parsed.lastPrayerDate] = {
        ...prevEntry,
        prayersDone: Math.max(prevEntry.prayersDone || 0, prevPrayersDone),
        tasksDone: Math.max(prevEntry.tasksDone || 0, prevTasksDone),
      };
      prayers = prayers.map((p) => ({ ...p, completed: false }));
      // Har kunlik odatlar (isDaily) yangi kunda qayta faollashadi;
      // Ertaga ko'chirilgan rejalar uchun esa ertangi kun kelganda "Ertangi reja" yorlig'i olib tashlanadi
      tasks = tasks.map((t) => {
        const shouldClearCarry =
          t.carriedOver && (!t.carriedOverFor || today >= t.carriedOverFor);
        return {
          ...t,
          completed: t.isDaily ? false : t.completed,
          completedAt: t.isDaily ? null : t.completedAt,
          carriedOver: shouldClearCarry ? false : t.carriedOver,
          carriedOverFor: shouldClearCarry ? null : t.carriedOverFor,
        };
      });
    } else {
      // Agar foydalanuvchi ilovani o'sha kun emas, bir necha kundan keyin ochsa ham tozalanadi
      tasks = tasks.map((t) => {
        if (t.carriedOver && t.carriedOverFor && today >= t.carriedOverFor) {
          return { ...t, carriedOver: false, carriedOverFor: null };
        }
        return t;
      });
    }

    return {
      userName: parsed.userName || '',
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      city: parsed.city || 'Tashkent',
      lastPrayerSyncDate: parsed.prayerMethodVersion === 2 ? parsed.lastPrayerSyncDate || '' : '',
      prayerMethodVersion: 2,
      preReminderMinutes: Number.isFinite(Number(parsed.preReminderMinutes))
        ? Number(parsed.preReminderMinutes)
        : 10,
      tasks,
      prayers,
      lastPrayerDate: today,
      history,
      focusMinutesTotal: Number(parsed.focusMinutesTotal) || 0,
    };
  } catch {
    return {
      userName: '',
      theme: 'dark',
      city: 'Tashkent',
      lastPrayerSyncDate: '',
      preReminderMinutes: 10,
      tasks: INITIAL_TASKS,
      prayers: DEFAULT_PRAYERS,
      lastPrayerDate: today,
      history,
      focusMinutesTotal: 0,
    };
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function getNextPrayer(prayers, now = new Date()) {
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const parsed = prayers
    .map((p) => {
      const [h, m] = (p.time || '00:00').split(':').map(Number);
      const mins = (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
      return { ...p, totalMinutes: mins };
    })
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
    tasks.some((t) => t.completed) || prayers.some((p) => p.completed);

  let streak = hasActivityToday ? 1 : 0;
  const d = new Date();
  d.setDate(d.getDate() - 1);

  while (true) {
    const key = getTodayKey(d);
    if (key === todayKey) break;
    const entry = history[key];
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
  const todayTasksDone = tasks.filter((t) => t.completed).length;
  const todayPrayersDone = prayers.filter((p) => p.completed).length;
  const days = [];
  const weekDays = ['Yak', 'Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan'];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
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
