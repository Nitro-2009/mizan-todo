import { addDays, getTaskDate, getTodayKey, keyToDate, toMinutes } from './storage';

/** Eslatmalar shu muddat oldinga rejalanadi (ilova bir necha kun ochilmasa ham keladi) */
export const HORIZON_DAYS = 7;

function atTime(dateKey, minutes) {
  const d = keyToDate(dateKey);
  d.setMinutes(minutes);
  return d.getTime();
}

function hhmm(minutes) {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/**
 * Ilova holatidan kelgusi eslatmalar ro'yxatini tuzadi.
 * Har bir eslatma: { id, at (ms), kind, refId, title, body, url, tag }
 * `id` ichida vaqt ham bor — vaqt o'zgarsa, eslatma yangi hisoblanadi.
 */
export function buildReminders(state, { now = new Date(), horizonDays = HORIZON_DAYS } = {}) {
  const list = [];
  const nowMs = now.getTime();
  const todayKey = getTodayKey(now);
  const dayKeys = Array.from({ length: horizonDays }, (_, i) => getTodayKey(addDays(now, i)));
  const push = (r) => {
    if (r.at > nowMs - 60 * 1000) list.push(r);
  };

  // 1) Vazifalar
  for (const task of state.tasks || []) {
    const mins = toMinutes(task.scheduledTime);
    if (mins === null) continue;

    let dates;
    if (task.isDaily) {
      dates = dayKeys.filter((k) => !(k === todayKey && task.completed));
    } else {
      if (task.completed) continue;
      const date = getTaskDate(task);
      // Muddati o'tgan yoki sanasiz vazifa — bugun eslatiladi
      dates = [!date || date < todayKey ? todayKey : date];
    }

    for (const dateKey of dates) {
      if (!dayKeys.includes(dateKey)) continue;
      const before = Number(task.remindBefore) || 0;
      const at = atTime(dateKey, mins - before);
      push({
        id: `task:${task.id}:${dateKey}:${task.scheduledTime}:${before}`,
        at,
        kind: 'task',
        refId: task.id,
        title: before ? `⏰ ${before} daqiqadan so‘ng: ${task.title}` : `⏰ Vazifa vaqti: ${task.title}`,
        body: `${task.scheduledTime} · ${task.duration} daqiqa${task.description ? ` — ${task.description}` : ''}`,
        url: './?open=tasks',
        tag: `mizan-task-${task.id}`,
      });
    }
  }

  // 2) Namozlar (modul yoqilgan bo'lsa)
  if (state.modules?.prayers) {
    const pre = Number(state.preReminderMinutes) || 0;
    for (const dateKey of dayKeys) {
      const times = state.prayerCalendar?.days?.[dateKey];
      for (const p of state.prayers || []) {
        if (dateKey === todayKey && p.completed) continue;
        const time = (dateKey === todayKey ? p.time : times?.[p.id]) || times?.[p.id] || p.time;
        const mins = toMinutes(time);
        if (mins === null) continue;
        push({
          id: `prayer:${p.id}:${dateKey}:${time}`,
          at: atTime(dateKey, mins),
          kind: 'prayer',
          refId: p.id,
          title: `🕌 Namoz vaqti: ${p.name} (${time})`,
          body: p.rakat || p.note || 'Namoz vaqti kirdi',
          url: './?open=prayers',
          tag: `mizan-prayer-${p.id}`,
        });
        if (pre > 0) {
          push({
            id: `prayer-pre:${p.id}:${dateKey}:${time}:${pre}`,
            at: atTime(dateKey, mins - pre),
            kind: 'prayer-pre',
            refId: p.id,
            title: `🕌 ${p.name} namoziga ${pre} daqiqa qoldi`,
            body: `Namoz vaqti: ${time}. Tayyorgarlik ko‘ring.`,
            url: './?open=prayers',
            tag: `mizan-prayer-${p.id}`,
          });
        }
      }
    }
  }

  // 3) Suv ichish
  const water = state.water || {};
  if (state.modules?.water && water.remind) {
    const start = toMinutes(water.start) ?? 8 * 60;
    const end = toMinutes(water.end) ?? 22 * 60;
    const step = Math.max(30, (Number(water.intervalHours) || 2) * 60);
    for (const dateKey of dayKeys) {
      const drank = water.log?.[dateKey] || 0;
      if (drank >= (water.goal || 8)) continue;
      for (let m = start + step; m <= end; m += step) {
        push({
          id: `water:${dateKey}:${hhmm(m)}`,
          at: atTime(dateKey, m),
          kind: 'water',
          refId: 'water',
          title: '💧 Suv ichish vaqti',
          body:
            dateKey === todayKey
              ? `Bugun ${drank}/${water.goal || 8} stakan. Bir stakan suv iching!`
              : 'Bir stakan suv ichishni unutmang.',
          url: './?open=water',
          tag: 'mizan-water',
        });
      }
    }
  }

  // 4) Ertalabki kun rejasi (digest)
  const digest = state.digest || {};
  const digestMins = toMinutes(digest.time);
  if (digest.enabled && digestMins !== null) {
    for (const dateKey of dayKeys) {
      const forDay = (state.tasks || []).filter((t) => {
        if (t.isDaily) return !(dateKey === todayKey && t.completed);
        if (t.completed) return false;
        const d = getTaskDate(t);
        return dateKey === todayKey ? !d || d <= todayKey : d === dateKey;
      });
      if (forDay.length === 0) continue;
      const top = forDay
        .slice(0, 3)
        .map((t) => `• ${t.scheduledTime ? `${t.scheduledTime} ` : ''}${t.title}`)
        .join('\n');
      push({
        id: `digest:${dateKey}:${digest.time}:${forDay.length}`,
        at: atTime(dateKey, digestMins),
        kind: 'digest',
        refId: 'digest',
        title: `☀️ Bugungi reja: ${forDay.length} ta vazifa`,
        body: top + (forDay.length > 3 ? `\n…va yana ${forDay.length - 3} ta` : ''),
        url: './?open=tasks',
        tag: 'mizan-digest',
      });
    }
  }

  // 5) "Keyinroq eslat" (snooze) qilingan eslatmalar
  for (const z of state.snoozes || []) {
    push({ ...z, at: Number(z.at) });
  }

  return list.sort((a, b) => a.at - b.at);
}
