import { addDays, getTodayKey } from './storage';

export const UZ_CITIES = [
  { id: 'Tashkent', label: 'Toshkent' },
  { id: 'Samarkand', label: 'Samarqand' },
  { id: 'Bukhara', label: 'Buxoro' },
  { id: 'Namangan', label: 'Namangan' },
  { id: 'Andijan', label: 'Andijon' },
  { id: 'Fergana', label: "Farg'ona" },
  { id: 'Qarshi', label: 'Qarshi' },
  { id: 'Nukus', label: 'Nukus' },
  { id: 'Urgench', label: 'Urganch' },
  { id: 'Termez', label: 'Termiz' },
  { id: 'Navoi', label: 'Navoiy' },
  { id: 'Jizzakh', label: 'Jizzax' },
  { id: 'Gulistan', label: 'Guliston' },
];

// O'zbekiston Musulmonlari Idorasi standartiga yaqin: 15.5° Fajr/Isha + Hanafiy Asr (school=1)
const METHOD_QUERY = 'country=Uzbekistan&method=99&methodSettings=15.5,null,15.5&school=1';

function parseAladhanTimings(timings) {
  const clean = (val) => (val ? String(val).slice(0, 5) : '00:00');
  return {
    bomdod: clean(timings.Fajr),
    quyosh: clean(timings.Sunrise), // quyosh chiqishi (namoz emas — quyosh yo'li uchun)
    peshin: clean(timings.Dhuhr),
    asr: clean(timings.Asr),
    shom: clean(timings.Maghrib),
    xufton: clean(timings.Isha),
  };
}

/** Bugungi 5 mahal namoz vaqti */
export async function fetchPrayerTimesByCity(city = 'Tashkent') {
  const url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&${METHOD_QUERY}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Namoz vaqtlarini yuklab bo‘lmadi');
  const json = await response.json();
  const timings = json?.data?.timings;
  if (!timings) throw new Error("API ma'lumoti topilmadi");
  return parseAladhanTimings(timings);
}

async function fetchMonth(city, year, month) {
  const url = `https://api.aladhan.com/v1/calendarByCity/${year}/${month}?city=${encodeURIComponent(
    city
  )}&${METHOD_QUERY}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Namoz taqvimini yuklab bo‘lmadi');
  const json = await response.json();
  if (!Array.isArray(json?.data)) throw new Error("Taqvim ma'lumoti topilmadi");

  const days = {};
  for (const item of json.data) {
    const [dd, mm, yyyy] = String(item?.date?.gregorian?.date || '').split('-');
    if (!dd || !item.timings) continue;
    days[`${yyyy}-${mm}-${dd}`] = parseAladhanTimings(item.timings);
  }
  return days;
}

/**
 * Bugundan boshlab kamida `daysAhead` kunlik namoz taqvimini olish.
 * Bu ilova yopiq bo'lganda ham keyingi kunlar uchun aniq eslatma rejalash imkonini beradi.
 * Natija: { 'YYYY-MM-DD': { bomdod, quyosh, peshin, asr, shom, xufton } }
 */
export async function fetchPrayerCalendar(city = 'Tashkent', daysAhead = 10) {
  const now = new Date();
  const end = addDays(now, daysAhead);
  const months = [[now.getFullYear(), now.getMonth() + 1]];
  if (end.getMonth() !== now.getMonth()) {
    months.push([end.getFullYear(), end.getMonth() + 1]);
  }

  const parts = await Promise.all(months.map(([y, m]) => fetchMonth(city, y, m)));
  const all = Object.assign({}, ...parts);

  const todayKey = getTodayKey(now);
  const endKey = getTodayKey(end);
  const days = {};
  for (const [key, times] of Object.entries(all)) {
    if (key >= todayKey && key <= endKey) days[key] = times;
  }
  if (!days[todayKey]) throw new Error('Bugungi namoz vaqti topilmadi');
  return days;
}
