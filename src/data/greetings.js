export const GREETING_PERIODS = {
  sahar: {
    id: 'sahar',
    label: 'Sahar va Tong',
    badge: 'Saharlik barakasi',
    gradient: 'from-amber-400/20 via-emerald-500/10 to-transparent',
    greetings: [
      'Assalomu alaykum! Tongning ilk nurlari bilan kuningiz xayrli boshlansin.',
      'Sahar uyg‘ongan odamning rizqi ham, vaqti ham barakali bo‘ladi.',
      'Yangi tong, yangi imkoniyat! Bugun eng muhim bitta ishni birinchi bo‘lib hal qiling.',
      'Sokin tongda tuzilgan reja — kun davomidagi xotirjamlik garovi.',
      'Tonggi salqinlik bilan fikrlar tiniq. Qani, Mizan bilan kunni tartiblaymiz!',
    ],
  },
  ertalab: {
    id: 'ertalab',
    label: 'Ertalab',
    badge: 'Kunning eng faol pallasi',
    gradient: 'from-emerald-400/20 via-teal-500/10 to-transparent',
    greetings: [
      'Xayrli tong! Energiyangiz eng yuqori paytda eng qiyin vazifadan boshlang.',
      'Assalomu alaykum! Bugungi rejangiz — ertangi muvaffaqiyatingiz poydevori.',
      'Ertalabki har bir qadam kunning qolgan qismini yengillashtiradi.',
      'Choy yoki qahvangiz tayyormi? Unda birinchi vazifaga fokus qilamiz!',
      'Bugun kechagidan ko‘ra atigi 1% tartibliroq bo‘lish — katta g‘alaba.',
    ],
  },
  peshin: {
    id: 'peshin',
    label: 'Tushlik va Peshin',
    badge: 'Kunning o‘rtasi',
    gradient: 'from-sky-400/20 via-emerald-500/10 to-transparent',
    greetings: [
      'Kuningiz xayrli davom etsin! Peshin pallasida bir nafas rostlab, rejani ko‘zdan kechiring.',
      'Tushlik vaqti — kuch to‘plab, ikkinchi nafasni ochish uchun ayni muddao.',
      'Yarim kun ortda qoldi. Qaysi vazifalar bitdi, qaysilariga biroz fokus kerak?',
      'Shoshilmasdan, lekin to‘xtamasdan davom eting. Tartib — eng yaxshi texnika.',
      'Peshin vaqti yaqinlashar ekan, ham ruhiy, ham amaliy muvozanatni saqlang.',
    ],
  },
  asr: {
    id: 'asr',
    label: 'Kunning ikkinchi yarmi',
    badge: 'Asr vaqti yaqin',
    gradient: 'from-orange-400/20 via-amber-500/10 to-transparent',
    greetings: [
      'Assalomu alaykum! Kunning ikkinchi yarmida mayda ishlarni yopib qo‘yish juda yoqimli.',
      'Asr pallasi — boshlangan ishlarni maromiga yetkazish vaqti.',
      'Charchoq sezilsa, 15 daqiqalik qisqa fokus sessiyasi bilan qayta ritmga tushing.',
      'Kuningiz samarali o‘tmoqdami? Statistikaga qarab o‘zingizga baho bering!',
      'Har bir bajarilgan vazifa kechki xotirjamlikka qo‘yilgan g‘ishtdir.',
    ],
  },
  kechqurun: {
    id: 'kechqurun',
    label: 'Kechqurun',
    badge: 'Xulosa va xotirjamlik',
    gradient: 'from-indigo-400/20 via-purple-500/10 to-transparent',
    greetings: [
      'Xayrli kech! Bugungi qilgan ishlaringiz uchun o‘zingizga rahmat aytishni unutmang.',
      'Shomdan so‘ng — oila, dam olish va ertangi kunni yengil rejalashtirish vaqti.',
      'Bugun hammasi ulgurilmagan bo‘lsa ham xavotir olmang, muhimi — davomiylik.',
      'Kechki sokinlikda namozlar va bajarilgan vazifalar ko‘ngilga xotirjamlik beradi.',
      'Kunning yakuni: nimani o‘rgandingiz va ertaga nimani birinchi qilasiz?',
    ],
  },
  tun: {
    id: 'tun',
    label: 'Tun',
    badge: 'Dam olish vaqti',
    gradient: 'from-violet-500/20 via-slate-500/10 to-transparent',
    greetings: [
      'Xayrli tun! Ertaga kuchli bo‘lish uchun sifatli uyqu — eng muhim vazifa.',
      'Tungi sokinlikda ertangi kun uchun 2-3 ta asosiy maqsad yozib qo‘ying-da, dam oling.',
      'Hali ham uyg‘oqmisiz? Qolgan ishlarni ertaga qoldirib, ko‘zlarga dam bering.',
      'Tun — hisob-kitob va shukronalik vaqti. Bugungi kuningiz xayrli o‘tgan bo‘lsin!',
      'Yaxshi dam oling! Ertaga yangi tongda yana birga davom etamiz.',
    ],
  },
};

export function getTimePeriod(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 4 && hour < 7) return GREETING_PERIODS.sahar;
  if (hour >= 7 && hour < 12) return GREETING_PERIODS.ertalab;
  if (hour >= 12 && hour < 15) return GREETING_PERIODS.peshin;
  if (hour >= 15 && hour < 18) return GREETING_PERIODS.asr;
  if (hour >= 18 && hour < 22) return GREETING_PERIODS.kechqurun;
  return GREETING_PERIODS.tun;
}

export function pickRandomGreeting(period, excludeIndex = -1) {
  const list = period.greetings;
  if (list.length <= 1) return { text: list[0], index: 0 };
  let idx = Math.floor(Math.random() * list.length);
  if (idx === excludeIndex) {
    idx = (idx + 1) % list.length;
  }
  return { text: list[idx], index: idx };
}

export const WISDOM_QUOTES = [
  '“Eng yaxshi amal — oz bo‘lsa ham davomli bo‘lganidir.”',
  '“Vaqt qilich kabidir: sen uni tartibga solmasang, u seni chalg‘itadi.”',
  '“Tartib — aqlni charchoqdan, kunni esa behuda o‘tishdan asraydi.”',
  '“Bugungi kichik intizom — ertangi katta xotirjamlikning kalitidir.”',
  '“Ikki ne’mat borki, ko‘pchilik uning qadriga yetmaydi: sog‘liq va bo‘sh vaqt.”',
  '“Katta maqsadlar har kungi mayda, ammo halol qadamlardan quriladi.”',
];

export function pickRandomWisdom(excludeIndex = -1) {
  if (WISDOM_QUOTES.length <= 1) return { text: WISDOM_QUOTES[0], index: 0 };
  let idx = Math.floor(Math.random() * WISDOM_QUOTES.length);
  if (idx === excludeIndex) {
    idx = (idx + 1) % WISDOM_QUOTES.length;
  }
  return { text: WISDOM_QUOTES[idx], index: idx };
}
