import { supabase } from '../lib/supabase';
import { getTodayKey } from './storage';

/**
 * Foydalanuvchining bulutdagi (Supabase) holatini yuklab olish
 */
export async function fetchCloudState(userId) {
  if (!supabase || !userId) return null;

  const { data, error } = await supabase
    .from('mizan_user_states')
    .select('state, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  if (!data?.state) return null;

  const cloud = data.state;
  const today = getTodayKey();
  let prayers = Array.isArray(cloud.prayers) ? cloud.prayers : [];
  let tasks = Array.isArray(cloud.tasks) ? cloud.tasks : [];
  const history =
    cloud.history && typeof cloud.history === 'object' ? { ...cloud.history } : {};

  // Agar bulutdagi ma'lumot eski kunga tegishli bo'lsa, yangi kun uchun namoz va odatlarni yangilash
  if (cloud.lastPrayerDate && cloud.lastPrayerDate !== today && prayers.length === 5) {
    const prevPrayersDone = prayers.filter((p) => p.completed).length;
    const prevTasksDone = tasks.filter((t) => t.completed).length;
    const prevEntry = history[cloud.lastPrayerDate] || {
      tasksDone: 0,
      focusMinutes: 0,
      prayersDone: 0,
    };
    history[cloud.lastPrayerDate] = {
      ...prevEntry,
      prayersDone: Math.max(prevEntry.prayersDone || 0, prevPrayersDone),
      tasksDone: Math.max(prevEntry.tasksDone || 0, prevTasksDone),
    };
    prayers = prayers.map((p) => ({ ...p, completed: false }));
    tasks = tasks.map((t) => {
      const shouldClearCarry =
        t.carriedOver && (!t.carriedOverFor || today >= t.carriedOverFor);
      return {
        ...t,
        completed: t.isDaily ? false : t.completed,
        completedAt: t.isDaily ? null : t.completedAt,
        carriedOver: shouldClearCarry ? false : t.carriedOver,
        carriedOverFor: shouldClearCarry ? null : t.carriedOverFor,
      };
    });
  }

  return {
    ...cloud,
    prayers,
    tasks,
    history,
    lastPrayerDate: today,
  };
}

/**
 * Foydalanuvchi holatini Supabase'ga saqlash (upsert)
 */
export async function saveCloudState(userId, state) {
  if (!supabase || !userId) return false;

  const { error } = await supabase.from('mizan_user_states').upsert(
    {
      user_id: userId,
      state,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );

  if (error) throw error;
  return true;
}
