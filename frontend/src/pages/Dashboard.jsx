import { useEffect, useMemo, useState } from "react";
import { Activity, Flame, TrendingUp, Lightbulb, Zap, Target, History, RefreshCcw } from "lucide-react";
import { Link } from "react-router-dom";
import { useFocus } from "../contexts/FocusContext";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  if (!h) return `${m}m`;
  if (!m) return `${h}h`;
  return `${h}h ${m}m`;
}

function timeAgo(iso) {
  const d = new Date(iso);
  const diffMs = Date.now() - d.getTime();
  const diffMin = Math.floor(diffMs / (1000 * 60));
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}h ago`;
  const diffD = Math.floor(diffH / 24);
  return `${diffD}d ago`;
}

export function DashboardPage() {
  const { focusMode } = useFocus();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const weeklyBars = data?.weekly?.bars || [];
  const thisWeekMinutes = data?.weekly?.totalMinutes || 0;
  const monthlyPoints = data?.monthly?.points || [];
  const recentActivities = data?.recentActivities || [];
  const categories = data?.categories || [];
  const deepInsights = data?.deepInsights || {};
  const comparison = data?.comparison || {};
  
  const focusMinutes = deepInsights.focusMinutes || 0;
  const nonFocusMinutes = deepInsights.nonFocusMinutes || 0;
  const totalCategorized = focusMinutes + nonFocusMinutes;

  const topCategory = categories[0]
    ? {
        name: categories[0].name,
        minutes: categories[0].minutes || 0,
      }
    : null;

  const todayStats = useMemo(() => {
    if (!monthlyPoints.length) {
      return { todayMinutes: 0, yesterdayMinutes: 0, deltaPct: null };
    }
    const lastIdx = monthlyPoints.length - 1;
    const todayPoint = monthlyPoints[lastIdx];
    const yesterdayPoint = monthlyPoints[lastIdx - 1] || null;
    const todayMinutes = todayPoint?.minutes || 0;
    const yesterdayMinutes = yesterdayPoint?.minutes || 0;
    let deltaPct = null;
    if (yesterdayMinutes > 0) {
      deltaPct = Math.round(
        ((todayMinutes - yesterdayMinutes) / yesterdayMinutes) * 100
      );
    }
    return { todayMinutes, yesterdayMinutes, deltaPct };
  }, [monthlyPoints]);

  const productivityScore = useMemo(() => {
    if (data && typeof data.productivityScore === "number") {
      return data.productivityScore;
    }
    const target = 7 * 8 * 60;
    return target
      ? Math.min(100, Math.round((thisWeekMinutes / target) * 100))
      : 0;
  }, [data, thisWeekMinutes]);

  const todayLabel = useMemo(
    () =>
      new Date().toLocaleDateString(undefined, {
        weekday: "long",
        month: "short",
        day: "numeric",
      }),
    []
  );

  useEffect(() => {
    async function load() {
      const token = localStorage.getItem("lifeos_token");
      if (!token) return;
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`${API_BASE}/api/analytics/overview`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.message || "Failed to load dashboard stats");
        }
        setData(json);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading && !data) {
    return (
      <div className="space-y-4 md:space-y-6 flex items-center justify-center h-[50vh]">
        <div className="animate-spin text-emerald-500">
          <RefreshCcw className="w-8 h-8" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header Area */}
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${focusMode ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300" : "border-emerald-200/60 bg-emerald-50/80 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200"}`}>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Mission Control
          </div>
          <h1 className="mt-2 text-xl font-semibold tracking-tight text-slate-800 dark:text-slate-50 md:text-2xl">
            Hi there, here&apos;s your daily command center
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {todayLabel} • Live data stream from tracked activities.
          </p>
        </div>
      </div>

      {error && (
        <div className="glass-card p-3 text-[11px] text-rose-500 dark:text-rose-100 border border-rose-500/30 bg-rose-50 dark:bg-rose-500/10">
          {error}
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <div className="glass-card p-4 transition-all duration-200 hover:-translate-y-0.5 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl flex flex-col justify-between">
          <div className="text-[10px] md:text-xs font-medium uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 mb-2">Today</div>
          <div className="text-xl md:text-2xl font-bold text-slate-800 dark:text-slate-50">
            {todayStats.todayMinutes > 0 ? formatDuration(todayStats.todayMinutes) : "0m"}
          </div>
        </div>
        <div className="glass-card p-4 transition-all duration-200 hover:-translate-y-0.5 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl flex flex-col justify-between">
          <div className="text-[10px] md:text-xs font-medium uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 mb-2">Yesterday</div>
          <div className="text-xl md:text-2xl font-bold text-slate-800 dark:text-slate-50">
            {todayStats.yesterdayMinutes > 0 ? formatDuration(todayStats.yesterdayMinutes) : "0m"}
          </div>
        </div>
        <div className="glass-card p-4 transition-all duration-200 hover:-translate-y-0.5 border border-emerald-500/30 bg-emerald-50/50 dark:border-emerald-500/20 dark:bg-emerald-500/5 rounded-2xl flex flex-col justify-between text-emerald-800 dark:text-emerald-300">
          <div className="text-[10px] md:text-xs font-medium uppercase tracking-[0.1em] mb-2 opacity-80">This Week</div>
          <div className="text-xl md:text-2xl font-bold">
            {thisWeekMinutes > 0 ? formatDuration(thisWeekMinutes) : "0m"}
          </div>
        </div>
        <div className="glass-card p-4 transition-all duration-200 hover:-translate-y-0.5 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl flex flex-col justify-between">
          <div className="text-[10px] md:text-xs font-medium uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 mb-2">Last Week</div>
          <div className="text-xl md:text-2xl font-bold text-slate-800 dark:text-slate-50">
            {comparison.lastWeekMinutes > 0 ? formatDuration(comparison.lastWeekMinutes) : "0m"}
          </div>
        </div>
      </div>

      <div className={`grid gap-3 md:grid-cols-3 md:gap-4 transition-opacity duration-300 ${focusMode ? "opacity-30 hover:opacity-100" : ""}`}>
        {/* Productivity Score & Explanation */}
        <div className="glass-card col-span-1 p-4 md:p-5 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="text-xs font-medium uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
              Productivity Score
            </div>
            <Zap className={`w-4 h-4 ${productivityScore >= 80 ? 'text-amber-500' : 'text-slate-400'}`} />
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-3xl font-bold text-slate-800 dark:text-slate-50">
              {productivityScore}
            </span>
            <span className="text-sm font-medium text-slate-400 dark:text-slate-500">/ 100</span>
          </div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400 space-y-2 mt-4">
            <p><strong>Why this score?</strong> Your weekly target is 56 hours (8h/day). You are currently at {formatDuration(thisWeekMinutes)}.</p>
            {comparison.deltaPct !== null && (
               <p className={comparison.deltaPct >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
                 This is {Math.abs(comparison.deltaPct)}% {comparison.deltaPct >= 0 ? "more" : "less"} productive than this time last week.
               </p>
            )}
            <p>Keep logging deep work sessions to increase this metric.</p>
          </div>
        </div>

        {/* Focus vs Distraction / Deep categories */}
        <div className="glass-card col-span-2 p-4 md:p-5 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="text-xs font-medium uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
              Focus vs Non-Focus Time
            </div>
            <Target className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="flex flex-col justify-center flex-1 w-full gap-4">
            {totalCategorized > 0 ? (
              <>
                <div className="w-full h-8 flex rounded-full overflow-hidden shadow-inner bg-slate-100 dark:bg-slate-900">
                  <div 
                    className="h-full bg-emerald-400 dark:bg-emerald-500 transition-all duration-500 flex items-center justify-center text-[10px] font-bold text-emerald-900"
                    style={{ width: `${(focusMinutes / totalCategorized) * 100}%` }}
                  >
                    {Math.round((focusMinutes / totalCategorized) * 100)}%
                  </div>
                  <div 
                    className="h-full bg-slate-300 dark:bg-slate-700 transition-all duration-500 flex items-center justify-center text-[10px] font-bold text-slate-700 dark:text-slate-300"
                    style={{ width: `${(nonFocusMinutes / totalCategorized) * 100}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-xs font-medium px-2">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                    <span className="w-3 h-3 rounded-full bg-emerald-400 dark:bg-emerald-500" />
                    Focus: {formatDuration(focusMinutes)} (Work, Study)
                  </div>
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                    <span className="w-3 h-3 rounded-full bg-slate-300 dark:bg-slate-700" />
                    Other: {formatDuration(nonFocusMinutes)} (Admin, Breaks)
                  </div>
                </div>
              </>
            ) : (
               <div className="text-center text-xs text-slate-500 py-8">No categorized time to display focus split.</div>
            )}
            
            {/* Category Percentages */}
            <div className="flex gap-2 mt-2">
              {categories.slice(0, 4).map(c => (
                <div key={c.name} className="flex-1 bg-slate-50 dark:bg-slate-900/50 p-2 rounded-xl text-center border border-slate-100 dark:border-slate-800">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 mb-1 truncate">{c.name}</div>
                  <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {totalCategorized ? Math.round((c.minutes / totalCategorized) * 100) : 0}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className={`grid gap-3 md:grid-cols-3 md:gap-4 transition-opacity duration-300 ${focusMode ? "opacity-30 hover:opacity-100" : ""}`}>
        {/* Weekly Heat Summary */}
        <div className="glass-card col-span-2 p-4 md:p-5 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl">
          <div className="text-xs font-medium uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 mb-4">
            Weekly Heat Summary
          </div>
          <div className="flex justify-between items-end h-32 gap-1 md:gap-2">
            {weeklyBars.map((bar) => {
              const max = weeklyBars.reduce((acc, b) => Math.max(acc, b.minutes || 0), 1) || 1;
              const height = ((bar.minutes || 0) / max) * 100 || 5;
              return (
                <div key={bar.date} className="flex flex-1 flex-col items-center gap-2 group relative">
                   <div className="opacity-0 group-hover:opacity-100 absolute -top-8 bg-slate-800 text-white text-[10px] py-1 px-2 rounded pointer-events-none transition-opacity whitespace-nowrap z-10">
                    {formatDuration(bar.minutes)}
                  </div>
                  <div
                    className={`w-full max-w-[40px] rounded-t-lg transition-all duration-300 ${bar.minutes > 0 ? 'bg-emerald-500/80 dark:bg-emerald-500/60' : 'bg-slate-200 dark:bg-slate-800/50'}`}
                    style={{ height: `${height}%`, minHeight: '8px' }}
                  />
                  <span className="text-[11px] font-medium text-slate-500">{bar.label}</span>
                </div>
              );
            })}
          </div>
          {!weeklyBars.reduce((a, b) => a + b.minutes, 0) && (
            <div className="text-center text-xs text-slate-500 mt-2">Log activity to light up your heatmap.</div>
          )}
        </div>

        {/* Suggestions Panel */}
        <div className="glass-card p-4 md:p-5 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl flex flex-col">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 mb-4">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            Suggestions
          </div>
          <div className="flex-1 space-y-3 bg-amber-50/50 dark:bg-amber-500/5 p-4 rounded-xl border border-amber-100/50 dark:border-amber-500/10">
            {thisWeekMinutes === 0 ? (
               <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">Your schedule is wide open today. Start by planning out a 25-minute Pomodoro session to get momentum going.</p>
            ) : productivityScore < 30 ? (
               <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">You are off to a slow start this week. Consider blocking out 2 hours of Deep Work tomorrow morning before checking emails.</p>
            ) : topCategory ? (
               <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">You've established a great rhythm in <strong>{topCategory.name}</strong>. Try allocating 30 mins to other neglected categories like Health or Study to maintain balance.</p>
            ) : (
               <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">Keep tracking your sessions! The more data LifeOS has, the better suggestions it can provide for optimizing your daytime routine.</p>
            )}
            
            <Link to="/pomodoro" className="mt-4 block text-center w-full rounded-full bg-amber-100 dark:bg-amber-500/20 px-3 py-2 text-xs font-bold text-amber-700 dark:text-amber-400 hover:bg-amber-200 dark:hover:bg-amber-500/30 transition-colors">Launch Pomodoro</Link>
          </div>
        </div>
      </div>

      <div className={`glass-card p-4 md:p-5 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl ${focusMode ? "opacity-30 hover:opacity-100" : ""}`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
             <History className="w-4 h-4 text-slate-400" />
             <div className="text-xs font-medium uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
               Recent activities
             </div>
          </div>
          <Link to="/activities" className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline">View All</Link>
        </div>
        
        {/* Table View replacing simple list */}
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="pb-2 font-medium w-1/2">Task</th>
                <th className="pb-2 font-medium">Category</th>
                <th className="pb-2 font-medium">Time Logged</th>
                <th className="pb-2 font-medium text-right">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {recentActivities.map((a) => (
                <tr key={a.id} className="text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                  <td className="py-2.5 font-medium pr-4">{a.title}</td>
                  <td className="py-2.5">
                    <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md text-[10px] text-slate-600 dark:text-slate-300">
                      {a.category || "General"}
                    </span>
                  </td>
                  <td className="py-2.5 text-slate-500">{timeAgo(a.startedAt)}</td>
                  <td className="py-2.5 text-right font-semibold">{formatDuration(a.durationMinutes || 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!recentActivities.length && !loading && (
            <div className="py-8 text-[11px] text-slate-500 text-center flex flex-col items-center gap-2 bg-slate-50/50 dark:bg-slate-900/30 rounded-xl mt-2 border border-dashed border-slate-200 dark:border-slate-800">
              <p>No activity yet. Your schedule requires input.</p>
              <Link to="/activities" className="mt-2 rounded-full border border-slate-300 dark:border-slate-700 px-5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-700 dark:text-slate-200 font-medium shadow-sm bg-white dark:bg-slate-950">Add Manual Activity</Link>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
