import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRightCircle, Plus } from 'lucide-react';
import { supabase } from './lib/supabase';
import { fetchCloudState, saveCloudState } from './utils/cloudSync';
import { fetchPrayerCalendar, fetchPrayerTimesByCity } from './utils/prayerApi';
import {
  applyDayRollover,
  calculateStreak,
  getTodayKey,
  getTomorrowKey,
  isTaskForToday,
  loadState,
  saveState,
  toMinutes,
} from './utils/storage';
import { dueBills, fmtSom, prayerStreak, ramadanInfo, sunriseMinutes, weekSummary } from './utils/insights';
import { buildReminders } from './utils/reminders';
import { getPermission, requestNotificationPermission, showSystemNotification } from './utils/notify';
import {
  disablePush,
  enablePush,
  getPushSubscription,
  isIOS,
  isPushWanted,
  isStandalone,
  pushConfigured,
  pushSupported,
  syncPushReminders,
} from './utils/push';
import { primeFocusMusic } from './utils/focusMusic';
import { playAllPrayersDone, playPrayerChime, playSoftSuccess, playTaskChime } from './utils/sound';
import { BottomNav, MobileHeader, Sidebar, VIEW_META, getEnabledViews } from './components/Navigation';
import GreetingCard from './components/GreetingCard';
import PrayerPanel from './components/PrayerPanel';
import TaskList from './components/TaskList';
import TaskModal from './components/TaskModal';
import FocusTimer from './components/FocusTimer';
import StatsView from './components/StatsView';
import TimelineView from './components/TimelineView';
import ReminderAlerts from './components/ReminderAlerts';
import Toast from './components/Toast';
import NotificationPrompt from './components/NotificationPrompt';
import TodayPanel from './components/TodayPanel';
import ExpensesView from './components/ExpensesView';
import SettingsView from './components/SettingsView';
import Onboarding from './components/Onboarding';
import ConfirmDialog from './components/ConfirmDialog';
import PrayersComplete from './components/PrayersComplete';

const REMINDER_PREF_KEY = 'mizan_prayer_reminders_v1';
const FIRED_KEY = 'mizan_fired_reminders_v1';
const LAST_CHECK_KEY = 'mizan_last_reminder_check_v1';
const SIDEBAR_KEY = 'mizan_sidebar_open_v1';
const CATCH_UP_MS = 10 * 60 * 1000; // ilova qayta ochilganda 10 daqiqagacha o'tkazib yuborilganlar ko'rsatiladi

function readFired() {
  try {
    const raw = JSON.parse(localStorage.getItem(FIRED_KEY) || '{}');
    const cutoff = Date.now() - 2 * 24 * 60 * 60 * 1000;
    return Object.fromEntries(Object.entries(raw).filter(([, ts]) => ts > cutoff));
  } catch {
    return {};
  }
}

function readInitialView() {
  if (typeof window === 'undefined') return 'tasks';
  const params = new URLSearchParams(window.location.search);
  const open = params.get('open');
  if (open && VIEW_META[open]) return open;
  if (params.get('action') === 'new-expense') return 'expenses';
  if (window.location.hash === '#namoz') return 'prayers';
  return 'tasks';
}

function useSystemDark() {
  const [dark, setDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const fn = () => setDark(mq.matches);
    mq.addEventListener?.('change', fn);
    return () => mq.removeEventListener?.('change', fn);
  }, []);
  return dark;
}

function adjustCardBalance(cards, cardId, delta) {
  if (!cardId) return cards;
  return cards.map((c) => (c.id === cardId && c.balance != null ? { ...c, balance: c.balance + delta } : c));
}

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [activeView, setActiveView] = useState(readInitialView);
  const [modalOpen, setModalOpen] = useState(false);
  const [carryConfirm, setCarryConfirm] = useState(0);
  const [expenseFocusKey, setExpenseFocusKey] = useState(0);
  const [editingTask, setEditingTask] = useState(null);
  const [focusTask, setFocusTask] = useState(null);
  const [remindersEnabled, setRemindersEnabled] = useState(() => {
    try {
      return localStorage.getItem(REMINDER_PREF_KEY) !== 'false';
    } catch {
      return true;
    }
  });
  const [permission, setPermission] = useState(() => getPermission());
  const [pushStatus, setPushStatus] = useState('off');
  const [alerts, setAlerts] = useState([]);
  const [toast, setToast] = useState(null);
  const [prayersCelebrate, setPrayersCelebrate] = useState(false);
  const closeCelebrate = useCallback(() => setPrayersCelebrate(false), []);
  const [, setSyncingCity] = useState(false);
  const [syncError, setSyncError] = useState('');
  const [cloudUser, setCloudUser] = useState(null);
  const [syncStatus, setSyncStatus] = useState('idle');
  const [tick, setTick] = useState(0); // har daqiqada eslatmalar ro'yxatini yangilash uchun

  const skipCloudSaveRef = useRef(false);
  const stateRef = useRef(state);
  const firedRef = useRef(readFired());
  const pendingLockRef = useRef(false);
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_KEY) !== 'false';
    } catch {
      return true;
    }
  });
  const [navHidden, setNavHidden] = useState(false);

  const toggleSidebar = useCallback(() => {
    setSidebarOpen((open) => {
      try {
        localStorage.setItem(SIDEBAR_KEY, String(!open));
      } catch {
        // ignore
      }
      return !open;
    });
  }, []);
  stateRef.current = state;

  const systemDark = useSystemDark();
  // "Avto": quyosh chiqqach yorug', shomdan keyin qorong'i
  const autoDark = useMemo(() => {
    const d = new Date();
    const now = d.getHours() * 60 + d.getMinutes();
    const shom = toMinutes(state.prayers.find((p) => p.id === 'shom')?.time) ?? 18 * 60;
    return now < sunriseMinutes(state) || now >= shom;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.prayers, state.prayerCalendar, tick]);
  const isDark =
    state.theme === 'dark' ||
    (state.theme === 'system' && systemDark) ||
    (state.theme === 'auto' && autoDark);
  const ramadan = state.modules.prayers ? ramadanInfo(state.ramadanMode) : null;
  const streak = calculateStreak(state.history, state.tasks, state.prayers);
  const views = getEnabledViews(state.modules);
  const view = activeView === 'settings' || views.includes(activeView) ? activeView : 'tasks';

  const showToast = useCallback((message, action) => setToast({ message, action, key: Date.now() }), []);
  const closeToast = useCallback(() => setToast(null), []);

  /* ---------------------------- Asosiy effektlar ---------------------------- */

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#070b14' : '#f1f5f9');
  }, [isDark]);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(REMINDER_PREF_KEY, String(remindersEnabled));
    } catch {
      // ignore
    }
  }, [remindersEnabled]);

  // URL'dagi ?open=… va ?action=… parametrlarini tozalash (bir martalik)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    if (action === 'new-task') {
      setEditingTask(null);
      setModalOpen(true);
    } else if (action === 'new-expense') {
      setExpenseFocusKey(Date.now());
    } else if (action === 'focus') {
      // Bosh ekran tugmasi: bugungi birinchi bajarilmagan vazifa bilan fokus
      const today = getTodayKey();
      const task =
        stateRef.current.tasks.find((t) => !t.completed && !t.carriedOver && isTaskForToday(t, today)) || {
          id: 'quick-focus',
          title: 'Fokus vaqti',
          duration: 25,
          category: 'ish',
        };
      setFocusTask(task);
    }
    if (window.location.search || window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  // Daqiqalik "tik": kun almashuvi va eslatmalar ro'yxatini yangilash
  useEffect(() => {
    const onTick = () => {
      setTick((t) => t + 1);
      const today = getTodayKey();
      if (stateRef.current.lastPrayerDate !== today) {
        setState((prev) => applyDayRollover(prev, today));
      }
    };
    const id = setInterval(onTick, 60 * 1000);
    const onVisible = () => document.visibilityState === 'visible' && onTick();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  // Oylik to'lovlar: kuni kelganda xarajatlar daftariga avtomatik yoziladi (oyiga bir marta)
  useEffect(() => {
    if (!state.modules.expenses) return;
    const due = dueBills(state.bills);
    if (!due.length) return;
    const today = getTodayKey();
    const monthKey = today.slice(0, 7);
    const items = due.map((b, i) => ({
      id: `exp-bill-${b.id}-${monthKey}`,
      amount: b.amount,
      category: b.category || 'kommunal',
      note: `${b.title} (oylik to‘lov)`,
      date: today,
      cardId: b.cardId || null,
      billId: b.id,
      createdAt: new Date(Date.now() + i).toISOString(),
    }));
    setState((prev) => {
      const ids = new Set(prev.expenses.map((e) => e.id));
      const fresh = items.filter((e) => !ids.has(e.id));
      let cards = prev.cards;
      for (const e of fresh) {
        if (e.cardId) cards = cards.map((c) => (c.id === e.cardId && c.balance != null ? { ...c, balance: c.balance - e.amount } : c));
      }
      return {
        ...prev,
        expenses: [...fresh, ...prev.expenses],
        cards,
        bills: prev.bills.map((b) => (due.some((d) => d.id === b.id) ? { ...b, lastPaid: monthKey } : b)),
      };
    });
    showToast(
      due.length === 1
        ? `💳 ${due[0].title}: ${fmtSom(due[0].amount)} xarajatga yozildi`
        : `💳 ${due.length} ta oylik to‘lov xarajatga yozildi`
    );
  }, [state.bills, state.modules.expenses, tick, showToast]);

  /* ------------------------------ Bulut (Supabase) ------------------------------ */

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
          setState((prev) => ({
            ...cloud,
            onboarded: cloud.onboarded || prev.onboarded,
            userName: cloud.userName || prev.userName,
            // to'liq karta raqamlari faqat qurilmada — bulutdagi kartalarga qayta qo'shamiz
            cards: (cloud.cards || []).map((c) => ({
              ...c,
              number: c.number || prev.cards?.find((x) => x.id === c.id)?.number || '',
            })),
          }));
        } else {
          await saveCloudState(user.id, stateRef.current);
        }
        setSyncStatus('synced');
      } catch {
        setSyncStatus('error');
      }
    };

    // Akkaunt so'ralmaydi: avtomatik (anonim) kirish — ma'lumotlar jimgina bulutda saqlanadi
    supabase.auth.getSession().then(async ({ data }) => {
      const user = data?.session?.user;
      if (user) return loadUserCloud(user);
      const { error } = await supabase.auth.signInAnonymously().catch((e) => ({ error: e }));
      if (error) loadUserCloud(null); // anonim kirish o'chiq bo'lsa — faqat qurilmada
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') loadUserCloud(session?.user || null);
    });
    return () => listener?.subscription?.unsubscribe();
  }, []);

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

  /* ------------------------------ Namoz vaqtlari ------------------------------ */

  const syncPrayerTimes = useCallback(async (city, { silent = false } = {}) => {
    if (!silent) {
      setSyncingCity(true);
      setSyncError('');
    }
    const today = getTodayKey();
    try {
      let days;
      try {
        days = await fetchPrayerCalendar(city, 10);
      } catch {
        days = { [today]: await fetchPrayerTimesByCity(city) };
      }
      setState((prev) => ({
        ...prev,
        city,
        lastPrayerSyncDate: today,
        prayerCalendar: { city, days },
        prayers: prev.prayers.map((p) => ({ ...p, time: days[today]?.[p.id] || p.time })),
      }));
      if (!silent) showToast('Namoz vaqtlari yangilandi!');
    } catch (err) {
      if (!silent) setSyncError(err?.message || 'Vaqtlarni yangilab bo‘lmadi');
    } finally {
      if (!silent) setSyncingCity(false);
    }
  }, [showToast]);

  // Namoz moduli yoqilgan bo'lsa — kuniga bir marta taqvimni yangilash
  useEffect(() => {
    if (!state.modules.prayers) return;
    const today = getTodayKey();
    const cal = state.prayerCalendar;
    const fresh =
      state.lastPrayerSyncDate === today && cal?.city === state.city && cal?.days?.[today]?.quyosh;
    if (fresh) return;
    syncPrayerTimes(state.city, { silent: true });
  }, [state.modules.prayers, state.lastPrayerSyncDate, state.city, state.prayerCalendar, syncPrayerTimes]);

  /* ------------------------------ Eslatmalar ------------------------------ */

  const reminders = useMemo(
    () => buildReminders(state),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.tasks, state.prayers, state.prayerCalendar, state.modules, state.preReminderMinutes, state.digest, tick]
  );

  const markFired = (id) => {
    firedRef.current[id] = Date.now();
    try {
      localStorage.setItem(FIRED_KEY, JSON.stringify(firedRef.current));
    } catch {
      // ignore
    }
  };

  const fireReminder = useCallback(
    (r, { fromPush = false } = {}) => {
      if (firedRef.current[r.id]) return;
      markFired(r.id);

      if (r.kind === 'prayer') playPrayerChime();
      else if (r.kind === 'task') playTaskChime();
      else playSoftSuccess();

      setAlerts((prev) => [r, ...prev.filter((a) => a.tag !== r.tag)].slice(0, 3));

      // Ilova ko'rinib turmagan bo'lsa — tizim bildirishnomasi.
      // Push faol bo'lsa, uni server yuboradi (takrorlanmasligi uchun bu yerda ko'rsatmaymiz).
      if (!fromPush && document.visibilityState === 'hidden' && pushStatus !== 'on') {
        showSystemNotification(r);
      }
    },
    [pushStatus]
  );

  // Ilova ichidagi rejalovchi: ilova (yoki brauzer oynasi) ochiq bo'lganda ishlaydi
  useEffect(() => {
    if (!remindersEnabled) return;
    const check = () => {
      const now = Date.now();
      let last = Number(localStorage.getItem(LAST_CHECK_KEY)) || now - 30 * 1000;
      last = Math.max(last, now - CATCH_UP_MS);
      for (const r of reminders) {
        if (r.at > last && r.at <= now) fireReminder(r);
      }
      localStorage.setItem(LAST_CHECK_KEY, String(now));
    };
    check();
    const id = setInterval(check, 15 * 1000);
    return () => clearInterval(id);
  }, [reminders, remindersEnabled, fireReminder]);

  /* ------------------------------ Web Push ------------------------------ */

  const refreshPushStatus = useCallback(async () => {
    if (!pushConfigured) return setPushStatus('unconfigured');
    if (isIOS() && !isStandalone()) return setPushStatus('ios-install');
    if (!pushSupported()) return setPushStatus('unsupported');
    const perm = getPermission();
    if (perm === 'denied') return setPushStatus('blocked');
    const sub = await getPushSubscription().catch(() => null);
    setPushStatus(sub && isPushWanted() ? 'on' : 'off');
  }, []);

  useEffect(() => {
    refreshPushStatus();
  }, [refreshPushStatus, permission]);

  // Ruxsat bor, push istalgan, lekin obuna yo'q bo'lsa — avtomatik yoqish
  useEffect(() => {
    if (pushStatus !== 'off' || permission !== 'granted' || !isPushWanted() || !remindersEnabled) return;
    enablePush()
      .then((sub) => sub && setPushStatus('on'))
      .catch(() => setPushStatus('error'));
  }, [pushStatus, permission, remindersEnabled]);

  // Eslatmalar ro'yxati o'zgarganda serverga yuborish (debounce)
  const pushKey = useMemo(() => reminders.map((r) => `${r.id}@${r.at}`).join('|'), [reminders]);
  const pushListRef = useRef([]);
  useEffect(() => {
    pushListRef.current = remindersEnabled ? reminders : [];
  }, [reminders, remindersEnabled]);

  useEffect(() => {
    if (pushStatus !== 'on') return;
    const timer = setTimeout(() => {
      syncPushReminders(pushListRef.current).catch(() => setPushStatus('error'));
    }, 600);
    return () => clearTimeout(timer);
  }, [pushKey, pushStatus, remindersEnabled]);

  // Ilova yopilayotganda / fonga o'tganda — kutmasdan darhol yuborish
  // (vazifa qo'shib, ilovani darrov yopsangiz ham eslatma serverga yetib boradi)
  useEffect(() => {
    if (pushStatus !== 'on') return undefined;
    const flush = () => {
      syncPushReminders(pushListRef.current, { keepalive: true }).catch(() => {});
    };
    const onVis = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', flush);
    };
  }, [pushStatus]);

  /* -------------------- Bildirishnoma amallari ("Bajarildi") -------------------- */

  const applyNotificationAction = useCallback((kind, refId) => {
    if (kind === 'task') {
      setState((prev) => {
        const task = prev.tasks.find((t) => t.id === refId);
        if (!task || task.completed) return prev;
        return completeTaskInState(prev, refId, true);
      });
    } else if (kind === 'prayer' || kind === 'prayer-pre') {
      setState((prev) => setPrayerDone(prev, refId, true));
    } else if (kind === 'wrap') {
      // Kun yakuni: bajarilmaganlarni ertaga o'tkazish
      const today = getTodayKey();
      const tomorrowKey = getTomorrowKey();
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          !t.completed && !t.isDaily && isTaskForToday(t, today)
            ? { ...t, carriedOver: true, carriedOverFor: tomorrowKey }
            : t
        ),
      }));
    }
    setAlerts((prev) => prev.filter((a) => !(a.refId === refId && a.kind === kind)));
  }, []);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const onMessage = (event) => {
      const msg = event.data || {};
      if (msg.type === 'NOTIFICATION_ACTION') {
        if (msg.action === 'done') {
          applyNotificationAction(msg.kind, msg.refId);
          showToast(msg.kind === 'wrap' ? 'Vazifalar ertaga o‘tkazildi ➡️' : 'Belgilandi ✅');
        } else if (msg.url) {
          const open = new URL(msg.url).searchParams.get('open');
          if (open && VIEW_META[open]) setActiveView(open);
        }
      } else if (msg.type === 'PUSH_REMINDER') {
        // Faqat ilova haqiqatan ekranda bo'lsa "ko'rsatdim" deymiz — aks holda tizim bildirishnomasi chiqadi
        const onScreen = document.visibilityState === 'visible' && document.hasFocus();
        if (onScreen && msg.reminder?.id) fireReminder(msg.reminder, { fromPush: true });
        event.ports?.[0]?.postMessage({ shown: Boolean(onScreen && msg.reminder?.id) });
      }
    };
    navigator.serviceWorker.addEventListener('message', onMessage);

    // Ilova yopiq paytda bildirishnomada bosilgan "Bajarildi" amallarini qo'llash
    const applyPending = async () => {
      if (pendingLockRef.current) return;
      pendingLockRef.current = true;
      try {
        const cache = await caches.open('mizan-pending');
        const key = new URL('./__pending-actions__', (await navigator.serviceWorker.ready).scope).href;
        const res = await cache.match(key);
        if (!res) return;
        const list = await res.json();
        await cache.delete(key);
        list.forEach((a) => applyNotificationAction(a.kind, a.refId));
        if (list.length) showToast(`${list.length} ta amal bildirishnomadan qo‘llandi ✅`);
      } catch {
        // ignore
      } finally {
        pendingLockRef.current = false;
      }
    };
    applyPending();
    const onVisible = () => document.visibilityState === 'visible' && applyPending();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      navigator.serviceWorker.removeEventListener('message', onMessage);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [applyNotificationAction, fireReminder, showToast]);

  /* ------------------------------ Klaviatura ------------------------------ */

  useEffect(() => {
    const handleKey = (e) => {
      if (!stateRef.current.onboarded) return;
      // Ctrl+B (Mac: ⌘+B) — yon panelni yopish/ochish
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleSidebar();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (modalOpen || ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
      const key = e.key.toLowerCase();
      if (key === 'n') {
        e.preventDefault();
        setEditingTask(null);
        setModalOpen(true);
      } else if (key === '/') {
        // "/" — vazifalarni qidirish
        e.preventDefault();
        setActiveView('tasks');
        setTimeout(() => document.querySelector('[data-task-search]')?.focus(), 50);
      } else if (key === '[' || key === ']') {
        toggleSidebar();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [modalOpen, toggleSidebar]);

  // Telefonda: pastga aylantirilganda pastki panel yashirinadi, yuqoriga — qaytadi
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - lastY) < 8) return;
      setNavHidden(y > lastY && y > 120);
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSnooze = (alert, minutes) => {
    const at = Date.now() + minutes * 60 * 1000;
    const snooze = {
      ...alert,
      id: `snooze:${alert.kind}:${alert.refId}:${at}`,
      at,
      title: alert.title.startsWith('🔁') ? alert.title : `🔁 ${alert.title}`,
    };
    setState((prev) => ({ ...prev, snoozes: [...(prev.snoozes || []).filter((z) => z.at > Date.now()), snooze] }));
    setAlerts((prev) => prev.filter((x) => x.id !== alert.id));
    showToast(`${minutes} daqiqadan keyin yana eslatamiz ⏰`);
  };

  /* ------------------------------ Vazifalar ------------------------------ */

  const handleSaveTask = (taskData) => {
    setState((prev) => {
      const exists = prev.tasks.some((t) => t.id === taskData.id);
      const tasks = exists
        ? prev.tasks.map((t) => (t.id === taskData.id ? taskData : t))
        : [taskData, ...prev.tasks];
      return { ...prev, tasks };
    });
    if (!editingTask) playSoftSuccess();
    if (taskData.scheduledTime && permission === 'default') {
      showToast('Eslatma kelishi uchun bildirishnomalarga ruxsat bering', {
        label: 'Ruxsat',
        onClick: () => handleEnableNotifications(),
      });
    }
  };

  const handleQuickAddTask = ({ title, scheduledTime, dueDate, isDaily }) => {
    const newTask = {
      id: `task-${Date.now()}`,
      title,
      description: '',
      category: 'ish',
      priority: 'orta',
      duration: 25,
      scheduledTime: scheduledTime || '',
      remindBefore: 0,
      dueDate: isDaily ? null : dueDate || getTodayKey(),
      isDaily: Boolean(isDaily),
      carriedOver: false,
      carriedOverFor: null,
      completed: false,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    setState((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
    playSoftSuccess();
    if (scheduledTime) showToast(`Eslatma qo‘yildi: ${scheduledTime}`);
  };

  const handleToggleTask = (id) => {
    const task = stateRef.current.tasks.find((t) => t.id === id);
    if (!task) return;
    if (!task.completed) playSoftSuccess();
    setState((prev) => completeTaskInState(prev, id, !task.completed));
    setAlerts((prev) => prev.filter((a) => !(a.kind === 'task' && a.refId === id)));
  };

  const handleDeleteTask = (id) => {
    const index = stateRef.current.tasks.findIndex((t) => t.id === id);
    const task = stateRef.current.tasks[index];
    if (!task) return;
    setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
    if (focusTask?.id === id) setFocusTask(null);
    showToast('Vazifa o‘chirildi', {
      label: 'Qaytarish',
      onClick: () =>
        setState((prev) => {
          if (prev.tasks.some((t) => t.id === id)) return prev;
          const tasks = [...prev.tasks];
          tasks.splice(Math.min(index, tasks.length), 0, task);
          return { ...prev, tasks };
        }),
    });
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

  const getCarryCandidates = () => {
    const today = getTodayKey();
    return stateRef.current.tasks.filter((t) => !t.completed && !t.isDaily && isTaskForToday(t, today));
  };

  const requestCarryOver = () => {
    const count = getCarryCandidates().length;
    if (!count) {
      showToast('Ko‘chiriladigan bajarilmagan vazifa yo‘q');
      return;
    }
    setCarryConfirm(count);
  };

  const handleCarryOverTasks = () => {
    setCarryConfirm(0);
    const today = getTodayKey();
    const tomorrowKey = getTomorrowKey();
    const ids = stateRef.current.tasks
      .filter((t) => !t.completed && !t.isDaily && isTaskForToday(t, today))
      .map((t) => t.id);
    if (!ids.length) return;
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        ids.includes(t.id) ? { ...t, carriedOver: true, carriedOverFor: tomorrowKey } : t
      ),
    }));
    playSoftSuccess();
    showToast(`${ids.length} ta vazifa ertaga ko‘chirildi`);
  };

  /* ------------------------------ Namoz / xarajat ------------------------------ */

  // Kunning barcha namozlari ado etilganda — maxsus ohang va tilak (kuniga bir marta)
  const prayersDone = state.prayers.filter((p) => p.completed).length;
  const prevPrayersDoneRef = useRef(prayersDone);
  useEffect(() => {
    const prev = prevPrayersDoneRef.current;
    prevPrayersDoneRef.current = prayersDone;
    const total = state.prayers.length;
    if (!state.modules.prayers || !total || prayersDone < total || prev >= total) return;
    const key = 'mizan_prayers_celebrated_v1';
    const today = getTodayKey();
    try {
      if (localStorage.getItem(key) === today) return;
      localStorage.setItem(key, today);
    } catch {
      // ignore
    }
    setTimeout(() => playAllPrayersDone(), 350);
    setPrayersCelebrate(true);
  }, [prayersDone, state.prayers.length, state.modules.prayers]);

  const handleTogglePrayer = (id) => {
    const prayer = stateRef.current.prayers.find((p) => p.id === id);
    if (prayer && !prayer.completed) playSoftSuccess();
    setState((prev) => setPrayerDone(prev, id, !prayer?.completed));
    setAlerts((prev) => prev.filter((a) => !(a.refId === id && a.kind.startsWith('prayer'))));
  };

  const handleUpdatePrayer = (id, patch) => {
    setState((prev) => ({
      ...prev,
      prayers: prev.prayers.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const handleLogMinutes = useCallback((mins) => {
    setState((prev) => {
      const today = getTodayKey();
      const h = prev.history[today] || { tasksDone: 0, focusMinutes: 0, prayersDone: 0 };
      return {
        ...prev,
        focusMinutesTotal: prev.focusMinutesTotal + mins,
        history: { ...prev.history, [today]: { ...h, focusMinutes: (h.focusMinutes || 0) + mins } },
      };
    });
  }, []);

  /* ------------------------------ Sozlamalar ------------------------------ */

  /** Bitta tugma: ruxsat so'rash + ilova ichidagi eslatmalar + fon (push) bildirishnomalari */
  async function handleEnableNotifications() {
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result === 'granted') {
      setRemindersEnabled(true);
      playSoftSuccess();
      let background = false;
      if (pushSupported() && !(isIOS() && !isStandalone())) {
        setPushStatus('pending');
        try {
          const sub = await enablePush();
          background = Boolean(sub);
          setPushStatus(sub ? 'on' : 'error');
        } catch {
          setPushStatus('error');
        }
      }
      showToast(
        background
          ? 'Bildirishnomalar yoqildi 🔔 Ilova yopiq bo‘lsa ham keladi'
          : 'Bildirishnomalar yoqildi 🔔 Ilova ochiq bo‘lganda keladi'
      );
      return true;
    }
    if (result === 'denied') {
      showToast('Brauzer bildirishnomalarni bloklagan: manzil satridagi qulf belgisi → Bildirishnomalar → Ruxsat berish');
    } else if (result === 'unsupported') {
      showToast('Bu brauzer bildirishnomalarni qo‘llamaydi');
    } else {
      showToast('Brauzer so‘rovida “Ruxsat berish” ni bosing (manzil satridagi 🔔 belgisi)');
    }
    return false;
  }

  const handleToggleNotifications = async () => {
    if (remindersEnabled && permission === 'granted') {
      setRemindersEnabled(false);
      await disablePush().catch(() => {});
      setPushStatus('off');
      showToast('Bildirishnomalar o‘chirildi');
      return;
    }
    await handleEnableNotifications();
  };

  /** Server orqali 1 daqiqadan keyin keladigan sinov — ilovani yopib tekshirish uchun */
  const handleTestClosed = () => {
    const at = Date.now() + 70 * 1000;
    setState((prev) => ({
      ...prev,
      snoozes: [
        ...(prev.snoozes || []),
        {
          id: `test-closed:${at}`,
          at,
          kind: 'test',
          refId: 'test-closed',
          title: '🔔 Mizan: yopiq holat sinovi',
          body: 'Ajoyib! Ilova yopiq bo‘lsa ham bildirishnomalar keladi.',
          url: './',
          tag: 'mizan-test-closed',
        },
      ],
    }));
    showToast('1 daqiqadan so‘ng keladi. 5 soniya kuting va ilovani to‘liq yoping.');
  };

  const handleTestNotification = async () => {
    if (getPermission() === 'default') await handleEnableNotifications();
    const r = {
      id: `test-${Date.now()}`,
      at: Date.now(),
      kind: 'test',
      refId: 'test',
      title: '🔔 Mizan: sinov eslatmasi',
      body: 'Bildirishnomalar ishlayapti! Vazifa vaqti kelganda aynan shunday xabar keladi.',
      url: './',
      tag: 'mizan-test',
    };
    playTaskChime();
    const shown = await showSystemNotification(r);
    if (!shown) showToast('Tizim bildirishnomasi ko‘rsatilmadi — ruxsatni tekshiring');
  };

  const handleToggleModule = (id, on) => {
    setState((prev) => ({ ...prev, modules: { ...prev.modules, [id]: on } }));
    const meta = VIEW_META[id];
    showToast(on ? `“${meta.label}” yoqildi — menyuda paydo bo‘ldi` : `“${meta.label}” o‘chirildi`);
  };

  const startFocus = (task) => {
    primeFocusMusic(); // iPhone: ovoz faqat bosish paytida ochiladi
    setFocusTask(task);
  };

  const navigate = (id) => {
    setActiveView(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /* ------------------------------ Ko'rinish ------------------------------ */

  const todayKey = getTodayKey();
  const todayActiveCount = state.tasks.filter((t) => !t.completed && isTaskForToday(t, todayKey)).length;
  const badges = {
    tasks: todayActiveCount,
    prayers: state.modules.prayers ? state.prayers.filter((p) => !p.completed).length : 0,
  };
  const remindersOn = remindersEnabled && permission !== 'denied';

  const openNewTask = () => {
    setEditingTask(null);
    setModalOpen(true);
  };

  let content;
  if (view === 'tasks') {
    content = (
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_340px] gap-5 items-start">
        <div className="space-y-4 sm:space-y-5 min-w-0">
          <GreetingCard
            userName={state.userName}
            onUpdateName={(userName) => setState((prev) => ({ ...prev, userName }))}
            prayers={state.prayers}
            streak={streak}
            showPrayer={state.modules.prayers}
          />
          <TaskList
            tasks={state.tasks}
            onToggleTask={handleToggleTask}
            onDeleteTask={handleDeleteTask}
            onEditTask={(task) => {
              setEditingTask(task);
              setModalOpen(true);
            }}
            onAddTask={openNewTask}
            onQuickAddTask={handleQuickAddTask}
            onStartFocus={startFocus}
            onReorderTasks={handleReorderTasks}
            onCarryOverTasks={requestCarryOver}
            isDark={isDark}
          />
        </div>
        <aside className="hidden lg:block sticky top-6">
          <TodayPanel
            state={state}
            reminders={remindersOn ? reminders : []}
            remindersOn={remindersOn}
            onNavigate={navigate}
          />
        </aside>
      </div>
    );
  } else if (view === 'prayers') {
    content = (
      <div className="mx-auto max-w-2xl">
        <PrayerPanel
          prayers={state.prayers}
          sunrise={state.prayerCalendar?.days?.[getTodayKey()]?.quyosh}
          streak={prayerStreak(state.history, state.prayers)}
          ramadan={ramadan}
          syncError={syncError}
          preReminderMinutes={state.preReminderMinutes}
          onChangePreReminder={(mins) => setState((prev) => ({ ...prev, preReminderMinutes: mins }))}
          onTogglePrayer={handleTogglePrayer}
          onUpdatePrayer={handleUpdatePrayer}
          remindersEnabled={remindersOn}
          onToggleReminders={handleToggleNotifications}
          onTestReminder={handleTestNotification}
        />
      </div>
    );
  } else if (view === 'timeline') {
    content = (
      <TimelineView
        tasks={state.tasks}
        prayers={state.modules.prayers ? state.prayers : []}
        onToggleTask={handleToggleTask}
        onTogglePrayer={handleTogglePrayer}
        onStartFocus={startFocus}
      />
    );
  } else if (view === 'expenses') {
    content = (
      <ExpensesView
        expenses={state.expenses}
        cards={state.cards}
        budget={state.expenseBudget}
        userName={state.userName}
        onAdd={(item) => {
          // Kartadan to'langan bo'lsa — balansdan ayiramiz (balans kiritilgan bo'lsa)
          setState((prev) => ({
            ...prev,
            expenses: [item, ...prev.expenses],
            cards: adjustCardBalance(prev.cards, item.cardId, -item.amount),
          }));
          playSoftSuccess();
        }}
        onDelete={(id) =>
          setState((prev) => {
            const item = prev.expenses.find((e) => e.id === id);
            return {
              ...prev,
              expenses: prev.expenses.filter((e) => e.id !== id),
              cards: item ? adjustCardBalance(prev.cards, item.cardId, item.amount) : prev.cards,
            };
          })
        }
        onSaveCard={(card) => {
          setState((prev) => {
            const exists = prev.cards.some((c) => c.id === card.id);
            return {
              ...prev,
              cards: exists ? prev.cards.map((c) => (c.id === card.id ? card : c)) : [...prev.cards, card],
            };
          });
          playSoftSuccess();
          showToast('Karta saqlandi 💳');
        }}
        onDeleteCard={(id) => {
          setState((prev) => ({
            ...prev,
            cards: prev.cards.filter((c) => c.id !== id),
            expenses: prev.expenses.map((e) => (e.cardId === id ? { ...e, cardId: null } : e)),
          }));
          showToast('Karta o‘chirildi');
        }}
        bills={state.bills}
        focusKey={expenseFocusKey}
        onAddBill={(bill) => {
          setState((prev) => ({ ...prev, bills: [...prev.bills, bill] }));
          showToast(
            bill.lastPaid
              ? `“${bill.title}” qo‘shildi — keyingi oydan yoziladi`
              : `“${bill.title}” qo‘shildi — ${bill.day}-kuni yoziladi`
          );
        }}
        onDeleteBill={(id) => setState((prev) => ({ ...prev, bills: prev.bills.filter((b) => b.id !== id) }))}
        onSetBudget={(expenseBudget) => {
          setState((prev) => ({ ...prev, expenseBudget }));
          showToast(expenseBudget ? 'Oylik byudjet belgilandi 🎯' : 'Byudjet olib tashlandi');
        }}
      />
    );
  } else if (view === 'stats') {
    content = (
      <StatsView
        tasks={state.tasks}
        prayers={state.prayers}
        history={state.history}
        focusMinutesTotal={state.focusMinutesTotal}
        streak={streak}
        userName={state.userName}
        showPrayers={state.modules.prayers}
        showExpenses={state.modules.expenses}
        weekly={weekSummary(state)}
        prayerStreak={state.modules.prayers ? prayerStreak(state.history, state.prayers) : 0}
      />
    );
  } else {
    content = (
      <SettingsView
        views={views}
        onNavigate={navigate}
        modules={state.modules}
        onToggleModule={handleToggleModule}
        permission={permission}
        remindersEnabled={remindersEnabled}
        onToggleNotifications={handleToggleNotifications}
        onTestNotification={handleTestNotification}
        onTestClosed={handleTestClosed}
        pushStatus={pushStatus}
        digest={state.digest}
        onUpdateDigest={(patch) => setState((prev) => ({ ...prev, digest: { ...prev.digest, ...patch } }))}
        theme={state.theme}
        onSetTheme={(theme) => setState((prev) => ({ ...prev, theme }))}
        ramadanMode={state.ramadanMode}
        onSetRamadanMode={(ramadanMode) => setState((prev) => ({ ...prev, ramadanMode }))}
        showRamadan={state.modules.prayers}
        userName={state.userName}
        onUpdateName={(userName) => {
          setState((prev) => ({ ...prev, userName }));
          showToast('Saqlandi');
        }}
        cloudUser={cloudUser}
        syncStatus={syncStatus}
        onReplayOnboarding={() => setState((prev) => ({ ...prev, onboarded: false }))}
      />
    );
  }

  return (
    <div className="min-h-dvh overflow-x-hidden bg-slate-100 text-slate-900 dark:bg-[#070b14] dark:text-slate-100 transition-colors duration-300">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute top-1/3 -right-40 h-96 w-96 rounded-full bg-amber-500/10 blur-3xl" />
      </div>

      <Sidebar
        views={views}
        active={view}
        onNavigate={navigate}
        badges={badges}
        isDark={isDark}
        onToggleTheme={() => setState((prev) => ({ ...prev, theme: isDark ? 'light' : 'dark' }))}
        remindersOn={remindersOn}
        open={sidebarOpen}
        onToggle={toggleSidebar}
      />

      <div className={`relative transition-[padding] duration-300 ${sidebarOpen ? 'lg:pl-64' : 'lg:pl-0'}`}>
        <MobileHeader
          title={VIEW_META[view].label}
          remindersOn={remindersOn}
          onOpenSettings={() => navigate('settings')}
        />

        <main className="mx-auto max-w-6xl space-y-4 px-3 pt-3 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-5 lg:px-8 lg:pt-8 lg:pb-12">
          <h1 className={`hidden lg:block text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white transition-[padding] duration-300 ${sidebarOpen ? '' : 'pl-12'}`}>
            {VIEW_META[view].label}
          </h1>

          {remindersEnabled && (
            <NotificationPrompt permission={permission} onEnable={handleEnableNotifications} />
          )}

          <ReminderAlerts
            alerts={alerts}
            onDismiss={(id) => setAlerts((prev) => prev.filter((a) => a.id !== id))}
            onDone={(a) => {
              if (a.kind === 'task') handleToggleTask(a.refId);
              else if (a.kind.startsWith('prayer')) handleTogglePrayer(a.refId);
              else if (a.kind === 'wrap') handleCarryOverTasks();
              setAlerts((prev) => prev.filter((x) => x.id !== a.id));
            }}
            onSnooze={handleSnooze}
            onFocus={(a) => {
              const task = state.tasks.find((t) => t.id === a.refId);
              if (task) startFocus(task);
              setAlerts((prev) => prev.filter((x) => x.id !== a.id));
            }}
          />

          {content}
        </main>
      </div>

      {view === 'tasks' && !focusTask && (
        <button
          onClick={openNewTask}
          className={`lg:hidden fixed right-4 z-30 transition-all duration-300 ${navHidden ? 'bottom-[calc(1rem+env(safe-area-inset-bottom))]' : 'bottom-[calc(5rem+env(safe-area-inset-bottom))]'} flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500 text-slate-950 shadow-xl shadow-emerald-500/40 active:scale-95 cursor-pointer`}
          aria-label="Yangi vazifa"
        >
          <Plus className="h-7 w-7" />
        </button>
      )}

      <BottomNav views={views} active={view} onNavigate={navigate} badges={badges} hidden={navHidden && !focusTask} />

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


      <Toast key={toast?.key} toast={toast} onClose={closeToast} />
      {prayersCelebrate && <PrayersComplete onClose={closeCelebrate} />}
      <ConfirmDialog
        open={carryConfirm > 0}
        icon={<ArrowRightCircle className="h-6 w-6" />}
        title="Ertaga ko‘chirilsinmi?"
        message={`Bugungi ${carryConfirm} ta bajarilmagan vazifa ertangi kunga o‘tkaziladi.`}
        confirmLabel="Ko‘chirish"
        onConfirm={handleCarryOverTasks}
        onCancel={() => setCarryConfirm(0)}
      />

      {!state.onboarded && (
        <Onboarding
          initialName={state.userName}
          modules={state.modules}
          onToggleModule={(id, on) => setState((prev) => ({ ...prev, modules: { ...prev.modules, [id]: on } }))}
          permission={permission}
          onEnableNotifications={handleEnableNotifications}
          onFinish={(userName) => {
            setState((prev) => ({ ...prev, userName, onboarded: true }));
            playSoftSuccess();
            showToast(`Xush kelibsiz, ${userName}! 🎉`);
            window.scrollTo({ top: 0 });
          }}
        />
      )}
    </div>
  );
}

/* ------------------------------ Holat yordamchilari ------------------------------ */

function bumpHistory(prev, patch) {
  const today = getTodayKey();
  const h = prev.history[today] || { tasksDone: 0, focusMinutes: 0, prayersDone: 0 };
  return { ...prev.history, [today]: { ...h, ...patch(h) } };
}

function completeTaskInState(prev, id, done) {
  const task = prev.tasks.find((t) => t.id === id);
  if (!task || task.completed === done) return prev;
  return {
    ...prev,
    tasks: prev.tasks.map((t) =>
      t.id === id ? { ...t, completed: done, completedAt: done ? new Date().toISOString() : null } : t
    ),
    history: bumpHistory(prev, (h) => ({ tasksDone: Math.max(0, (h.tasksDone || 0) + (done ? 1 : -1)) })),
  };
}

function setPrayerDone(prev, id, done) {
  const prayers = prev.prayers.map((p) => (p.id === id ? { ...p, completed: done } : p));
  return {
    ...prev,
    prayers,
    history: bumpHistory(prev, () => ({ prayersDone: prayers.filter((p) => p.completed).length })),
  };
}

