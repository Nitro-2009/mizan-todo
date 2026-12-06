import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Clock,
  Cloud,
  CloudOff,
  ListTodo,
  Moon,
  MoonStar,
  Play,
  Sun,
  X,
} from 'lucide-react';
import { supabase } from './lib/supabase';
import { fetchCloudState, saveCloudState } from './utils/cloudSync';
import { fetchPrayerTimesByCity } from './utils/prayerApi';
import {
  calculateStreak,
  getNextPrayer,
  getTodayKey,
  getTomorrowKey,
  loadState,
  saveState,
} from './utils/storage';
import {
  playPrayerChime,
  playSoftSuccess,
  playTaskChime,
  sendPrayerNotification,
  sendTaskNotification,
} from './utils/sound';
import InstallBanner from './components/InstallBanner';
import GreetingCard from './components/GreetingCard';
import PrayerPanel from './components/PrayerPanel';
import TaskList from './components/TaskList';
import TaskModal from './components/TaskModal';
import FocusTimer from './components/FocusTimer';
import StatsView from './components/StatsView';
import TimelineView from './components/TimelineView';
import AuthModal from './components/AuthModal';

const REMINDER_PREF_KEY = 'mizan_prayer_reminders_v1';

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#namoz') {
      return 'prayers';
    }
    return 'tasks';
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [focusTask, setFocusTask] = useState(null);
  const [remindersEnabled, setRemindersEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem(REMINDER_PREF_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [activePrayerAlert, setActivePrayerAlert] = useState(null);
  const [activeTaskAlert, setActiveTaskAlert] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const [syncingCity, setSyncingCity] = useState(false);
  const [syncError, setSyncError] = useState('');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [cloudUser, setCloudUser] = useState(null);
  const [syncStatus, setSyncStatus] = useState('idle');
  const notifiedMapRef = useRef({});
  const skipCloudSaveRef = useRef(false);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const isDark = state.theme === 'dark';
  const streak = calculateStreak(state.history, state.tasks, state.prayers);

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const id = setTimeout(() => setToastMessage(''), 3500);
    return () => clearTimeout(id);
  }, [toastMessage]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  useEffect(() => {
    saveState(state);
  }, [state]);

  // Supabase auth sessiyasini kuzatish va bulutdan ma'lumotlarni yuklash
  useEffect(() => {
    if (!supabase) return;

    const loadUserCloud = async (user) => {
      if (!user) {
        setCloudUser(null);
        setSyncStatus('idle');
        return;
      }
      setCloudUser(user);
      setSyncStatus('syncing');
      try {
        const cloud = await fetchCloudState(user.id);
        if (cloud) {
          skipCloudSaveRef.current = true;
          setState((prev) => ({ ...prev, ...cloud }));
        } else {
          await saveCloudState(user.id, stateRef.current);
        }
        setSyncStatus('synced');
      } catch {
        setSyncStatus('error');
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      loadUserCloud(data?.session?.user || null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      loadUserCloud(session?.user || null);
    });

    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, []);

  // Har qanday o'zgarishni bulutga (Supabase) avtomatik saqlash
  useEffect(() => {
    if (!supabase || !cloudUser?.id) return;
    if (skipCloudSaveRef.current) {
      skipCloudSaveRef.current = false;
      return;
    }

    const timer = setTimeout(async () => {
      setSyncStatus('syncing');
      try {
        await saveCloudState(cloudUser.id, state);
        setSyncStatus('synced');
      } catch {
        setSyncStatus('error');
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [state, cloudUser?.id]);

  useEffect(() => {
    try {
      localStorage.setItem(REMINDER_PREF_KEY, String(remindersEnabled));
    } catch {
      // ignore
    }
  }, [remindersEnabled]);

  // Shahar bo'yicha namoz vaqtlarini yuklash
  const handleSyncCityTimes = useCallback(
    async (targetCity) => {
      setSyncingCity(true);
      setSyncError('');
      try {
        const times = await fetchPrayerTimesByCity(targetCity);
        const today = getTodayKey();
        setState((prev) => ({
          ...prev,
          city: targetCity || prev.city,
          lastPrayerSyncDate: today,
          prayers: prev.prayers.map((p) => ({
            ...p,
            time: times[p.id] || p.time,
          })),
        }));
        showToast('Namoz vaqtlari yangilandi!');
      } catch (err) {
        setSyncError(err?.message || 'Vaqtlarni yangilab bo‘lmadi');
      } finally {
        setSyncingCity(false);
      }
    },
    [showToast]
  );

  const handleChangeCity = (newCity) => {
    setState((prev) => ({ ...prev, city: newCity }));
    handleSyncCityTimes(newCity);
  };

  // Har kuni ilova ochilganda namoz vaqtlarini avtomatik yangilab turish
  useEffect(() => {
    const today = getTodayKey();
    if (state.lastPrayerSyncDate === today) return;

    let cancelled = false;
    const autoSync = async () => {
      try {
        const times = await fetchPrayerTimesByCity(state.city);
        if (cancelled) return;
        setState((prev) => ({
          ...prev,
          lastPrayerSyncDate: today,
          prayers: prev.prayers.map((p) => ({
            ...p,
            time: times[p.id] || p.time,
          })),
        }));
      } catch {
        // Oflayn holatda mavjud vaqtlar saqlanib qoladi
      }
    };

    autoSync();
    return () => {
      cancelled = true;
    };
  }, [state.lastPrayerSyncDate, state.city]);

  // Namoz vaqti va oldindan eslatish (pre-reminder) tekshiruvi
  useEffect(() => {
    if (!remindersEnabled) return;

    const checkPrayerTime = () => {
      const now = new Date();
      const today = getTodayKey(now);
      const currentTotalMins = now.getHours() * 60 + now.getMinutes();
      const preOffset = Number(state.preReminderMinutes) || 0;

      for (const p of state.prayers) {
        if (p.completed) continue;
        const [h, m] = (p.time || '00:00').split(':').map(Number);
        if (!Number.isFinite(h) || !Number.isFinite(m)) continue;
        const prayerMins = h * 60 + m;

        // 1) Aynan namoz vaqti
        if (currentTotalMins === prayerMins) {
          const alertKey = `${today}_exact_${p.id}_${p.time}`;
          if (!notifiedMapRef.current[alertKey]) {
            notifiedMapRef.current[alertKey] = true;
            playPrayerChime();
            sendPrayerNotification(p);
            setActivePrayerAlert({ ...p, isPre: false });
          }
        }

        // 2) Oldindan eslatish (masalan, 10 daqiqa oldin)
        if (preOffset > 0 && currentTotalMins === prayerMins - preOffset) {
          const preKey = `${today}_pre_${preOffset}_${p.id}_${p.time}`;
          if (!notifiedMapRef.current[preKey]) {
            notifiedMapRef.current[preKey] = true;
            playSoftSuccess();
            sendPrayerNotification({
              ...p,
              note: `${p.name} namoziga ${preOffset} daqiqa qoldi (${p.time})`,
            });
            setActivePrayerAlert({ ...p, isPre: true, preOffset });
          }
        }
      }

      // 3) Rejalangan vazifa vaqti kelganda eslatish
      const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      for (const t of state.tasks) {
        if (t.completed || !t.scheduledTime) continue;
        if (t.scheduledTime === currentHHMM) {
          const taskKey = `${today}_task_${t.id}_${t.scheduledTime}`;
          if (!notifiedMapRef.current[taskKey]) {
            notifiedMapRef.current[taskKey] = true;
            playTaskChime();
            sendTaskNotification(t);
            setActiveTaskAlert(t);
          }
        }
      }
    };

    checkPrayerTime();
    const interval = setInterval(checkPrayerTime, 5000);
    return () => clearInterval(interval);
  }, [remindersEnabled, state.prayers, state.preReminderMinutes, state.tasks]);

  // Quick shortcut: press "N" to add a new task
  useEffect(() => {
    const handleKey = (e) => {
      if (
        e.key.toLowerCase() === 'n' &&
        !modalOpen &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)
      ) {
        e.preventDefault();
        setEditingTask(null);
        setModalOpen(true);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [modalOpen]);

  const updateTodayHistory = useCallback((prev, updater) => {
    const today = getTodayKey();
    const current = prev.history[today] || { tasksDone: 0, focusMinutes: 0, prayersDone: 0 };
    return {
      ...prev.history,
      [today]: updater(current),
    };
  }, []);

  const handleSaveTask = (taskData) => {
    setState((prev) => {
      const exists = prev.tasks.some((t) => t.id === taskData.id);
      const tasks = exists
        ? prev.tasks.map((t) => (t.id === taskData.id ? taskData : t))
        : [taskData, ...prev.tasks];
      return { ...prev, tasks };
    });
  };

  const handleQuickAddTask = (title) => {
    const newTask = {
      id: `task-${Date.now()}`,
      title,
      description: '',
      category: 'ish',
      priority: 'orta',
      duration: 25,
      scheduledTime: '',
      dueDate: getTodayKey(),
      isDaily: false,
      carriedOver: false,
      carriedOverFor: null,
      completed: false,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    setState((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
    }));
    playSoftSuccess();
  };

  const handleToggleTask = (id) => {
    setState((prev) => {
      let delta = 0;
      const tasks = prev.tasks.map((t) => {
        if (t.id !== id) return t;
        const nextDone = !t.completed;
        delta = nextDone ? 1 : -1;
        if (nextDone) playSoftSuccess();
        return {
          ...t,
          completed: nextDone,
          completedAt: nextDone ? new Date().toISOString() : null,
        };
      });
      const history = updateTodayHistory(prev, (h) => ({
        ...h,
        tasksDone: Math.max(0, (h.tasksDone || 0) + delta),
      }));
      return { ...prev, tasks, history };
    });
    if (activeTaskAlert?.id === id) {
      setActiveTaskAlert(null);
    }
  };

  const handleDeleteTask = (id) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
    if (focusTask?.id === id) setFocusTask(null);
  };

  const handleReorderTasks = (draggedId, targetId) => {
    setState((prev) => {
      const fromIndex = prev.tasks.findIndex((t) => t.id === draggedId);
      const toIndex = prev.tasks.findIndex((t) => t.id === targetId);
      if (fromIndex === -1 || toIndex === -1) return prev;
      const updated = [...prev.tasks];
      const [moved] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, moved);
      return { ...prev, tasks: updated };
    });
  };

  const handleCarryOverTasks = () => {
    const tomorrowKey = getTomorrowKey();
    let movedCount = 0;
    setState((prev) => {
      const tasks = prev.tasks.map((t) => {
        if (!t.completed && !t.isDaily) {
          movedCount += 1;
          return { ...t, carriedOver: true, carriedOverFor: tomorrowKey };
        }
        return t;
      });
      return { ...prev, tasks };
    });
    if (movedCount > 0) {
      playSoftSuccess();
      showToast(`${movedCount} ta bajarilmagan vazifa ertangi rejaga belgilandi`);
    }
  };

  const handleTogglePrayer = (id) => {
    setState((prev) => {
      const prayers = prev.prayers.map((p) => {
        if (p.id !== id) return p;
        if (!p.completed) playSoftSuccess();
        return { ...p, completed: !p.completed };
      });
      const prayersDone = prayers.filter((p) => p.completed).length;
      const history = updateTodayHistory(prev, (h) => ({
        ...h,
        prayersDone,
      }));
      return { ...prev, prayers, history };
    });
    if (activePrayerAlert?.id === id) {
      setActivePrayerAlert(null);
    }
  };

  const handleUpdatePrayer = (id, patch) => {
    setState((prev) => ({
      ...prev,
      prayers: prev.prayers.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const handleToggleReminders = async () => {
    const next = !remindersEnabled;
    setRemindersEnabled(next);
    if (next) {
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'default'
      ) {
        await Notification.requestPermission().catch(() => { });
      }
      playSoftSuccess();
    }
  };

  const handleTestReminder = async () => {
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'default'
    ) {
      await Notification.requestPermission().catch(() => { });
    }
    const nextInfo = getNextPrayer(state.prayers);
    const targetPrayer = nextInfo?.prayer || state.prayers[0];
    playPrayerChime();
    if (targetPrayer) {
      sendPrayerNotification(targetPrayer);
      setActivePrayerAlert({ ...targetPrayer, isPre: false });
    }
  };

  const handleLogMinutes = useCallback(
    (mins) => {
      setState((prev) => ({
        ...prev,
        focusMinutesTotal: prev.focusMinutesTotal + mins,
        history: updateTodayHistory(prev, (h) => ({
          ...h,
          focusMinutes: (h.focusMinutes || 0) + mins,
        })),
      }));
    },
    [updateTodayHistory]
  );

  const handleExportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mizan-backup-${getTodayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportData = (parsed) => {
    if (!parsed || !Array.isArray(parsed.tasks)) {
      alert("Fayl formati mos kelmadi.");
      return;
    }
    setState((prev) => ({
      ...prev,
      ...parsed,
      lastPrayerDate: getTodayKey(),
    }));
    showToast("Ma'lumotlar muvaffaqiyatli tiklandi!");
  };

  const navButtons = (
    <>
      <button
        onClick={() => setActiveTab('tasks')}
        className={`flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${activeTab === 'tasks'
          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
      >
        <ListTodo className="h-3.5 w-3.5" />
        <span>Vazifalar</span>
      </button>
      <button
        onClick={() => setActiveTab('prayers')}
        className={`flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${activeTab === 'prayers'
          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
      >
        <MoonStar className="h-3.5 w-3.5" />
        <span>Namozlar</span>
      </button>
      <button
        onClick={() => setActiveTab('timeline')}
        className={`flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${activeTab === 'timeline'
          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
      >
        <Clock className="h-3.5 w-3.5" />
        <span>Jadval</span>
      </button>
      <button
        onClick={() => setActiveTab('stats')}
        className={`flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${activeTab === 'stats'
          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
      >
        <BarChart3 className="h-3.5 w-3.5" />
        <span>Statistika</span>
      </button>
    </>
  );

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-100 text-slate-900 dark:bg-[#070b14] dark:text-slate-100 transition-colors duration-300">
      {/* Subtle Ambient Background Glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute top-1/3 -right-40 h-96 w-96 rounded-full bg-amber-500/10 blur-3xl" />
      </div>

      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-[#070b14]/85 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-3 py-2.5 sm:px-6 sm:py-3">
          <div className="flex items-center justify-between gap-2">
            {/* Brand */}
            <div className="flex items-center gap-2.5 min-w-0 shrink-0">
              <img
                src="/icon.svg"
                alt="Mizan"
                className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl shadow-md shrink-0"
              />
              <div className="min-w-0">
                <span className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white block leading-tight">
                  Mizan
                </span>
                <span className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400">
                  Vaqt, tartib va baraka
                </span>
              </div>
            </div>

            {/* Desktop Navigation Tabs */}
            <nav className="hidden md:flex items-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/80 p-1">
              {navButtons}
            </nav>

            {/* Actions: Install + Cloud + Reminders + Theme */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <InstallBanner />
              <button
                onClick={() => setAuthModalOpen(true)}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer ${
                  cloudUser
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-400 hover:border-emerald-500/40'
                }`}
                title={
                  cloudUser
                    ? `Bulut bilan ulangan (${cloudUser.email})`
                    : 'Bulutli sinxronizatsiya (Kirish)'
                }
              >
                {cloudUser ? (
                  <Cloud className={`h-4 w-4 ${syncStatus === 'syncing' ? 'animate-pulse' : ''}`} />
                ) : (
                  <CloudOff className="h-4 w-4" />
                )}
              </button>
              <button
                onClick={handleToggleReminders}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer ${remindersEnabled
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-400'
                  }`}
                title={
                  remindersEnabled
                    ? 'Vazifa va namoz eslatmalari yoqilgan'
                    : 'Eslatmalarni yoqish'
                }
              >
                {remindersEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
              </button>
              <button
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    theme: prev.theme === 'dark' ? 'light' : 'dark',
                  }))
                }
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-emerald-500/40 transition cursor-pointer"
                title={isDark ? "Yorug' rejim" : "Tungi rejim"}
              >
                {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Mobile Navigation Row */}
          <nav className="mt-2.5 flex md:hidden items-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/80 p-1">
            {navButtons}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative mx-auto max-w-6xl space-y-5 sm:space-y-6 px-3 py-4 sm:px-6 sm:py-6 pb-28">
        {/* Toast Message */}
        {toastMessage && (
          <div className="fixed top-20 right-4 z-50 rounded-2xl border border-emerald-500/40 bg-slate-900/95 px-4 py-2.5 text-xs font-semibold text-emerald-300 shadow-xl backdrop-blur-md">
            {toastMessage}
          </div>
        )}

        {/* In-App Prayer Alert Banner */}
        {activePrayerAlert && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-500/50 bg-amber-500/15 px-4 py-3 text-sm shadow-lg backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
                <BellRing className="h-4 w-4" />
              </div>
              <div>
                <div className="font-bold text-slate-900 dark:text-amber-200">
                  {activePrayerAlert.isPre
                    ? `${activePrayerAlert.name} namoziga ${activePrayerAlert.preOffset} daqiqa qoldi (${activePrayerAlert.time})`
                    : `Namoz vaqti: ${activePrayerAlert.name} (${activePrayerAlert.time})`}
                </div>
                <div className="text-xs text-slate-600 dark:text-amber-100/80">
                  {activePrayerAlert.rakat || activePrayerAlert.note || 'Tayyorgarlik ko‘ring'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-center">
              {!activePrayerAlert.isPre && (
                <button
                  onClick={() => handleTogglePrayer(activePrayerAlert.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> O‘qildi
                </button>
              )}
              <button
                onClick={() => setActivePrayerAlert(null)}
                className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* In-App Task Alert Banner */}
        {activeTaskAlert && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-emerald-500/50 bg-emerald-500/15 px-4 py-3 text-sm shadow-lg backdrop-blur-md">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-slate-950">
                <BellRing className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-slate-900 dark:text-emerald-200 truncate">
                  Vazifa vaqti: {activeTaskAlert.title} ({activeTaskAlert.scheduledTime})
                </div>
                <div className="text-xs text-slate-600 dark:text-emerald-100/80">
                  Davomiyligi: {activeTaskAlert.duration} daqiqa
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
              <button
                onClick={() => {
                  setFocusTask(activeTaskAlert);
                  setActiveTaskAlert(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" /> Fokus
              </button>
              <button
                onClick={() => handleToggleTask(activeTaskAlert.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-200 hover:bg-emerald-500/30 cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Bajarildi
              </button>
              <button
                onClick={() => setActiveTaskAlert(null)}
                className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        <GreetingCard
          userName={state.userName}
          onUpdateName={(userName) => setState((prev) => ({ ...prev, userName }))}
          prayers={state.prayers}
          streak={streak}
        />

        {activeTab === 'tasks' ? (
          <TaskList
            tasks={state.tasks}
            onToggleTask={handleToggleTask}
            onDeleteTask={handleDeleteTask}
            onEditTask={(task) => {
              setEditingTask(task);
              setModalOpen(true);
            }}
            onAddTask={() => {
              setEditingTask(null);
              setModalOpen(true);
            }}
            onQuickAddTask={handleQuickAddTask}
            onStartFocus={(task) => setFocusTask(task)}
            onReorderTasks={handleReorderTasks}
            onCarryOverTasks={handleCarryOverTasks}
            isDark={isDark}
          />
        ) : activeTab === 'prayers' ? (
          <div className="mx-auto max-w-2xl">
            <PrayerPanel
              prayers={state.prayers}
              city={state.city}
              onChangeCity={handleChangeCity}
              onSyncCityTimes={handleSyncCityTimes}
              syncingCity={syncingCity}
              syncError={syncError}
              preReminderMinutes={state.preReminderMinutes}
              onChangePreReminder={(mins) =>
                setState((prev) => ({ ...prev, preReminderMinutes: mins }))
              }
              onTogglePrayer={handleTogglePrayer}
              onUpdatePrayer={handleUpdatePrayer}
              remindersEnabled={remindersEnabled}
              onToggleReminders={handleToggleReminders}
              onTestReminder={handleTestReminder}
            />
          </div>
        ) : activeTab === 'timeline' ? (
          <TimelineView
            tasks={state.tasks}
            prayers={state.prayers}
            onToggleTask={handleToggleTask}
            onTogglePrayer={handleTogglePrayer}
            onStartFocus={(task) => setFocusTask(task)}
          />
        ) : (
          <StatsView
            tasks={state.tasks}
            prayers={state.prayers}
            history={state.history}
            focusMinutesTotal={state.focusMinutesTotal}
            streak={streak}
            userName={state.userName}
            onExportData={handleExportData}
            onImportData={handleImportData}
          />
        )}
      </main>

      <TaskModal
        key={editingTask?.id || (modalOpen ? 'new-open' : 'new-closed')}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTask}
        editingTask={editingTask}
      />

      <FocusTimer
        key={focusTask?.id || 'none'}
        task={focusTask}
        onClose={() => setFocusTask(null)}
        onCompleteTask={handleToggleTask}
        onLogMinutes={handleLogMinutes}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        user={cloudUser}
        syncStatus={syncStatus}
        onAuthSuccess={() => showToast('Akkauntga muvaffaqiyatli kirdingiz!')}
      />
    </div>
  );
}
