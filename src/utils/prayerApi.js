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
];

function parseAladhanTimings(timings) {
  const clean = (val) => (val ? String(val).slice(0, 5) : '00:00');
  return {
    bomdod: clean(timings.Fajr),
    peshin: clean(timings.Dhuhr),
    asr: clean(timings.Asr),
    shom: clean(timings.Maghrib),
    xufton: clean(timings.Isha),
  };
}

/**
 * AlAdhan API orqali tanlangan shahar uchun bugungi 5 mahal namoz vaqtini olish
 * (O'zbekiston Musulmonlari Idorasi standarti: 15.5° Fajr/Isha + Hanafiy Asr: school=1)
 */
export async function fetchPrayerTimesByCity(city = 'Tashkent') {
  const url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(
    city
  )}&country=Uzbekistan&method=99&methodSettings=15.5,null,15.5&school=1`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Namoz vaqtlarini yuklab bo‘lmadi');
  }
  const json = await response.json();
  const timings = json?.data?.timings;
  if (!timings) {
    throw new Error("API ma'lumoti topilmadi");
  }

  return parseAladhanTimings(timings);
}
