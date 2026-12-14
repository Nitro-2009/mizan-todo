import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Compass, MapPin, X } from 'lucide-react';
import { TASHKENT, qiblaBearing } from '../utils/insights';

/**
 * Qibla yo'nalishi: telefon kompasi bo'yicha aylanuvchi siferblat.
 * Joylashuv ruxsat berilsa — aniq, aks holda Toshkent bo'yicha.
 */
export default function QiblaModal({ onClose }) {
  const [pos, setPos] = useState(TASHKENT);
  const [placeLabel, setPlaceLabel] = useState('Toshkent (taxminiy)');
  const [heading, setHeading] = useState(null); // telefon qayerga qarab turibdi (shimoldan, gradus)
  const [needsTap, setNeedsTap] = useState(false); // iPhone: kompas ruxsati faqat bosish orqali so'raladi
  const [noSensor, setNoSensor] = useState(false);
  const alignedRef = useRef(false);

  const bearing = qiblaBearing(pos);

  // Joylashuv
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (p) => {
        setPos({ lat: p.coords.latitude, lon: p.coords.longitude });
        setPlaceLabel('Joylashuvingiz bo‘yicha');
      },
      () => {},
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60 * 60 * 1000 }
    );
  }, []);

  // Kompas
  useEffect(() => {
    let got = false;
    const onAbs = (e) => {
      if (e.alpha == null) return;
      got = true;
      setHeading((360 - e.alpha) % 360);
    };
    const onIOS = (e) => {
      if (e.webkitCompassHeading == null) return;
      got = true;
      setHeading(e.webkitCompassHeading);
    };
    // Android: deviceorientationabsolute; iPhone: webkitCompassHeading (ruxsatdan keyin keladi)
    window.addEventListener('deviceorientationabsolute', onAbs);
    window.addEventListener('deviceorientation', onIOS);
    const t = setTimeout(() => {
      if (got) return;
      if (typeof window.DeviceOrientationEvent?.requestPermission === 'function') setNeedsTap(true);
      else setNoSensor(true);
    }, 1500);
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('deviceorientationabsolute', onAbs);
      window.removeEventListener('deviceorientation', onIOS);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const askIOS = async () => {
    try {
      const res = await window.DeviceOrientationEvent.requestPermission();
      setNeedsTap(false);
      if (res !== 'granted') setNoSensor(true);
    } catch {
      setNoSensor(true);
    }
  };

  const dialRotate = heading == null ? 0 : -heading;
  const diff = heading == null ? null : ((bearing - heading + 540) % 360) - 180;
  const aligned = diff != null && Math.abs(diff) < 6;

  useEffect(() => {
    if (aligned && !alignedRef.current) {
      try {
        navigator.vibrate?.([20, 60, 20]);
      } catch {
        // ignore
      }
    }
    alignedRef.current = aligned;
  }, [aligned]);

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xl animate-[ob-up_.35s_ease-out]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Qibla yo‘nalishi"
      >
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Compass className="h-5 w-5 text-emerald-500" /> Qibla
          </h3>
          <button onClick={onClose} className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer" aria-label="Yopish">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative mx-auto mt-4 aspect-square w-64 max-w-full">
          {/* Telefon yo'nalishi belgisi (tepada) */}
          <div className={`absolute left-1/2 -top-1 z-10 h-0 w-0 -translate-x-1/2 border-x-[9px] border-t-[14px] border-x-transparent ${aligned ? 'border-t-emerald-500' : 'border-t-slate-400'}`} />
          <div
            className={`absolute inset-0 rounded-full border-2 transition-colors ${aligned ? 'border-emerald-500 shadow-[0_0_40px_-5px_rgba(16,185,129,.6)]' : 'border-slate-200 dark:border-slate-700'}`}
            style={{ transform: `rotate(${dialRotate}deg)`, transition: 'transform .25s linear' }}
          >
            <svg viewBox="0 0 200 200" className="h-full w-full">
              {Array.from({ length: 72 }, (_, i) => (
                <line
                  key={i}
                  x1="100"
                  y1="6"
                  x2="100"
                  y2={i % 18 === 0 ? 18 : i % 2 ? 10 : 13}
                  className="stroke-slate-300 dark:stroke-slate-600"
                  strokeWidth={i % 18 === 0 ? 2 : 1}
                  transform={`rotate(${i * 5} 100 100)`}
                />
              ))}
              {[
                ['N', 0, 'fill-rose-500'],
                ['E', 90, 'fill-slate-400'],
                ['S', 180, 'fill-slate-400'],
                ['W', 270, 'fill-slate-400'],
              ].map(([l, a, c]) => (
                <text key={l} x="100" y="32" textAnchor="middle" className={`text-[12px] font-bold ${c}`} transform={`rotate(${a} 100 100)`}>
                  {l}
                </text>
              ))}
              {/* Qibla strelkasi */}
              <g transform={`rotate(${bearing} 100 100)`}>
                <line x1="100" y1="100" x2="100" y2="44" stroke="#10b981" strokeWidth="4" strokeLinecap="round" />
                <polygon points="100,34 92,50 108,50" fill="#10b981" />
                <g transform="translate(100 26)">
                  <rect x="-8" y="-8" width="16" height="16" rx="2" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.5" />
                  <line x1="-8" x2="8" y1="-3" y2="-3" stroke="#fbbf24" strokeWidth="1.5" />
                </g>
              </g>
              <circle cx="100" cy="100" r="5" fill="#fbbf24" />
            </svg>
          </div>
        </div>

        <div className="mt-4 text-center">
          <div className="font-mono-num text-2xl font-bold text-slate-900 dark:text-white">{Math.round(bearing)}°</div>
          <div className="mt-0.5 flex items-center justify-center gap-1 text-xs text-slate-500 dark:text-slate-400">
            <MapPin className="h-3.5 w-3.5" /> {placeLabel}
          </div>
          <p className={`mt-3 text-sm font-semibold ${aligned ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-300'}`}>
            {needsTap
              ? 'Kompasni yoqish uchun pastdagi tugmani bosing'
              : heading == null
              ? noSensor
                ? 'Kompas topilmadi: telefonni shimolga (N) qarating — yashil strelka qiblani ko‘rsatadi'
                : 'Telefonni tekis ushlang…'
              : aligned
              ? '✅ Qibla tomonga qaradingiz'
              : `Telefonni ${diff > 0 ? 'o‘ngga' : 'chapga'} ${Math.round(Math.abs(diff))}° buring`}
          </p>
          {needsTap && (
            <button onClick={askIOS} className="mt-3 rounded-2xl bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950 cursor-pointer">
              Kompasni yoqish
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
