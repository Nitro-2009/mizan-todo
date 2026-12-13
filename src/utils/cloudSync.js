import { supabase } from '../lib/supabase';
import { getTodayKey, normalizeState } from './storage';

/**
 * Foydalanuvchining bulutdagi (Supabase) holatini yuklab olish.
 * Eski kunga tegishli bo'lsa, kun almashuvi avtomatik qo'llanadi.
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

  return normalizeState(data.state, getTodayKey());
}

/** Foydalanuvchi holatini Supabase'ga saqlash (upsert) */
export async function saveCloudState(userId, state) {
  if (!supabase || !userId) return false;

  // To'liq karta raqami bulutga yuborilmaydi — faqat oxirgi 4 raqam
  const safeState = {
    ...state,
    cards: (state.cards || []).map(({ number: _number, ...card }) => card),
  };

  const { error } = await supabase.from('mizan_user_states').upsert(
    {
      user_id: userId,
      state: safeState,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );

  if (error) throw error;
  return true;
}
