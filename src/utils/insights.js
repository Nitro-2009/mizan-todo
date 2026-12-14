import { addDays, getTodayKey, toMinutes } from './storage';

/* ----------------------------- Namoz seriyasi ----------------------------- */

/**
 * Ketma-ket necha kun 5 mahal to'liq o'qilgan.
 * Bugun hali tugamagan bo'lsa, seriya uzilmaydi (kechagidan boshlab sanaladi).
 */
export function prayerStreak(history = {}, prayers = [], now = new Date()) {
  const todayFull = prayers.length === 5 && prayers.every((p) => p.completed);
  let streak = todayFull ? 1 : 0;
  const d = addDays(now, -1);
  for (let i = 0; i < 3650; i++) {
    const e = history[getTodayKey(d)];
    if (!e || (e.prayersDone || 0) < 5) break;
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

/* ----------------------------- Haftalik hisobot ----------------------------- */

function dayStats(state, key, todayKey) {
  const h = state.history?.[key] || {};
  if (key !== todayKey) {
    return { tasks: h.tasksDone || 0, prayers: h.prayersDone || 0, focus: h.focusMinutes || 0 };
  }
  const tasksToday = (state.tasks || []).filter(
    (t) => t.completed && t.completedAt && getTodayKey(new Date(t.completedAt)) === todayKey
  ).length;
  return {
    tasks: Math.max(h.tasksDone || 0, tasksToday),
    prayers: (state.prayers || []).filter((p) => p.completed).length,
    focus: h.focusMinutes || 0,
  };
}

/** `endKey` bilan tugaydigan 7 kunlik jamlanma (va undan oldingi hafta bilan solishtirish) */
export function weekSummary(state, endDate = new Date()) {
  const todayKey = getTodayKey();
  const sum = (offset) => {
    const out = { tasks: 0, prayers: 0, focus: 0, spent: 0, days: 0 };
    const keys = [];
    for (let i = 6; i >= 0; i--) keys.push(getTodayKey(addDays(endDate, -i - offset)));
    for (const k of keys) {
      if (k > todayKey) continue;
      const s = dayStats(state, k, todayKey);
      out.tasks += s.tasks;
      out.prayers += s.prayers;
      out.focus += s.focus;
      out.days++;
    }
    const set = new Set(keys);
    out.spent = (state.expenses || []).filter((e) => set.has(e.date)).reduce((a, e) => a + (Number(e.amount) || 0), 0);
    out.from = keys[0];
    out.to = keys[6];
    return out;
  };
  return { cur: sum(0), prev: sum(7) };
}

export function fmtMinutes(m) {
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (!h) return `${r} daq`;
  return r ? `${h} s ${r} daq` : `${h} soat`;
}

export function fmtSom(n) {
  return `${Math.round(n).toLocaleString('ru-RU').replace(/,/g, ' ')} so‘m`;
}

/* ----------------------------- Ramazon ----------------------------- */

function hijriParts(date) {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric' }).formatToParts(date);
    return {
      month: Number(parts.find((p) => p.type === 'month')?.value),
      day: Number(parts.find((p) => p.type === 'day')?.value),
    };
  } catch {
    return { month: 0, day: 0 };
  }
}

/** mode: 'auto' (hijriy taqvim bo'yicha) | 'on' | 'off' */
export function ramadanInfo(mode = 'auto', date = new Date()) {
  if (mode === 'off') return null;
  const h = hijriParts(date);
  if (h.month === 9) return { day: h.day };
  if (mode === 'on') return { day: 0 };
  return null;
}

/* ----------------------------- Qibla ----------------------------- */

const KAABA = { lat: 21.4225, lon: 39.8262 };
export const TASHKENT = { lat: 41.2995, lon: 69.2401 };

/** Shimoldan soat yo'nalishi bo'yicha qibla burchagi (gradus) */
export function qiblaBearing({ lat, lon }) {
  const toRad = (d) => (d * Math.PI) / 180;
  const φ1 = toRad(lat);
  const φ2 = toRad(KAABA.lat);
  const Δλ = toRad(KAABA.lon - lon);
  const y = Math.sin(Δλ);
  const x = Math.cos(φ1) * Math.tan(φ2) - Math.sin(φ1) * Math.cos(Δλ);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/* ----------------------------- Oylik to'lovlar ----------------------------- */

function daysInMonth(y, m0) {
  return new Date(y, m0 + 1, 0).getDate();
}

/** Shu oy uchun to'lov kuni (oyda kam kun bo'lsa — oxirgi kun) */
export function billDateKey(bill, date = new Date()) {
  const day = Math.min(Math.max(1, Number(bill.day) || 1), daysInMonth(date.getFullYear(), date.getMonth()));
  return getTodayKey(new Date(date.getFullYear(), date.getMonth(), day));
}

/** Vaqti kelgan, lekin shu oy hali yozilmagan to'lovlar */
export function dueBills(bills = [], now = new Date()) {
  const todayKey = getTodayKey(now);
  const monthKey = todayKey.slice(0, 7);
  return bills.filter((b) => b.lastPaid !== monthKey && billDateKey(b, now) <= todayKey);
}

/** Quyosh chiqishi (taqvimda bo'lmasa — bomdoddan taxminan) */
export function sunriseMinutes(state) {
  const cal = state.prayerCalendar?.days?.[getTodayKey()];
  const fromCal = toMinutes(cal?.quyosh);
  if (fromCal !== null) return fromCal;
  const fajr = toMinutes(state.prayers?.find((p) => p.id === 'bomdod')?.time);
  return fajr !== null ? fajr + 88 : 7 * 60;
}
