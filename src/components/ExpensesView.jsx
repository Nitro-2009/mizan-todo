import { useEffect, useMemo, useRef, useState } from 'react';
import { Banknote, CalendarClock, CreditCard, Plus, Target, Trash2, Wallet } from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../data/defaults';
import { getTodayKey } from '../utils/storage';
import { billDateKey } from '../utils/insights';
import BankCard, { cardTheme, fmtSum } from './BankCard';
import CardModal from './CardModal';
import ConfirmDialog from './ConfirmDialog';

const fmt = fmtSum;
const panel = 'rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 shadow-lg';

export default function ExpensesView({
  expenses,
  cards = [],
  budget = 0,
  userName,
  onAdd,
  onDelete,
  onSaveCard,
  onDeleteCard,
  onSetBudget,
  bills = [],
  onAddBill,
  onDeleteBill,
  focusKey = 0,
}) {
  const todayKey = getTodayKey();
  const monthKey = todayKey.slice(0, 7);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('oziq');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(todayKey);
  const [payWith, setPayWith] = useState('cash');
  const [cardModal, setCardModal] = useState(null); // null | 'new' | card
  const [deleteCard, setDeleteCard] = useState(null);
  const [budgetDraft, setBudgetDraft] = useState(null);
  const amountRef = useRef(null);

  // Bosh ekrandagi "Xarajat qo'shish" tugmasi — summa maydoniga darhol fokus
  useEffect(() => {
    if (!focusKey) return;
    amountRef.current?.focus();
    amountRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [focusKey]);

  const todayTotal = expenses.filter((e) => e.date === todayKey).reduce((s, e) => s + e.amount, 0);
  const monthItems = expenses.filter((e) => e.date?.startsWith(monthKey));
  const monthTotal = monthItems.reduce((s, e) => s + e.amount, 0);
  const byCat = EXPENSE_CATEGORIES.map((c) => ({
    ...c,
    total: monthItems.filter((e) => e.category === c.id).reduce((s, e) => s + e.amount, 0),
  }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);

  const cardStats = useMemo(() => {
    const map = {};
    for (const c of cards) map[c.id] = { month: 0, count: 0 };
    for (const e of expenses) {
      if (!e.cardId || !map[e.cardId]) continue;
      map[e.cardId].count++;
      if (e.date?.startsWith(monthKey)) map[e.cardId].month += e.amount;
    }
    return map;
  }, [cards, expenses, monthKey]);

  const recent = [...expenses]
    .sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt))
    .slice(0, 30);

  const budgetPct = budget > 0 ? Math.min(100, Math.round((monthTotal / budget) * 100)) : 0;
  const over = budget > 0 && monthTotal > budget;
  const activePay = payWith !== 'cash' && !cards.some((c) => c.id === payWith) ? 'cash' : payWith;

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
      cardId: activePay === 'cash' ? null : activePay,
      createdAt: new Date().toISOString(),
    });
    setAmount('');
    setNote('');
  };

  const saveBudget = (e) => {
    e.preventDefault();
    const v = Number(String(budgetDraft).replace(/\s/g, ''));
    onSetBudget(Number.isFinite(v) && v > 0 ? v : 0);
    setBudgetDraft(null);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* Xulosa */}
      <div className="grid grid-cols-2 gap-3">
        <div className={`${panel} p-4 sm:p-5`}>
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Bugun</div>
          <div className="font-mono-num mt-1 text-lg sm:text-2xl font-bold text-slate-900 dark:text-white">{fmt(todayTotal)}</div>
        </div>
        <div className="rounded-3xl border border-violet-500/30 bg-violet-500/10 p-4 sm:p-5 shadow-lg">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-violet-200/70">
            Shu oy
            <button
              onClick={() => setBudgetDraft(budget ? String(budget) : '')}
              className="inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[11px] font-semibold text-violet-600 dark:text-violet-300 hover:bg-violet-500/15 cursor-pointer"
            >
              <Target className="h-3 w-3" /> {budget ? 'Byudjet' : 'Byudjet belgilash'}
            </button>
          </div>
          <div className="font-mono-num mt-1 text-lg sm:text-2xl font-bold text-slate-900 dark:text-white">{fmt(monthTotal)}</div>
          {budget > 0 && (
            <>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-violet-500/15">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${over ? 'bg-rose-500' : budgetPct > 80 ? 'bg-amber-400' : 'bg-violet-500'}`}
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
              <div className={`mt-1 text-[11px] ${over ? 'text-rose-500 font-semibold' : 'text-slate-500 dark:text-violet-200/70'}`}>
                {over ? `Byudjetdan ${fmt(monthTotal - budget)} oshdi` : `Qoldi: ${fmt(budget - monthTotal)} / ${fmt(budget)}`}
              </div>
            </>
          )}
          {budgetDraft !== null && (
            <form onSubmit={saveBudget} className="mt-2 flex gap-1.5">
              <input
                autoFocus
                value={budgetDraft}
                onChange={(e) => setBudgetDraft(e.target.value)}
                inputMode="numeric"
                placeholder="Oylik limit, so‘m"
                className="font-mono-num min-w-0 flex-1 rounded-xl border border-violet-500/40 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white outline-none"
              />
              <button className="rounded-xl bg-violet-500 px-2.5 text-xs font-bold text-white cursor-pointer">OK</button>
            </form>
          )}
        </div>
      </div>

      {/* Kartalar */}
      <section className={`${panel} p-4 sm:p-5`}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <CreditCard className="h-4 w-4 text-violet-500" /> Kartalarim
          </h3>
          {cards.length > 0 && <span className="text-[11px] text-slate-400">Kartani bosing — tafsilotlar</span>}
        </div>
        <div className="-mx-4 sm:-mx-5 flex snap-x snap-mandatory scroll-px-4 sm:scroll-px-5 gap-4 overflow-x-auto px-4 sm:px-5 pb-3 pt-1">
          {cards.map((c, i) => (
            <BankCard
              key={c.id}
              card={c}
              stats={cardStats[c.id]}
              onEdit={() => setCardModal(c)}
              onDelete={() => setDeleteCard(c)}
              className="bank-card-in w-[270px] sm:w-[300px] shrink-0 snap-start"
              style={{ animationDelay: `${i * 90}ms` }}
            />
          ))}
          <button
            onClick={() => setCardModal('new')}
            className="bank-card-in flex aspect-[1.586] w-[200px] shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-[1.1rem] border-2 border-dashed border-violet-500/40 text-violet-500 hover:bg-violet-500/5 hover:border-violet-500 transition cursor-pointer"
            style={{ animationDelay: `${cards.length * 90}ms` }}
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-violet-500/15">
              <Plus className="h-5 w-5" />
            </span>
            <span className="text-xs font-bold">Karta qo‘shish</span>
          </button>
        </div>
      </section>

      {/* Xarajat qo'shish */}
      <form onSubmit={handleSubmit} className={`${panel} p-4 sm:p-5 space-y-3`}>
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <Wallet className="h-4 w-4 text-violet-500" /> Xarajat qo‘shish
        </div>
        <div className="flex gap-2">
          <input
            ref={amountRef}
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
          <button
            type="button"
            onClick={() => setPayWith('cash')}
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              activePay === 'cash' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Banknote className="h-3.5 w-3.5" /> Naqd
          </button>
          {cards.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setPayWith(c.id)}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                activePay === c.id ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 ring-2 ring-violet-500/50' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <span className="h-3.5 w-5 rounded-[3px]" style={{ background: cardTheme(c.theme).bg }} />
              {c.name} · {c.last4}
            </button>
          ))}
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

      <BillsSection bills={bills} cards={cards} onAdd={onAddBill} onDelete={onDeleteBill} />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <section className={`lg:col-span-2 ${panel} p-5`}>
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

        <section className={`lg:col-span-3 ${panel} p-5`}>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">So‘nggi yozuvlar</h3>
          {recent.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">Bu yerda xarajatlaringiz ro‘yxati ko‘rinadi.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {recent.map((e) => {
                const c = EXPENSE_CATEGORIES.find((x) => x.id === e.category) || EXPENSE_CATEGORIES.at(-1);
                const card = e.cardId ? cards.find((x) => x.id === e.cardId) : null;
                return (
                  <li key={e.id} className="group flex items-center gap-3 py-2.5">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{e.note || c.label}</div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                        {c.label} · {e.date === todayKey ? 'Bugun' : e.date}
                        {card && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-px font-mono-num text-[10px] text-slate-500 dark:text-slate-300">
                            <span className="h-2 w-3 rounded-[2px]" style={{ background: cardTheme(card.theme).bg }} />
                            {card.last4}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="font-mono-num shrink-0 text-sm font-bold text-slate-900 dark:text-white">{fmt(e.amount)}</span>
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

      {cardModal && (
        <CardModal
          open
          initial={cardModal === 'new' ? null : cardModal}
          defaultHolder={userName}
          onClose={() => setCardModal(null)}
          onSave={(card) => {
            onSaveCard(card);
            setPayWith(card.id);
            setCardModal(null);
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleteCard)}
        icon={<Trash2 className="h-6 w-6" />}
        title="Karta o‘chirilsinmi?"
        message={deleteCard ? `“${deleteCard.name} · ${deleteCard.last4}” o‘chiriladi. Xarajat yozuvlari saqlanib qoladi.` : ''}
        confirmLabel="O‘chirish"
        onConfirm={() => {
          onDeleteCard(deleteCard.id);
          setDeleteCard(null);
        }}
        onCancel={() => setDeleteCard(null)}
      />
    </div>
  );
}

/** Oylik takrorlanuvchi to'lovlar: kuni kelganda xarajatga o'zi yoziladi */
function BillsSection({ bills, cards, onAdd, onDelete }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState(String(new Date().getDate()));
  const [category, setCategory] = useState('kommunal');
  const [cardId, setCardId] = useState('');
  const monthKey = getTodayKey().slice(0, 7);

  const submit = (e) => {
    e.preventDefault();
    const value = Number(String(amount).replace(/\s/g, '').replace(',', '.'));
    if (!title.trim() || !Number.isFinite(value) || value <= 0) return;
    const d = Math.min(31, Math.max(1, Number(day) || 1));
    // Bugungi yoki o'tib ketgan kun bo'lsa — shu oy uchun yozilgan deb hisoblanadi (keyingi oydan boshlanadi)
    const passed = d <= new Date().getDate();
    onAdd({
      id: `bill-${Date.now()}`,
      title: title.trim(),
      amount: value,
      day: d,
      category,
      cardId: cardId || null,
      lastPaid: passed ? monthKey : '',
    });
    setTitle('');
    setAmount('');
    setOpen(false);
  };

  const total = bills.reduce((s, b) => s + b.amount, 0);

  return (
    <section className={`${panel} p-4 sm:p-5`}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 whitespace-nowrap text-sm font-bold text-slate-900 dark:text-white">
          <CalendarClock className="h-4 w-4 text-violet-500" /> Oylik to‘lovlar
        </h3>
        <div className="flex items-center gap-2">
          {bills.length > 0 && (
            <span className="font-mono-num hidden sm:inline text-[11px] text-slate-500">{fmt(total)} / oy</span>
          )}
          <button
            onClick={() => setOpen((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl bg-violet-500/15 px-2.5 py-1 text-xs font-bold text-violet-600 dark:text-violet-300 hover:bg-violet-500/25 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Qo‘shish
          </button>
        </div>
      </div>
      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
        Internet, telefon, ijara… To‘lov kuni eslatma keladi va xarajat daftariga o‘zi yoziladi.
        {bills.length > 0 && <span className="sm:hidden font-semibold"> Jami: {fmt(total)} / oy.</span>}
      </p>

      {open && (
        <form onSubmit={submit} className="mt-3 space-y-2 rounded-2xl border border-violet-500/30 bg-violet-500/5 p-3">
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nomi: Internet, Ijara…"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-violet-500"
          />
          <div className="grid grid-cols-[1fr_5.5rem] gap-2">
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              inputMode="decimal"
              placeholder="Summa (so‘m)"
              className="font-mono-num min-w-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-violet-500"
            />
            <label className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-xs text-slate-500">
              Kuni
              <input
                value={day}
                onChange={(e) => setDay(e.target.value.replace(/\D/g, '').slice(0, 2))}
                inputMode="numeric"
                className="font-mono-num w-full min-w-0 bg-transparent py-2 text-sm text-slate-900 dark:text-white outline-none"
                aria-label="Oyning qaysi kuni"
              />
            </label>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {EXPENSE_CATEGORIES.map((c) => (
              <button
                type="button"
                key={c.id}
                onClick={() => setCategory(c.id)}
                className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                  category === c.id ? 'bg-violet-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
          {cards.length > 0 && (
            <select
              value={cardId}
              onChange={(e) => setCardId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white outline-none cursor-pointer"
            >
              <option value="">To‘lov: naqd / boshqa</option>
              {cards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name || c.bank || 'Karta'} •••• {c.last4}
                </option>
              ))}
            </select>
          )}
          <button
            type="submit"
            disabled={!title.trim() || !amount}
            className="w-full rounded-xl bg-violet-500 py-2 text-sm font-bold text-white disabled:opacity-40 cursor-pointer"
          >
            Saqlash
          </button>
        </form>
      )}

      {bills.length > 0 && (
        <ul className="mt-3 divide-y divide-slate-200/70 dark:divide-slate-800">
          {[...bills]
            .sort((a, b) => a.day - b.day)
            .map((b) => {
              const paid = b.lastPaid === monthKey;
              const cat = EXPENSE_CATEGORIES.find((c) => c.id === b.category);
              return (
                <li key={b.id} className="flex items-center gap-3 py-2.5">
                  <div className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-300">
                    <span className="font-mono-num text-sm font-bold leading-none">{b.day}</span>
                    <span className="text-[8px] font-semibold uppercase">kun</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">{b.title}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {cat?.label || 'Boshqa'} ·{' '}
                      {paid ? (
                        <span className="text-emerald-600 dark:text-emerald-400">shu oy yozilgan ✓</span>
                      ) : (
                        <>keyingisi: {billDateKey(b).slice(5).split('-').reverse().join('.')}</>
                      )}
                    </div>
                  </div>
                  <span className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">{fmt(b.amount)}</span>
                  <button
                    onClick={() => onDelete(b.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                    aria-label={`${b.title} to‘lovini o‘chirish`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
        </ul>
      )}
    </section>
  );
}
