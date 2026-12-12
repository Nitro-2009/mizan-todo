import { addDays, getTodayKey } from './storage';

/**
 * Tezkor qo'shish matnidan vaqt va sanani ajratib olish.
 *   "Dars 14:30"          → 14:30, bugun
 *   "Ertaga 9.00 sport"   → 09:00, ertaga
 *   "Har kuni 7:00 zaryadka" → har kunlik odat
 */
export function parseQuickInput(text, now = new Date()) {
  let title = ` ${text} `;
  let scheduledTime = '';
  let dueDate = null;
  let isDaily = false;

  const timeMatch = title.match(/(?:^|\s)(?:soat\s*)?([01]?\d|2[0-3])[:.]([0-5]\d)(?=\s|$)/i);
  if (timeMatch) {
    scheduledTime = `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`;
    title = title.replace(timeMatch[0], ' ');
  }

  const rules = [
    { re: /(?:^|\s)har\s+kuni(?=\s|$)/i, apply: () => (isDaily = true) },
    { re: /(?:^|\s)indinga(?=\s|$)/i, apply: () => (dueDate = getTodayKey(addDays(now, 2))) },
    { re: /(?:^|\s)ertaga(?=\s|$)/i, apply: () => (dueDate = getTodayKey(addDays(now, 1))) },
    { re: /(?:^|\s)bugun(?=\s|$)/i, apply: () => (dueDate = getTodayKey(now)) },
  ];
  for (const rule of rules) {
    const m = title.match(rule.re);
    if (m) {
      rule.apply();
      title = title.replace(m[0], ' ');
    }
  }

  title = title.replace(/\s+/g, ' ').trim();
  return {
    title: title || text.trim(),
    scheduledTime,
    dueDate: isDaily ? null : dueDate,
    isDaily,
  };
}
