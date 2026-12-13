import { useCallback, useEffect, useState } from 'react';
import { isIOS, isStandalone } from '../utils/push';

const INSTALLED_KEY = 'mizan_installed_v1';

// beforeinstallprompt sahifa yuklanishi bilan (React ishga tushmasdan) kelishi mumkin —
// shuning uchun uni modul darajasida ushlab qolamiz.
let deferredPromptGlobal = null;
const listeners = new Set();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPromptGlobal = e;
    listeners.forEach((fn) => fn());
  });
  window.addEventListener('appinstalled', () => {
    deferredPromptGlobal = null;
    try {
      localStorage.setItem(INSTALLED_KEY, 'true');
    } catch {
      // ignore
    }
    listeners.forEach((fn) => fn());
  });
}

/**
 * iPhone/iPad'da qaysi brauzerdaligini aniqlash — "Bosh ekranga qo'shish" yo'li har birida boshqacha.
 * safari | chrome | edge | firefox | inapp (Instagram, Facebook, Telegram va h.k.)
 */
export function getIOSBrowser() {
  if (typeof navigator === 'undefined') return 'safari';
  const ua = navigator.userAgent;
  if (/FBAN|FBAV|Instagram|Line\/|Telegram|TikTok|musical_ly|Twitter|LinkedInApp|Snapchat|GSA\//i.test(ua)) return 'inapp';
  if (/CriOS/i.test(ua)) return 'chrome';
  if (/EdgiOS/i.test(ua)) return 'edge';
  if (/FxiOS/i.test(ua)) return 'firefox';
  if (!/Safari/i.test(ua)) return 'inapp'; // WKWebView (ilova ichidagi brauzer)
  return 'safari';
}

/**
 * Android'da brauzer: 'chrome' (bir bosishda o'rnatadi) | 'other' (Mi, Yandex, Opera, Telegram ichidagi va h.k.)
 * Android bo'lmasa — null.
 */
export function getAndroidBrowser() {
  if (typeof navigator === 'undefined') return null;
  const ua = navigator.userAgent;
  if (!/Android/i.test(ua)) return null;
  const notChrome =
    /; wv\)|YaBrowser|YaSearch|MiuiBrowser|XiaoMi|OPR\/|OPT\/|Opera|SamsungBrowser|EdgA|UCBrowser|HuaweiBrowser|HeyTapBrowser|VivoBrowser|DuckDuckGo|Firefox|FBAN|FBAV|Instagram|Telegram|GSA\//i;
  return /Chrome\/\d+/i.test(ua) && !notChrome.test(ua) ? 'chrome' : 'other';
}

/** Sahifani Android'dagi Chrome'da ochish (u yerda o'rnatish bir bosishda) */
export function openInChrome() {
  const u = new URL(window.location.href);
  u.hash = '';
  u.searchParams.set('install', '1');
  window.location.href = `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=com.android.chrome;end`;
}

/** Safari 26+ (iOS 26) — "Ulashish" tugmasi "•••" menyusi ichida */
export function getSafariMajor() {
  const m = typeof navigator !== 'undefined' && navigator.userAgent.match(/Version\/(\d+)/);
  return m ? Number(m[1]) : 0;
}

function readInstalledFlag() {
  try {
    return localStorage.getItem(INSTALLED_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Ilovani o'rnatish holati:
 * - canPrompt: brauzer bir bosishda o'rnatishni qo'llaydi (Chrome, Edge, Android, Samsung)
 * - installed: ilova o'rnatilgan / o'rnatilgan oynada ochilgan → tugma ko'rsatilmaydi
 * - platform: 'ios' | 'other' — qo'lda o'rnatish ko'rsatmasi uchun
 */
export function useInstallPrompt() {
  const [, force] = useState(0);
  const [standalone, setStandalone] = useState(() => isStandalone());

  useEffect(() => {
    const rerender = () => force((n) => n + 1);
    listeners.add(rerender);

    const mq = window.matchMedia('(display-mode: standalone)');
    const onChange = () => setStandalone(isStandalone());
    mq.addEventListener?.('change', onChange);

    // Chrome/Android: shu sayt allaqachon ilova sifatida o'rnatilganini aniqlash
    navigator.getInstalledRelatedApps?.()
      .then((apps) => {
        if (apps?.length) {
          localStorage.setItem(INSTALLED_KEY, 'true');
          rerender();
        }
      })
      .catch(() => {});

    return () => {
      listeners.delete(rerender);
      mq.removeEventListener?.('change', onChange);
    };
  }, []);

  // Agar brauzer yana o'rnatishni taklif qilsa, demak ilova o'chirib tashlangan
  if (deferredPromptGlobal && readInstalledFlag()) {
    try {
      localStorage.removeItem(INSTALLED_KEY);
    } catch {
      // ignore
    }
  }

  const installed = standalone || (!deferredPromptGlobal && readInstalledFlag());

  const promptInstall = useCallback(async () => {
    const prompt = deferredPromptGlobal;
    if (!prompt) return 'unavailable';
    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    deferredPromptGlobal = null;
    if (outcome === 'accepted') {
      try {
        localStorage.setItem(INSTALLED_KEY, 'true');
      } catch {
        // ignore
      }
    }
    force((n) => n + 1);
    return outcome;
  }, []);

  return {
    installed,
    standalone,
    canPrompt: Boolean(deferredPromptGlobal),
    platform: isIOS() ? 'ios' : 'other',
    promptInstall,
  };
}
