import { useEffect, useMemo, useState } from "react";
import { TrendingUp, TrendingDown, Target, Zap, CheckCircle2, AlertCircle } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  if (!h) return `${m}m`;
  if (!m) return `${h}h`;
  return `${h}h ${m}m`;
}

export function AnalyticsPage() {
  const [range, setRange] = useState("week");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const weeklyBars = data?.weekly?.bars || [];
  const monthlyPoints = data?.monthly?.points || [];
  const categories = data?.categories || [];
  const comparison = data?.comparison;
  const trends = data?.trends;
  const deepInsights = data?.deepInsights;
  const insights = data?.insights || [];

  const weeklyMax = useMemo(
    () => Math.max(1, ...weeklyBars.map((b) => b.minutes)),
    [weeklyBars]
  );

  const monthlyMax = useMemo(
    () => Math.max(1, ...monthlyPoints.map((p) => p.minutes)),
    [monthlyPoints]
  );

  const pieStyle = useMemo(() => {
    const total = categories.reduce((sum, c) => sum + c.minutes, 0);
    if (!total) {
      return {
        backgroundImage:
          "conic-gradient(rgb(148 163 184) 0deg, rgb(148 163 184) 360deg)",
      };
    }
    let currentDeg = 0;
    const segments = categories.slice(0, 5).map((c, idx) => {
      const pct = c.minutes / total;
      const nextDeg = currentDeg + pct * 360;
      const color =
        [
          "rgb(16 185 129)",   // emerald
          "rgb(56 189 248)",   // sky
          "rgb(244 114 182)",  // pink
          "rgb(249 115 22)",   // orange
          "rgb(94 234 212)",   // teal
        ][idx] || "rgb(148 163 184)";
      const seg = `${color} ${currentDeg}deg ${nextDeg}deg`;
      currentDeg = nextDeg;
      return seg;
    });
    if (currentDeg < 360) {
      segments.push(`rgb(30 64 175) ${currentDeg}deg 360deg`);
    }
    return { backgroundImage: `conic-gradient(${segments.join(", ")})` };
  }, [categories]);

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
          throw new Error(json.message || "Failed to load analytics");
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
      <div className="space-y-4 md:space-y-6 animate-pulse">
        <div className="glass-card p-4 md:p-5 h-32 bg-slate-200 dark:bg-slate-800/80 rounded-2xl" />
        <div className="grid gap-3 md:grid-cols-3 md:gap-4">
          <div className="glass-card p-4 md:p-5 h-48 bg-slate-200 dark:bg-slate-800/80 rounded-2xl" />
          <div className="glass-card p-4 md:p-5 h-48 bg-slate-200 dark:bg-slate-800/80 rounded-2xl" />
          <div className="glass-card p-4 md:p-5 h-48 bg-slate-200 dark:bg-slate-800/80 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header and Toggle */}
      <div className="glass-card p-4 md:p-5 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
              Deep Analytics
            </div>
            <div className="mt-1 text-sm text-slate-800 dark:text-slate-200 font-semibold md:text-xl">
              Understand your trends and focus patterns
            </div>
          </div>
          <div className="flex gap-2 text-xs">
            <select
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-[13px] shadow-sm font-medium dark:border-slate-700/70 dark:bg-slate-900/70 dark:text-slate-200 focus:ring-2 focus:ring-emerald-500/50 outline-none"
              value={range}
              onChange={(e) => setRange(e.target.value)}
            >
              <option value="week">Show: This week</option>
              <option value="month">Show: Last 30 days</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-50 text-rose-600 dark:bg-rose-900/20 px-4 py-3 text-sm dark:text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            {error}
          </div>
        )}
      </div>

      {/* Top Value Cards (Trends) */}
      {trends && (
        <div className="grid gap-3 md:grid-cols-4 md:gap-4">
          <div className="glass-card p-4 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl flex flex-col justify-between">
            <div className="text-xs font-medium uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 mb-2">Last 7 Days</div>
            <div className="text-2xl font-bold text-slate-800 dark:text-slate-50">
              {formatDuration(trends.last7DaysMinutes)}
            </div>
            {trends.trend7DayPct !== null && (
              <div className={`flex items-center gap-1 text-[11px] mt-2 font-medium ${trends.trend7DayPct >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                {trends.trend7DayPct >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {Math.abs(trends.trend7DayPct)}% from prior week
              </div>
            )}
          </div>
          <div className="glass-card p-4 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl flex flex-col justify-between">
            <div className="text-xs font-medium uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 mb-2">Last 14 Days</div>
            <div className="text-2xl font-bold text-slate-800 dark:text-slate-50">
              {formatDuration(trends.last14DaysMinutes)}
            </div>
          </div>
          <div className="glass-card p-4 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl flex flex-col justify-between">
            <div className="text-xs font-medium uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 mb-2">Last 30 Days</div>
            <div className="text-2xl font-bold text-slate-800 dark:text-slate-50">
              {formatDuration(trends.last30DaysMinutes)}
            </div>
          </div>
          <div className="glass-card p-4 border border-emerald-500/30 bg-emerald-50/50 dark:border-emerald-500/20 dark:bg-emerald-500/5 rounded-2xl flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <Zap className="w-16 h-16 text-emerald-500" />
            </div>
            <div className="text-xs font-medium uppercase tracking-[0.1em] text-emerald-700 dark:text-emerald-400 mb-2">Consistency Score</div>
            <div className="text-3xl font-bold text-emerald-800 dark:text-emerald-300">
              {deepInsights?.consistencyScore || 0}<span className="text-sm font-normal text-emerald-600 dark:text-emerald-500">/100</span>
            </div>
            <div className="text-[11px] mt-2 text-emerald-700/80 dark:text-emerald-400/80 font-medium">Higher score = stable habits</div>
          </div>
        </div>
      )}

      {/* Charts Row */}
      <div className="grid gap-3 md:grid-cols-3 md:gap-4">
        {/* Weekly Focus Bar Chart */}
        <div className="glass-card col-span-2 p-4 md:p-5 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl">
          <div className="flex justify-between items-center mb-4">
            <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Weekly focus distribution
            </div>
          </div>
          <div className="flex h-48 items-end gap-2 rounded-xl bg-slate-50 border border-slate-100 dark:border-slate-800/40 dark:bg-slate-900/40 p-3 pt-6">
            {weeklyBars.map((bar) => (
              <div key={bar.date} className="flex-1 flex flex-col items-center gap-2 group relative">
                {/* Tooltip on hover */}
                <div className="opacity-0 group-hover:opacity-100 absolute -top-8 bg-slate-800 text-white text-[10px] py-1 px-2 rounded pointer-events-none transition-opacity whitespace-nowrap z-10">
                  {formatDuration(bar.minutes)}
                </div>
                <div
                  className="w-full rounded-t-md bg-gradient-to-t from-emerald-500/30 to-emerald-400 dark:from-emerald-500/20 dark:to-emerald-400/80 transition-all duration-300 group-hover:opacity-80"
                  style={{ height: `${(bar.minutes / weeklyMax) * 100 || 4}%`, minHeight: '4px' }}
                />
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{bar.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Category Split Ring */}
        <div className="glass-card p-4 md:p-5 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl flex flex-col">
          <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-4">
            Category split
          </div>
          <div className="flex flex-col items-center gap-6 flex-1 justify-center">
            <div
              className="relative h-32 w-32 rounded-full border border-slate-200 dark:border-slate-700/60 shadow-inner"
              style={pieStyle}
            >
              <div className="absolute inset-4 rounded-full bg-slate-50 dark:bg-slate-950 flex items-center justify-center flex-col shadow-sm">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider">Top</span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate w-16 text-center">{categories[0]?.name || "None"}</span>
              </div>
            </div>
            <div className="w-full space-y-2 text-xs text-slate-600 dark:text-slate-300">
              {categories.slice(0, 4).map((c, idx) => {
                const colors = ["bg-emerald-500", "bg-sky-500", "bg-pink-400", "bg-orange-400", "bg-teal-400"];
                const dotColor = colors[idx] || "bg-slate-400";
                return (
                  <div key={c.name} className="flex items-center justify-between bg-white/50 dark:bg-slate-900/50 px-3 py-1.5 rounded-lg">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                      <span className="font-medium">{c.name}</span>
                    </div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {formatDuration(c.minutes || 0)}
                    </span>
                  </div>
                );
              })}
              {!categories.length && (
                <div className="text-slate-500 text-center py-2">
                  No data available yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3 md:gap-4">
        {/* Monthly Trend Area Chart */}
        <div className="glass-card col-span-2 p-4 md:p-5 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl">
          <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-4">
            30-Day Productivity Trend
          </div>
          <div className="h-48 rounded-xl bg-slate-50 border border-slate-100 dark:border-slate-800/40 dark:bg-slate-900/40 p-4 relative overflow-hidden">
            <svg viewBox="0 0 120 40" className="h-full w-full text-emerald-500 dark:text-emerald-400 drop-shadow-md" preserveAspectRatio="none">
              {monthlyPoints.length > 1 && (
                <>
                  <polyline
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={monthlyPoints
                      .map((p, idx) => {
                        const x = (idx / (monthlyPoints.length - 1)) * 120;
                        const y = 40 - (monthlyMax ? (p.minutes / monthlyMax) * 35 + 2 : 2);
                        return `${x},${y}`;
                      })
                      .join(" ")}
                  />
                  {/* Gentle gradient fill under the line */}
                  <polygon
                    fill="url(#trendGradient)"
                    points={`0,40 ${monthlyPoints.map((p, idx) => `${(idx / (monthlyPoints.length - 1)) * 120},${40 - (monthlyMax ? (p.minutes / monthlyMax) * 35 + 2 : 2)}`).join(" ")} 120,40`}
                  />
                  <defs>
                    <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="currentColor" stopOpacity="0.2" />
                      <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                </>
              )}
            </svg>
          </div>
        </div>

        {/* Deep Insights List */}
        <div className="glass-card p-4 md:p-5 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl flex flex-col">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200 mb-4">
            <Target className="w-4 h-4 text-emerald-500" />
            AI Insights
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto">
            {insights.length ? (
              insights.map((msg, idx) => (
                <div key={idx} className="flex gap-2.5 items-start p-3 rounded-xl bg-emerald-50/50 border border-emerald-100/50 dark:bg-emerald-500/5 dark:border-emerald-500/10 transition-transform hover:-translate-y-0.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                  <p className="text-[13px] leading-relaxed text-slate-700 dark:text-slate-300 font-medium">
                    {msg}
                  </p>
                </div>
              ))
            ) : (
              <div className="text-sm text-slate-500 dark:text-slate-400 text-center py-6">
                Log more activity to unlock AI-driven insights.
              </div>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
