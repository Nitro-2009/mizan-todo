import { addDays, getTaskDate, getTodayKey, isTaskForToday, keyToDate, toMinutes } from './storage';
import { billDateKey, fmtMinutes, fmtSom, ramadanInfo, weekSummary } from './insights';

/** Eslatmalar shu muddat oldinga rejalanadi (ilova bir necha kun ochilmasa ham keladi) */
export const HORIZON_DAYS = 7;

function atTime(dateKey, minutes) {
  const d = keyToDate(dateKey);
  d.setMinutes(minutes);
  return d.getTime();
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

  // 3) Ertalabki kun rejasi (digest)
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

  // 4) Kun yakuni: bugun bajarilmagan vazifalar qolgan bo'lsa — 21:00 da "ertaga o'tkazaymi?"
  {
    const todays = (state.tasks || []).filter((t) => !t.carriedOver && isTaskForToday(t, todayKey));
    const left = todays.filter((t) => !t.completed && !t.isDaily);
    if (left.length) {
      const done = todays.filter((t) => t.completed).length;
      push({
        id: `wrap:${todayKey}:${done}/${todays.length}`,
        at: atTime(todayKey, 21 * 60),
        kind: 'wrap',
        refId: 'wrap',
        title: `🌙 Kun yakuni: ${done}/${todays.length} bajarildi`,
        body: `Qolgan ${left.length} ta vazifani ertaga o‘tkazaymi?`,
        url: './?open=tasks',
        tag: 'mizan-wrap',
      });
    }
  }

  // 6) Haftalik hisobot — yakshanba 20:00
  for (const dateKey of dayKeys) {
    const d = keyToDate(dateKey);
    if (d.getDay() !== 0) continue;
    const { cur } = weekSummary(state, d);
    const parts = [`✅ ${cur.tasks} vazifa`];
    if (state.modules?.prayers) parts.push(`🕌 ${cur.prayers}/35 namoz`);
    if (cur.focus) parts.push(`⏱ ${fmtMinutes(cur.focus)} fokus`);
    if (state.modules?.expenses && cur.spent) parts.push(`💳 ${fmtSom(cur.spent)}`);
    push({
      id: `weekly:${dateKey}:${cur.tasks}:${cur.prayers}:${cur.focus}:${cur.spent}`,
      at: atTime(dateKey, 20 * 60),
      kind: 'weekly',
      refId: 'weekly',
      title: '📊 Haftalik hisobotingiz tayyor',
      body: parts.join(' · '),
      url: './?open=stats',
      tag: 'mizan-weekly',
    });
  }

  // 7) Oylik to'lovlar — to'lov kuni 09:00
  if (state.modules?.expenses) {
    for (const bill of state.bills || []) {
      for (const dateKey of dayKeys) {
        const d = keyToDate(dateKey);
        if (billDateKey(bill, d) !== dateKey || bill.lastPaid === dateKey.slice(0, 7)) continue;
        push({
          id: `bill:${bill.id}:${dateKey}:${bill.amount}`,
          at: atTime(dateKey, 9 * 60),
          kind: 'bill',
          refId: bill.id,
          title: `💳 Bugun to‘lov kuni: ${bill.title}`,
          body: `${fmtSom(bill.amount)} — xarajatlar daftariga avtomatik yoziladi.`,
          url: './?open=expenses',
          tag: `mizan-bill-${bill.id}`,
        });
      }
    }
  }

  // 8) Ramazon: saharlik tugashidan 30 daqiqa oldin va iftor vaqti
  if (state.modules?.prayers) {
    for (const dateKey of dayKeys) {
      if (!ramadanInfo(state.ramadanMode, keyToDate(dateKey))) continue;
      const times = state.prayerCalendar?.days?.[dateKey];
      const pick = (id) => times?.[id] || state.prayers?.find((p) => p.id === id)?.time;
      const fajr = toMinutes(pick('bomdod'));
      const maghrib = toMinutes(pick('shom'));
      if (fajr !== null) {
        push({
          id: `suhoor:${dateKey}:${pick('bomdod')}`,
          at: atTime(dateKey, fajr - 30),
          kind: 'ramadan',
          refId: 'suhoor',
          title: '🌙 Saharlik tugashiga 30 daqiqa',
          body: `Og‘iz yopish vaqti: ${pick('bomdod')}`,
          url: './?open=prayers',
          tag: 'mizan-suhoor',
        });
      }
      if (maghrib !== null) {
        push({
          id: `iftar:${dateKey}:${pick('shom')}`,
          at: atTime(dateKey, maghrib),
          kind: 'ramadan',
          refId: 'iftar',
          title: '🌙 Iftor vaqti bo‘ldi',
          body: 'Ro‘zangiz qabul bo‘lsin! Allohumma laka sumtu…',
          url: './?open=prayers',
          tag: 'mizan-iftar',
        });
      }
    }
  }

  // 5) "Keyinroq eslat" (snooze) qilingan eslatmalar
  for (const z of state.snoozes || []) {
    push({ ...z, at: Number(z.at) });
  }

  return list.sort((a, b) => a.at - b.at);
}
