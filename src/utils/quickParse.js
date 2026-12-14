import { addDays, getTodayKey } from './storage';

/**
 * Tezkor qo'shish matnidan vaqt va sanani ajratib olish.
 *   "Dars 14:30"          → 14:30, bugun
 *   "Ertaga 9.00 sport"   → 09:00, ertaga
 *   "Har kuni 7:00 zaryadka" → har kunlik odat
 *   "Ertaga soat 3 da dars"  → 15:00, ertaga (ovoz bilan aytilgan ko'rinish)
 */
export function parseQuickInput(text, now = new Date()) {
  let title = ` ${text} `;
  let scheduledTime = '';
  let dueDate = null;
  let isDaily = false;

  const timeMatch = title.match(/(?:^|\s)(?:soat\s*)?([01]?\d|2[0-3])[:.]([0-5]\d)(?:\s*(?:da|larda|ga))?(?=\s|$)/i);
  if (timeMatch) {
    scheduledTime = `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`;
    title = title.replace(timeMatch[0], ' ');
  } else {
    // Ovozdan kelgan ko'rinish: "soat 3 da", "kechqurun soat 7 da", "soat 9 30 da"
    const spoken = title.match(
      /(?:^|\s)(?:(ertalab|tongda|kunduzi|tushda|tushdan\s+keyin|kechqurun|kechki|kechasi|oqshom)\s+)?soat\s+(\d{1,2})(?:[\s:.]+([0-5]\d))?\s*(?:da|larda|ga)?(?=\s|$)/i
    );
    if (spoken) {
      let h = Number(spoken[2]);
      const part = (spoken[1] || '').toLowerCase();
      const pm = /keyin|kechqurun|kechki|kechasi|oqshom/.test(part) || (/kunduzi|tushda/.test(part) && h < 6);
      if (h <= 12 && (pm || (!part && h >= 1 && h <= 6))) h = h === 12 ? 12 : h + 12;
      if (h <= 23) {
        scheduledTime = `${String(h).padStart(2, '0')}:${spoken[3] || '00'}`;
        title = title.replace(spoken[0], ' ');
      }
    }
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
