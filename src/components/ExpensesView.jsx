import { useState } from 'react';
import { Plus, Trash2, Wallet } from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../data/defaults';
import { getTodayKey } from '../utils/storage';

const fmt = (n) => `${Math.round(n).toLocaleString('ru-RU').replace(/,/g, ' ')} so‘m`;

export default function ExpensesView({ expenses, onAdd, onDelete }) {
  const todayKey = getTodayKey();
  const monthKey = todayKey.slice(0, 7);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('oziq');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(todayKey);

  const todayTotal = expenses.filter((e) => e.date === todayKey).reduce((s, e) => s + e.amount, 0);
  const monthItems = expenses.filter((e) => e.date?.startsWith(monthKey));
  const monthTotal = monthItems.reduce((s, e) => s + e.amount, 0);
  const byCat = EXPENSE_CATEGORIES.map((c) => ({
    ...c,
    total: monthItems.filter((e) => e.category === c.id).reduce((s, e) => s + e.amount, 0),
  }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);

  const recent = [...expenses]
    .sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt))
    .slice(0, 30);

  const handleSubmit = (e) => {
    e.preventDefault();
    const value = Number(String(amount).replace(/\s/g, '').replace(',', '.'));
    if (!Number.isFinite(value) || value <= 0) return;
    onAdd({
      id: `exp-${Date.now()}`,
      amount: value,
      category,
      note: note.trim(),
      date: date || todayKey,
      createdAt: new Date().toISOString(),
    });
    setAmount('');
    setNote('');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-4 sm:p-5 shadow-lg">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Bugun</div>
          <div className="font-mono-num mt-1 text-lg sm:text-2xl font-bold text-slate-900 dark:text-white">{fmt(todayTotal)}</div>
        </div>
        <div className="rounded-3xl border border-violet-500/30 bg-violet-500/10 p-4 sm:p-5 shadow-lg">
          <div className="text-xs font-medium text-slate-500 dark:text-violet-200/70">Shu oy</div>
          <div className="font-mono-num mt-1 text-lg sm:text-2xl font-bold text-slate-900 dark:text-white">{fmt(monthTotal)}</div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-4 sm:p-5 shadow-lg space-y-3"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <Wallet className="h-4 w-4 text-violet-500" /> Xarajat qo‘shish
        </div>
        <div className="flex gap-2">
          <input
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Summa (so‘m)"
            className="font-mono-num min-w-0 flex-1 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 px-3.5 py-2.5 text-base text-slate-900 dark:text-white outline-none focus:border-violet-500"
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="font-mono-num w-[9.5rem] shrink-0 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 px-3 py-2.5 text-xs text-slate-900 dark:text-white outline-none focus:border-violet-500"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {EXPENSE_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                category === c.id
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} />
              {c.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Izoh (ixtiyoriy): non, taksi..."
            className="min-w-0 flex-1 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-violet-500"
          />
          <button
            type="submit"
            disabled={!amount}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-violet-500 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40 hover:bg-violet-400 cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Qo‘shish
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <section className="lg:col-span-2 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-5 shadow-lg">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Shu oy — toifalar</h3>
          {byCat.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">Hali xarajat yozilmagan.</p>
          ) : (
            <div className="mt-3 space-y-3">
              {byCat.map((c) => (
                <div key={c.id}>
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">{c.label}</span>
                    <span className="font-mono-num text-slate-500">{fmt(c.total)}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.round((c.total / monthTotal) * 100)}%`, backgroundColor: c.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-3 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-5 shadow-lg">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">So‘nggi yozuvlar</h3>
          {recent.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">Bu yerda xarajatlaringiz ro‘yxati ko‘rinadi.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {recent.map((e) => {
                const c = EXPENSE_CATEGORIES.find((x) => x.id === e.category) || EXPENSE_CATEGORIES.at(-1);
                return (
                  <li key={e.id} className="group flex items-center gap-3 py-2.5">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {e.note || c.label}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {c.label} · {e.date === todayKey ? 'Bugun' : e.date}
                      </div>
                    </div>
                    <span className="font-mono-num shrink-0 text-sm font-bold text-slate-900 dark:text-white">
                      {fmt(e.amount)}
                    </span>
                    <button
                      onClick={() => onDelete(e.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-500 cursor-pointer"
                      aria-label="O'chirish"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
