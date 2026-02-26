import { useEffect, useMemo, useState } from "react";
import { Flame, Target, Trophy, CheckCircle2, AlertCircle, LayoutGrid } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

function getDateKey(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatStreakLabel(days) {
  if (!days) return "No streak";
  if (days === 1) return "1 day";
  return `${days} days`;
}

// Helper to get past 21 days for the mini-calendar
function getPastDays(numDays) {
  const days = [];
  const today = new Date();
  for (let i = numDays - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push({
      key: getDateKey(d),
      date: d,
      isWeekend: d.getDay() === 0 || d.getDay() === 6
    });
  }
  return days;
}

export function HabitsPage() {
  const [habits, setHabits] = useState([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [stats, setStats] = useState(null);

  const todayKey = useMemo(() => getDateKey(new Date()), []);
  const past21Days = useMemo(() => getPastDays(21), []);

  async function loadData() {
    const token = localStorage.getItem("lifeos_token");
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const [habitsRes, statsRes] = await Promise.all([
        fetch(`${API_BASE}/api/habits`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE}/api/habits/stats`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      
      const habitsData = await habitsRes.json();
      const statsData = await statsRes.json();
      
      if (!habitsRes.ok) throw new Error(habitsData.message || "Failed to load habits");
      
      setHabits(habitsData || []);
      if (statsRes.ok) setStats(statsData);
      
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    if (!name.trim()) return;
    const token = localStorage.getItem("lifeos_token");
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/habits`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to create habit");
      }
      setHabits((prev) => [...prev, data]);
      setName("");
      loadData(); // Reload stats
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleComplete(id) {
    const token = localStorage.getItem("lifeos_token");
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/habits/${id}/complete`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to update habit");
      }
      setHabits((prev) => prev.map((h) => (h._id === id ? data : h)));
      loadData(); // Reload stats
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id) {
    const token = localStorage.getItem("lifeos_token");
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/habits/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to delete habit");
      }
      setHabits((prev) => prev.filter((h) => h._id !== id));
      loadData(); // Reload stats
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4 md:space-y-6">
      
      {/* Header Form */}
      <div className="glass-card p-4 md:p-5 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="text-xs font-medium uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
              Habit Tracker
            </div>
            <div className="mt-1 text-sm text-slate-800 dark:text-slate-200 font-semibold md:text-xl">
              Build streaks and daily routines
            </div>
          </div>
          <form
            onSubmit={handleCreate}
            className="flex gap-2 text-xs text-slate-600 dark:text-slate-300 items-center w-full md:w-auto mt-2 md:mt-0"
          >
            <input
              className="h-10 w-full md:w-64 rounded-xl border border-slate-200 bg-white px-4 text-[13px] shadow-sm font-medium dark:border-slate-700/70 dark:bg-slate-900/70 dark:text-slate-200 focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all placeholder:text-slate-400"
              placeholder="e.g. Meditate for 10 mins"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <button
              type="submit"
              disabled={loading}
              className="h-10 shrink-0 rounded-xl bg-gradient-to-r from-emerald-500 to-sky-500 px-5 text-[13px] font-semibold text-white shadow-md hover:from-emerald-400 hover:to-sky-400 disabled:opacity-70 transition-colors"
            >
              Add Habit
            </button>
          </form>
        </div>
        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-50 px-4 py-3 text-sm text-rose-600 dark:bg-rose-900/20 dark:text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}
      </div>

      {/* Stats Header */}
      {stats && (
        <div className="grid gap-3 md:grid-cols-4 md:gap-4">
          <div className="glass-card p-4 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl flex flex-col justify-between">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 mb-2">
              <LayoutGrid className="w-4 h-4 text-sky-500" />
              Total Habits
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-slate-800 dark:text-slate-50">{stats.totalHabits}</span>
              <span className="text-[11px] font-medium text-slate-500 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                {stats.activeHabits} Active • {stats.pausedHabits} Paused
              </span>
            </div>
          </div>
          <div className="glass-card p-4 transition-all duration-200 border border-emerald-500/30 bg-emerald-50/50 dark:border-emerald-500/20 dark:bg-emerald-500/5 rounded-2xl flex flex-col justify-between">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.1em] text-emerald-700 dark:text-emerald-400 mb-2">
              <Target className="w-4 h-4 text-emerald-500" />
              30-Day Completion Rate
            </div>
            <div className="text-3xl font-bold text-emerald-800 dark:text-emerald-300">
              {stats.overallCompletionRate}%
            </div>
          </div>
          <div className="glass-card p-4 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl flex flex-col justify-between">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 mb-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              Longest Streak Ever
            </div>
            <div className="text-3xl font-bold text-slate-800 dark:text-slate-50">
              {stats.maxStreakOverall} <span className="text-sm font-normal text-slate-500">days</span>
            </div>
          </div>
          <div className="glass-card p-4 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl flex flex-col justify-between">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 mb-2">
              <Flame className="w-4 h-4 text-rose-500" />
              Action Needed
            </div>
            <div className="text-sm font-medium text-slate-800 dark:text-slate-200 mt-1">
              {stats.overallCompletionRate < 50 
                ? "Your habits need attention. Focus on just ONE core habit today."
                : "Great momentum! Keep knocking out your daily routines."}
            </div>
          </div>
        </div>
      )}

      {/* Habit Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {habits.map((habit) => {
          const completedDates = new Set(habit.completedDates || []);
          const habitStats = habit.stats || {};
          const todayDone = habitStats.todayCompleted;
          
          const missedToday = !todayDone && habitStats.currentStreak > 0 && !completedDates.has(todayKey);
          
          // Generate customized insights
          let insight = "Stay consistent to build a streak.";
          if (habitStats.currentStreak >= 7) insight = "Incredible 7+ day streak! You're building a solid habit.";
          else if (habitStats.currentStreak > 2) insight = "Good momentum, don't break the chain now.";
          else if (habitStats.completionRateLast30Days > 75) insight = "You miss rarely. Very stable baseline.";

          // Calculate weekend dropoff (simple logic)
          const weekendCompletions = past21Days.filter(d => d.isWeekend && completedDates.has(d.key)).length;
          const weekdayCompletions = past21Days.filter(d => !d.isWeekend && completedDates.has(d.key)).length;
          if (weekendCompletions === 0 && weekdayCompletions > 5) {
             insight = "You usually miss this on weekends. Try setting a reminder for Saturday!";
          }

          return (
            <div
              key={habit._id}
              className={`flex flex-col rounded-2xl border transition-all duration-300 p-5 ${
                todayDone 
                  ? "border-emerald-200/60 bg-emerald-50/40 dark:border-emerald-500/20 dark:bg-emerald-500/5"
                  : "border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 hover:shadow-md"
              } glass-card`}
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-slate-800 dark:text-slate-50 truncate">
                    {habit.name}
                  </h3>
                  <div className="mt-1 flex items-center gap-2 text-[11px] font-medium">
                    <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-500/20 px-2 py-0.5 rounded-full">
                      <Flame className="w-3 h-3" />
                      {formatStreakLabel(habitStats.currentStreak)}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      Top: {habitStats.longestStreak}
                    </span>
                  </div>
                </div>
                {todayDone ? (
                   <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
                     <CheckCircle2 className="h-5 w-5" />
                   </div>
                ) : (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleComplete(habit._id)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-slate-300 bg-white text-transparent hover:border-emerald-500 hover:text-emerald-500 transition-all dark:border-slate-600 dark:bg-slate-800 dark:hover:border-emerald-400 dark:hover:text-emerald-400 group shadow-sm"
                    title="Mark complete"
                  >
                    <CheckCircle2 className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                )}
              </div>

              {/* Mini Calendar (21 Days Heatmap style) */}
              <div className="mb-4">
                <div className="mb-1.5 flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                  <span>Past 3 weeks</span>
                  <span>{habitStats.completionRateLast30Days || 0}% avg</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {past21Days.map((d) => {
                    const isDone = completedDates.has(d.key);
                    return (
                      <div
                        key={d.key}
                        className={`h-4 w-4 md:h-5 md:w-5 rounded-[4px] border ${
                          isDone
                            ? "border-emerald-400 bg-emerald-400 dark:border-emerald-500 dark:bg-emerald-500 shadow-sm"
                            : "border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900"
                        } transition-colors`}
                        title={`${d.key}${isDone ? ' - Completed' : ''}`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Status and Actions footer */}
              <div className="mt-auto pt-3 border-t border-slate-200/60 dark:border-slate-800/50 flex flex-col gap-2">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                   {missedToday ? (
                      <span className="text-amber-500 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> Don't break the chain today!</span>
                   ) : (
                      <span>{insight}</span>
                   )}
                </div>
                
                <div className="flex justify-end mt-2">
                   <button
                     type="button"
                     onClick={() => {
                        if (confirm(`Delete habit "${habit.name}" and all its history?`)) handleDelete(habit._id);
                     }}
                     className="text-[10px] font-semibold text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity hover:underline"
                   >
                     Remove
                   </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      
      {!loading && habits.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white/50 dark:bg-slate-950/40 p-12 text-center flex flex-col items-center">
          <div className="h-16 w-16 mb-4 rounded-full bg-slate-100 dark:bg-slate-900 flex items-center justify-center">
             <Target className="w-8 h-8 text-slate-400" />
          </div>
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-2">No habits tracked yet</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mb-6">
            Start small. Add a simple daily habit like "Read 10 pages" or "Drink 2L water" to build momentum.
          </p>
          <button 
             onClick={() => document.querySelector('input[placeholder="e.g. Meditate for 10 mins"]')?.focus()}
             className="rounded-full bg-gradient-to-r from-emerald-500 to-sky-500 px-6 py-2.5 text-sm font-semibold text-white shadow-md hover:shadow-lg transition-all hover:-translate-y-0.5"
          >
             Create First Habit
          </button>
        </div>
      )}
    </div>
  );
}
