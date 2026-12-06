import { useState } from 'react';
import {
  BarChart3,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Flame,
  MoonStar,
  Share2,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { CATEGORIES, PRIORITIES } from '../data/defaults';
import { getLast7DaysStats } from '../utils/storage';

export default function StatsView({
  tasks,
  prayers,
  history,
  focusMinutesTotal,
  streak = 0,
  userName = '',
  onExportData,
  onImportData,
}) {
  const [selectedDay, setSelectedDay] = useState(null);
  const [copied, setCopied] = useState(false);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.completed).length;
  const completionRate = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const prayersDone = prayers.filter((p) => p.completed).length;

  const summaryText = `🌙 Mizan — Kunlik natijam${userName ? ` (${userName})` : ''}:
✅ Vazifalar: ${completedTasks}/${totalTasks} (${completionRate}%)
🕌 Namozlar: ${prayersDone}/5
⏱ Fokus vaqti: ${focusMinutesTotal} daqiqa
🔥 Seriya: ${streak} kun`;

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const telegramShareUrl = `https://t.me/share/url?url=${encodeURIComponent(
    typeof window !== 'undefined' ? window.location.origin : ''
  )}&text=${encodeURIComponent(summaryText)}`;

  const weekData = getLast7DaysStats(history, tasks, prayers);
  const maxTasksInWeek = Math.max(3, ...weekData.map((d) => d.tasksDone));

  const activeDay = selectedDay || weekData[weekData.length - 1];

  const categoryBreakdown = CATEGORIES.map((cat) => {
    const count = tasks.filter((t) => t.category === cat.id).length;
    const done = tasks.filter((t) => t.category === cat.id && t.completed).length;
    return { ...cat, count, done };
  }).filter((c) => c.count > 0);

  const priorityBreakdown = Object.values(PRIORITIES).map((p) => ({
    ...p,
    count: tasks.filter((t) => t.priority === p.id).length,
  }));

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        onImportData(parsed);
      } catch {
        alert("Noto'g'ri JSON fayl!");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Bajarilgan vazifalar
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="font-mono-num mt-2 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {completedTasks}
            <span className="text-sm font-normal text-slate-400">/{totalTasks}</span>
          </div>
          <div className="mt-1 text-[11px] text-emerald-500 font-semibold">
            {completionRate}% samaradorlik
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Fokus vaqti
            </span>
            <Flame className="h-4 w-4 text-orange-500" />
          </div>
          <div className="font-mono-num mt-2 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {focusMinutesTotal}
            <span className="text-sm font-normal text-slate-400"> daq</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            Jami fokus sessiyalari
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Bugungi namozlar
            </span>
            <MoonStar className="h-4 w-4 text-amber-500" />
          </div>
          <div className="font-mono-num mt-2 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {prayersDone}
            <span className="text-sm font-normal text-slate-400">/5</span>
          </div>
          <div className="mt-1 text-[11px] text-amber-500 font-semibold">
            {Math.round((prayersDone / 5) * 100)}% ado etildi
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Haftalik jami
            </span>
            <TrendingUp className="h-4 w-4 text-sky-500" />
          </div>
          <div className="font-mono-num mt-2 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {weekData.reduce((s, d) => s + d.tasksDone, 0)}
          </div>
          <div className="mt-1 text-[11px] text-orange-500 font-semibold">
            🔥 {streak} kunlik seriya
          </div>
        </div>
      </div>

      {/* 7-day Interactive Chart + Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-emerald-500" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                So‘nggi 7 kunlik faollik
              </h3>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Kunni bosing — batafsil ko‘ring
            </span>
          </div>

          <div className="mt-6 flex items-end justify-between gap-2 sm:gap-4 h-48 pt-4">
            {weekData.map((day) => {
              const heightPct = Math.max(8, Math.round((day.tasksDone / maxTasksInWeek) * 100));
              const isSelected = activeDay?.key === day.key;
              return (
                <button
                  key={day.key}
                  onClick={() => setSelectedDay(day)}
                  className="group flex flex-1 flex-col items-center gap-2 h-full justify-end cursor-pointer"
                >
                  <span className="font-mono-num text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {day.tasksDone}
                  </span>
                  <div className="w-full max-w-[44px] flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-xl transition-all duration-300 ${
                        isSelected
                          ? 'bg-gradient-to-t from-emerald-500 to-teal-300 shadow-lg shadow-emerald-500/30'
                          : 'bg-slate-200 dark:bg-slate-800 group-hover:bg-emerald-500/60'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span
                    className={`text-xs font-medium ${
                      isSelected
                        ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {day.label}
                  </span>
                </button>
              );
            })}
          </div>

          {activeDay && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 px-4 py-3 text-xs">
              <div className="font-semibold text-slate-900 dark:text-white">
                {activeDay.label} ({activeDay.key})
              </div>
              <div className="flex flex-wrap gap-4 text-slate-600 dark:text-slate-300">
                <span>
                  Vazifalar: <strong className="text-emerald-500">{activeDay.tasksDone}</strong>
                </span>
                <span>
                  Namozlar: <strong className="text-amber-500">{activeDay.prayersDone}/5</strong>
                </span>
                <span>
                  Fokus: <strong className="text-sky-500">{activeDay.focusMinutes} daq</strong>
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Categories & Priorities */}
        <div className="space-y-6">
          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
              Kategoriyalar bo‘yicha
            </h3>
            {categoryBreakdown.length === 0 ? (
              <p className="text-xs text-slate-400">Hali vazifalar yo‘q</p>
            ) : (
              <div className="space-y-3">
                {categoryBreakdown.map((cat) => {
                  const pct = Math.round((cat.count / Math.max(1, totalTasks)) * 100);
                  return (
                    <div key={cat.id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {cat.label}
                        </span>
                        <span className="font-mono-num text-slate-500 dark:text-slate-400">
                          {cat.done}/{cat.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, backgroundColor: cat.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-6 pt-5 border-t border-slate-200/70 dark:border-slate-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Muhimlilik taqsimoti
              </h4>
              <div className="grid grid-cols-3 gap-2">
                {priorityBreakdown.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 p-2.5 text-center"
                  >
                    <div className="font-mono-num text-lg font-bold text-slate-900 dark:text-white">
                      {p.count}
                    </div>
                    <div className="text-[11px] text-slate-500">{p.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Daily Summary Share Card */}
          <div className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-white/90 to-amber-500/10 dark:from-emerald-950/50 dark:via-slate-900/90 dark:to-amber-950/30 p-5 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Kun xulosasi (Ulashish)
              </h3>
              <Share2 className="h-4 w-4 text-emerald-500" />
            </div>
            <pre className="mt-3 whitespace-pre-wrap rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white/70 dark:bg-slate-950/60 p-3 text-xs font-sans text-slate-700 dark:text-slate-200 leading-relaxed">
              {summaryText}
            </pre>
            <div className="mt-3 flex gap-2">
              <button
                onClick={handleCopySummary}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500 hover:text-slate-950 transition cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Nusxalandi!' : 'Nusxalash'}
              </button>
              <a
                href={telegramShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2 text-xs font-bold text-white hover:bg-sky-400 transition"
              >
                <Share2 className="h-3.5 w-3.5" /> Telegram
              </a>
            </div>
          </div>

          {/* Backup / Restore */}
          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 p-5 shadow-xl">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Ma’lumotlarni saqlash
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Rejalaringizni JSON fayl sifatida yuklab oling yoki tiklang.
            </p>
            <div className="mt-3 flex gap-2">
              <button
                onClick={onExportData}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Eksport
              </button>
              <label className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer">
                <Upload className="h-3.5 w-3.5" /> Import
                <input
                  type="file"
                  accept="application/json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
