export const CATEGORIES = [
  {
    id: 'ish',
    label: 'Ish',
    color: '#10b981',
    badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    lightBadgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    id: 'oqish',
    label: "O'qish",
    color: '#38bdf8',
    badgeClass: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
    lightBadgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    id: 'shaxsiy',
    label: 'Shaxsiy',
    color: '#a78bfa',
    badgeClass: 'bg-violet-500/15 text-violet-400 border-violet-500/30',
    lightBadgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  {
    id: 'sogliq',
    label: "Sog'liq",
    color: '#fb7185',
    badgeClass: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    lightBadgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  {
    id: 'boshqa',
    label: 'Boshqa',
    color: '#fbbf24',
    badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    lightBadgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
];

export const PRIORITIES = {
  yuqori: {
    id: 'yuqori',
    label: 'Yuqori',
    dotClass: 'bg-rose-500',
    badgeClass: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    lightBadgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    weight: 3,
  },
  orta: {
    id: 'orta',
    label: "O'rta",
    dotClass: 'bg-amber-400',
    badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    lightBadgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    weight: 2,
  },
  past: {
    id: 'past',
    label: 'Past',
    dotClass: 'bg-slate-400',
    badgeClass: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
    lightBadgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    weight: 1,
  },
};

export const DEFAULT_PRAYERS = [
  {
    id: 'bomdod',
    name: 'Bomdod',
    time: '05:30',
    rakat: '2 sunnat + 2 farz',
    note: 'Tonggi zikr va duo',
    completed: false,
  },
  {
    id: 'peshin',
    name: 'Peshin',
    time: '12:30',
    rakat: '4 sunnat + 4 farz + 2 sunnat',
    note: 'Tushlikdan avval yoki keyin',
    completed: false,
  },
  {
    id: 'asr',
    name: 'Asr',
    time: '15:45',
    rakat: '4 farz',
    note: 'Kechki ishlar oldidan',
    completed: false,
  },
  {
    id: 'shom',
    name: 'Shom',
    time: '17:30',
    rakat: '3 farz + 2 sunnat',
    note: 'Quyosh botishi bilan',
    completed: false,
  },
  {
    id: 'xufton',
    name: 'Xufton',
    time: '19:00',
    rakat: '4 farz + 2 sunnat + 3 vitr',
    note: 'Tungi xotirjamlik',
    completed: false,
  },
];

export const INITIAL_TASKS = [
  {
    id: 'task-welcome-1',
    title: 'Kunlik asosiy rejani ko‘rib chiqish',
    description: 'Eng muhim 3 ta vazifani belgilab, vaqt taqsimotini tekshirish.',
    category: 'ish',
    priority: 'yuqori',
    duration: 20,
    scheduledTime: '09:00',
    remindBefore: 0,
    dueDate: null,
    isDaily: true,
    carriedOver: false,
    carriedOverFor: null,
    completed: false,
    createdAt: new Date().toISOString(),
    completedAt: null,
  },
  {
    id: 'task-welcome-2',
    title: 'Tezkor qo‘shishni sinab ko‘ring: “Kitob o‘qish 21:00”',
    description: 'Vaqtni yozsangiz, vazifa o‘sha soatga rejalanadi va eslatma keladi.',
    category: 'shaxsiy',
    priority: 'orta',
    duration: 10,
    scheduledTime: '',
    remindBefore: 0,
    dueDate: null,
    isDaily: false,
    carriedOver: false,
    carriedOverFor: null,
    completed: false,
    createdAt: new Date().toISOString(),
    completedAt: null,
  },
];

/**
 * Asosiy ilova — "Vazifalar". Quyidagilar esa Menyu → Sozlamalar orqali
 * yoqiladigan qo'shimcha imkoniyatlar (modullar).
 */
export const MODULES = [
  {
    id: 'prayers',
    label: 'Namoz vaqtlari',
    short: 'Namoz',
    description: 'Shahringiz bo‘yicha 5 mahal namoz vaqti, oldindan eslatma va ado etilganlarni belgilash.',
  },
  {
    id: 'timeline',
    label: 'Kun jadvali',
    short: 'Jadval',
    description: 'Vazifalar (va namozlar) soat bo‘yicha bitta xronologik tasmada.',
  },
  {
    id: 'water',
    label: 'Suv balansi',
    short: 'Suv',
    description: 'Kunlik suv ichish maqsadi va har bir necha soatda eslatma.',
  },
  {
    id: 'expenses',
    label: 'Xarajatlar daftari',
    short: 'Xarajat',
    description: 'Kundalik xarajatlarni tez yozib borish, kunlik va oylik hisob.',
  },
  {
    id: 'stats',
    label: 'Statistika',
    short: 'Statistika',
    description: 'So‘nggi 7 kunlik faollik, fokus vaqti, seriya va kun xulosasini ulashish.',
  },
];

export const DEFAULT_MODULES = {
  prayers: false,
  timeline: false,
  water: false,
  expenses: false,
  stats: false,
};

export const EXPENSE_CATEGORIES = [
  { id: 'oziq', label: 'Oziq-ovqat', color: '#10b981' },
  { id: 'transport', label: 'Transport', color: '#38bdf8' },
  { id: 'uy', label: 'Uy-ro‘zg‘or', color: '#a78bfa' },
  { id: 'kommunal', label: 'Kommunal', color: '#f97316' },
  { id: 'sogliq', label: 'Sog‘liq', color: '#fb7185' },
  { id: 'talim', label: 'Ta’lim', color: '#facc15' },
  { id: 'boshqa', label: 'Boshqa', color: '#94a3b8' },
];

export const REMIND_BEFORE_OPTIONS = [
  { value: 0, label: 'O‘z vaqtida' },
  { value: 5, label: '5 daqiqa oldin' },
  { value: 15, label: '15 daqiqa oldin' },
  { value: 30, label: '30 daqiqa oldin' },
  { value: 60, label: '1 soat oldin' },
];
