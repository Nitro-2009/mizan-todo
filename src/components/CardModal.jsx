import { useState } from 'react';
import { Eye, EyeOff, ShieldCheck, X } from 'lucide-react';
import BankCard, { CARD_SYSTEMS, CARD_THEMES, detectCardSystem, formatCardNumber, luhnValid } from './BankCard';

const inputCls =
  'w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-violet-500';

function formatExpiry(v) {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

/** Karta qo'shish / tahrirlash. Xavfsizlik: faqat oxirgi 4 raqam, CVV va to'liq raqam so'ralmaydi. */
export default function CardModal({ open, initial, defaultHolder, onSave, onClose }) {
  const [draft, setDraft] = useState(
    () =>
      initial || {
        name: '',
        bank: '',
        system: 'uzcard',
        number: '',
        last4: '',
        holder: (defaultHolder || '').toUpperCase(),
        expiry: '',
        theme: CARD_THEMES[Math.floor(Math.random() * CARD_THEMES.length)].id,
        balance: null,
      }
  );
  const [hidden, setHidden] = useState(false);
  const [balanceText, setBalanceText] = useState(initial?.balance != null ? String(initial.balance) : '');

  if (!open) return null;
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const digits = draft.number || '';
  // eski kartalarda faqat oxirgi 4 raqam bo'lishi mumkin — ularni ham saqlashga ruxsat
  const valid = digits.length >= 13 || (!digits && draft.last4?.length === 4);
  const suspicious = digits.length >= 13 && !luhnValid(digits);

  const onNumber = (value) => {
    const d = value.replace(/\D/g, '').slice(0, 19);
    const system = detectCardSystem(d);
    set({ number: d, last4: d.slice(-4), ...(system ? { system } : {}) });
  };

  const submit = (e) => {
    e.preventDefault();
    if (!valid) return;
    const bal = Number(balanceText.replace(/\s/g, '').replace(',', '.'));
    onSave({
      ...draft,
      id: draft.id || `card-${Date.now()}`,
      createdAt: draft.createdAt || new Date().toISOString(),
      name: draft.name.trim() || 'Mening kartam',
      bank: draft.bank.trim(),
      holder: draft.holder.trim().toUpperCase(),
      balance: balanceText.trim() && Number.isFinite(bal) ? bal : null,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="ob-up w-full sm:max-w-md max-h-[94dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">{initial ? 'Kartani tahrirlash' : 'Yangi karta'}</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer" aria-label="Yopish">
            <X className="h-4 w-4" />
          </button>
        </div>

        <BankCard card={draft} flippable={false} reveal={!hidden && Boolean(digits)} className="mx-auto max-w-[340px]" />

        <div className="mt-5 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <input value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="Nomi: Asosiy karta" maxLength={24} className={inputCls} />
            <input value={draft.bank} onChange={(e) => set({ bank: e.target.value })} placeholder="Bank (ixtiyoriy)" maxLength={24} className={inputCls} />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {CARD_SYSTEMS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => set({ system: s.id })}
                className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  draft.system === s.id ? 'bg-violet-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-[1fr_6.5rem] gap-2">
            <div className="relative">
              <input
                value={formatCardNumber(digits)}
                onChange={(e) => onNumber(e.target.value)}
                inputMode="numeric"
                autoComplete="off"
                placeholder={draft.last4 && !digits ? `•••• •••• •••• ${draft.last4}` : 'Karta raqami'}
                className={`${inputCls} font-mono-num pr-10 tracking-wider`}
                style={{ WebkitTextSecurity: hidden ? 'disc' : 'none' }}
                aria-label="Karta raqami"
              />
              <button
                type="button"
                onClick={() => setHidden((h) => !h)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                aria-label={hidden ? 'Raqamni ko‘rsatish' : 'Raqamni yashirish'}
              >
                {hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </button>
            </div>
            <input
              value={draft.expiry}
              onChange={(e) => set({ expiry: formatExpiry(e.target.value) })}
              inputMode="numeric"
              autoComplete="off"
              placeholder="OO/YY"
              className={`${inputCls} font-mono-num text-center`}
            />
          </div>

          {suspicious && (
            <p className="-mt-1 text-xs text-amber-500">Raqamni tekshiring — terishda xato bo‘lishi mumkin.</p>
          )}

          <input
            value={draft.holder}
            onChange={(e) => set({ holder: e.target.value.toUpperCase() })}
            placeholder="Karta egasi (ixtiyoriy)"
            maxLength={26}
            className={inputCls}
          />

          <input
            value={balanceText}
            onChange={(e) => setBalanceText(e.target.value)}
            inputMode="decimal"
            placeholder="Joriy balans, so‘m (ixtiyoriy)"
            className={`${inputCls} font-mono-num`}
          />

          <div>
            <div className="mb-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">Rang</div>
            <div className="flex flex-wrap gap-2">
              {CARD_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => set({ theme: t.id })}
                  title={t.label}
                  aria-label={t.label}
                  className={`h-9 w-9 rounded-xl transition cursor-pointer ${draft.theme === t.id ? 'ring-2 ring-violet-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 scale-110' : ''}`}
                  style={{ background: t.bg }}
                />
              ))}
            </div>
          </div>

          <p className="flex items-start gap-2 rounded-2xl bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            To‘liq raqam faqat shu qurilmada saqlanadi va bulutga yuborilmaydi. Kartada u yashirin turadi — “ko‘z”
            belgisi bilan ko‘rasiz. CVV va SMS kodni hech qachon so‘ramaymiz — hech kimga bermang.
          </p>
        </div>

        <button
          type="submit"
          disabled={!valid}
          className="mt-4 w-full rounded-2xl bg-violet-500 px-4 py-3 text-sm font-bold text-white disabled:opacity-40 hover:bg-violet-400 cursor-pointer"
        >
          {initial ? 'Saqlash' : 'Kartani qo‘shish'}
        </button>
      </form>
    </div>
  );
}
