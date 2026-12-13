import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';

if ('serviceWorker' in navigator) {
  // Yangi versiya chiqqanda (deploy) sahifa avtomatik yangilanadi
  let hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) window.location.reload();
    hadController = true;
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: 'none' })
      .then((reg) => {
        // Ilova qayta ochilganda yangilanishni tekshirish
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') reg.update().catch(() => {});
        });
      })
      .catch(() => {
        // Service Worker ro'yxatdan o'tmadi — ilova oddiy rejimda ishlaydi
      });
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Ochilish animatsiyasi: soat aylanib bo'lgach (kamida ~1.6 s) silliq yo'qoladi
const splash = document.getElementById('splash');
if (splash) {
  const MIN_MS = 1600;
  const hide = () => {
    splash.classList.add('out');
    setTimeout(() => splash.remove(), 500);
  };
  requestAnimationFrame(() => setTimeout(hide, Math.max(0, MIN_MS - performance.now())));
}
