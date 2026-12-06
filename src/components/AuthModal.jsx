import { useState } from 'react';
import { Cloud, CloudOff, LogIn, LogOut, Mail, Lock, UserPlus, X } from 'lucide-react';
import { isCloudConfigured, supabase } from '../lib/supabase';

export default function AuthModal({ isOpen, onClose, user, syncStatus, onAuthSuccess }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setError('');
    setInfo('');

    try {
      if (mode === 'login') {
        const { data, error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) throw err;
        onAuthSuccess?.(data.user);
        onClose();
      } else {
        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (err) throw err;
        if (data.session) {
          onAuthSuccess?.(data.user);
          onClose();
        } else {
          setInfo(
            'Ro‘yxatdan o‘tish muvaffaqiyatli! Emailingizga kelgan tasdiqlash havolasini bosing (yoki Supabase Auth sozlamasida "Confirm email" ni o‘chiring).'
          );
        }
      }
    } catch (err) {
      setError(err?.message || 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    if (!supabase) return;
    setLoading(true);
    await supabase.auth.signOut();
    setLoading(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 p-2 sm:p-4 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-2xl mx-auto my-auto">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
              {isCloudConfigured ? <Cloud className="h-5 w-5" /> : <CloudOff className="h-5 w-5 text-amber-500" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Bulutli sinxronizatsiya
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Telefon va kompyuterda bir xil ma’lumot
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!isCloudConfigured ? (
          <div className="mt-4 space-y-3 text-xs text-slate-600 dark:text-slate-300">
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-amber-700 dark:text-amber-200">
              Hozircha ilova lokal rejimda ishlamoqda. Bulutli bazani (Supabase) ulash uchun:
            </div>
            <ol className="list-decimal space-y-1.5 pl-4">
              <li>
                <strong>supabase.com</strong> da bepul loyiha oching.
              </li>
              <li>
                Loyihadagi <code className="font-mono-num text-emerald-500">supabase_schema.sql</code> kodini Supabase <strong>SQL Editor</strong> da ishga tushiring.
              </li>
              <li>
                <code className="font-mono-num text-emerald-500">.env</code> fayliga{' '}
                <code className="font-mono-num">VITE_SUPABASE_URL</code> va{' '}
                <code className="font-mono-num">VITE_SUPABASE_ANON_KEY</code> kalitlarini kiriting (Vercel/Netlify da ham Environment Variables ga qo‘shing).
              </li>
            </ol>
          </div>
        ) : user ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Faol akkaunt</div>
              <div className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white break-all">
                {user.email}
              </div>
              <div className="mt-2 text-xs text-emerald-600 dark:text-emerald-300 font-medium">
                Holat: {syncStatus === 'syncing' ? 'Sinxronlanmoqda...' : 'Bulut bilan ulangan'}
              </div>
            </div>

            <button
              onClick={handleLogout}
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-bold text-rose-500 hover:bg-rose-500 hover:text-white transition cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Chiqish (Lokal rejimga o‘tish)
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <div className="flex rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-950/60 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setInfo('');
                }}
                className={`flex-1 rounded-xl py-1.5 text-xs font-semibold transition cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Kirish
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                  setInfo('');
                }}
                className={`flex-1 rounded-xl py-1.5 text-xs font-semibold transition cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Ro‘yxatdan o‘tish
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="sizning@email.uz"
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Parol
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Kamida 6 ta belgi"
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-2.5 text-xs text-rose-500">
                {error}
              </div>
            )}

            {info && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-2.5 text-xs text-emerald-500">
                {info}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 disabled:opacity-60 transition cursor-pointer"
            >
              {mode === 'login' ? (
                <>
                  <LogIn className="h-4 w-4" />
                  {loading ? 'Kirilmoqda...' : 'Kirish'}
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  {loading ? 'Yaratilmoqda...' : 'Akkaunt yaratish'}
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
