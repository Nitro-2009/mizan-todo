import { createClient } from '@supabase/supabase-js';

// Ochiq (public) qiymatlar: istalgan hostingda (GitHub Pages, Netlify) build'da env bo'lmasa ham ishlashi uchun.
const DEFAULT_URL = 'https://cqwtxjulzzygtxgmtvkz.supabase.co';
const DEFAULT_KEY = 'sb_publishable_RGda35VAJPp5Jg21Z6Rd5Q_b3DlV8RW';

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || DEFAULT_URL;
export const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || DEFAULT_KEY;

export const isCloudConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isCloudConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
