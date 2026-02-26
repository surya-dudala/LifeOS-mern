import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Target, AlertTriangle, PlayCircle, TrendingUp } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

export function GoalsPage() {
  const [goals, setGoals] = useState([]);
  const [stats, setStats] = useState(null);
  const [title, setTitle] = useState("");
  const [type, setType] = useState("weekly");
  const [category, setCategory] = useState("Work");
  const [targetMinutes, setTargetMinutes] = useState(300);
  const [notes, setNotes] = useState("");
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadData = async () => {
    const token = localStorage.getItem("lifeos_token");
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const [goalsRes, statsRes] = await Promise.all([
        fetch(`${API_BASE}/api/goals`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE}/api/goals/stats`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      const goalsData = await goalsRes.json();
      const statsData = await statsRes.json();

      if (!goalsRes.ok) throw new Error(goalsData.message || "Failed to load goals");
      setGoals(goalsData || []);
      
      if (statsRes.ok) setStats(statsData);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    const token = localStorage.getItem("lifeos_token");
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/goals`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: title.trim(),
          type,
          category: category.trim() || "General",
          targetMinutes: Number(targetMinutes) || 0,
          notes: notes.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error("Failed to create goal");
      
      setTitle("");
      setNotes("");
      loadData(); // Re-fetch all to get updated stats
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleArchive(id) {
    const token = localStorage.getItem("lifeos_token");
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/goals/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ archived: true }),
      });
      if (!res.ok) throw new Error("Failed to archive goal");
      loadData();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  // intelligent recommendations based on progress
  function getRecommendation(g, progressPct) {
     if (progressPct >= 100) return "Goal achieved! Consider raising the target next time.";
     if (progressPct === 0) return "You haven't started yet. Schedule a 30m block today!";
     if (progressPct < 50 && g.type === "weekly" && new Date().getDay() > 4) return "You're falling behind for the week. Time for a deep work sprint.";
     if (progressPct >= 80) return "Almost there! One more session should do it.";
     return "On track. Keep logging consistent sessions.";
  }

  return (
    <div className="space-y-4 md:space-y-6">
      
      {/* Header and Add Form */}
      <div className="glass-card p-4 md:p-5 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-3xl">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
               <Target className="w-4 h-4 text-emerald-500" />
               Goal Tracker
            </div>
            <div className="mt-1 text-sm text-slate-800 dark:text-slate-200 font-semibold md:text-xl">
               Set and crush your targets
            </div>
          </div>
          <form
            onSubmit={handleCreate}
            className="flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300 md:items-center mt-3 md:mt-0"
          >
            <input
              className="h-9 w-full md:w-48 rounded-xl border border-slate-200 bg-white px-3 text-[13px] shadow-sm font-medium dark:border-slate-700/70 dark:bg-slate-900/70 dark:text-slate-200 focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all placeholder:text-slate-400"
              placeholder="e.g. Master React"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <div className="flex gap-2 w-full md:w-auto">
               <select
                 className="h-9 w-full md:w-auto rounded-xl border border-slate-200 bg-white px-3 text-[13px] shadow-sm font-medium dark:border-slate-700/70 dark:bg-slate-900/70 dark:text-slate-200 focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all"
                 value={type}
                 onChange={(e) => setType(e.target.value)}
               >
                 <option value="weekly">Weekly</option>
                 <option value="monthly">Monthly</option>
               </select>
               <input
                 className="h-9 w-full md:w-32 rounded-xl border border-slate-200 bg-white px-3 text-[13px] shadow-sm font-medium dark:border-slate-700/70 dark:bg-slate-900/70 dark:text-slate-200 focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all placeholder:text-slate-400"
                 placeholder="Category"
                 value={category}
                 onChange={(e) => setCategory(e.target.value)}
               />
               <input
                 type="number"
                 min={1}
                 className="h-9 w-full md:w-28 rounded-xl border border-slate-200 bg-white px-3 text-[13px] shadow-sm font-medium dark:border-slate-700/70 dark:bg-slate-900/70 dark:text-slate-200 focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all placeholder:text-slate-400"
                 placeholder="Minutes"
                 value={targetMinutes}
                 onChange={(e) => setTargetMinutes(e.target.value)}
                 required
               />
               <button
                 type="submit"
                 disabled={loading}
                 className="h-9 shrink-0 md:w-auto rounded-xl bg-gradient-to-r from-emerald-500 to-sky-500 px-5 text-[13px] font-semibold text-white shadow-md hover:from-emerald-400 hover:to-sky-400 transition-colors disabled:opacity-70"
               >
                 Add Goal
               </button>
            </div>
          </form>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-50 px-4 py-3 text-[13px] text-rose-600 dark:bg-rose-900/20 dark:text-rose-200">
           <AlertTriangle className="w-4 h-4 shrink-0" />
           <p>{error}</p>
        </div>
      )}

      {/* Analytics Panel */}
      {stats && stats.total > 0 && (
         <div className="grid gap-3 md:grid-cols-4 md:gap-4">
            <div className="glass-card p-4 md:p-5 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-3xl flex flex-col justify-between">
               <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 mb-2">
                 <Target className="w-4 h-4 text-sky-500" />
                 Active Goals
               </div>
               <div className="text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-50">{stats.total}</div>
            </div>
            <div className="glass-card p-4 md:p-5 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-3xl flex flex-col justify-between">
               <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 mb-2">
                 <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                 Completed
               </div>
               <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-50">{stats.completed}</span>
                  <span className="text-xs font-medium text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">/{stats.total}</span>
               </div>
            </div>
            <div className="glass-card p-4 md:p-5 transition-all duration-200 border border-emerald-500/30 bg-emerald-50/50 dark:border-emerald-500/20 dark:bg-emerald-500/5 rounded-3xl flex flex-col justify-between">
               <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.1em] text-emerald-700 dark:text-emerald-400 mb-2">
                 <TrendingUp className="w-4 h-4 text-emerald-500" />
                 Success Rate
               </div>
               <div className="text-3xl font-bold tracking-tight text-emerald-800 dark:text-emerald-300">{stats.successRate}%</div>
            </div>
            <div className="glass-card p-4 md:p-5 transition-all duration-200 border border-amber-500/30 bg-amber-50/50 dark:border-amber-500/20 dark:bg-amber-500/5 rounded-3xl flex flex-col justify-between">
               <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.1em] text-amber-700 dark:text-amber-400 mb-2">
                 <PlayCircle className="w-4 h-4 text-amber-500" />
                 In Progress
               </div>
               <div className="text-3xl font-bold tracking-tight text-amber-800 dark:text-amber-300">{stats.inProgress}</div>
            </div>
         </div>
      )}

      {/* Goals Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {goals.map((g) => {
          const goalStats = g.stats || {};
          const progress = goalStats.progressPct ?? 0;
          const isCompleted = progress >= 100;
          const plannedLabel = g.type === "weekly" ? "This week" : "This month";
          const recommendation = getRecommendation(g, progress);
          
          return (
            <div
              key={g._id}
              className={`flex flex-col relative rounded-3xl border p-5 md:p-6 transition-all duration-300 glass-card
                 ${isCompleted 
                    ? "border-emerald-200/60 bg-emerald-50/40 dark:border-emerald-500/20 dark:bg-emerald-500/5" 
                    : "border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 hover:shadow-md"
                 }`}
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-slate-800 dark:text-slate-50 leading-tight">
                    {g.title}
                  </h3>
                  <div className="mt-1.5 flex items-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <span>{plannedLabel}</span>
                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                    <span>{g.category || "General"}</span>
                  </div>
                </div>
                {isCompleted ? (
                   <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                     <CheckCircle2 className="h-5 w-5" />
                   </div>
                ) : (
                   <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400">
                     <Clock className="h-4 w-4" />
                   </div>
                )}
              </div>

              {/* Progress Bar Area */}
              <div className="my-2">
                 <div className="flex items-end justify-between mb-2">
                    <div className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
                       {progress}%
                    </div>
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                       {goalStats.actualMinutes || 0} / {g.targetMinutes} min
                    </div>
                 </div>
                 <div className="h-2.5 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-800 shadow-inner">
                   <div
                     className={`h-full rounded-full transition-all duration-1000 ease-out ${isCompleted ? 'bg-emerald-500' : 'bg-gradient-to-r from-emerald-400 to-sky-400'}`}
                     style={{ width: `${Math.min(100, progress)}%` }}
                   />
                 </div>
              </div>

              {/* Intelligent Recommendation Footer */}
              <div className="mt-auto pt-4 flex flex-col gap-3">
                 <div className={`text-[11px] font-medium leading-relaxed rounded-xl p-3 ${isCompleted ? 'bg-emerald-100/50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-slate-50 text-slate-600 dark:bg-slate-900/50 dark:text-slate-400'}`}>
                    {recommendation}
                 </div>
                 
                 <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Archive goal "${g.title}"?`)) handleArchive(g._id);
                      }}
                      className="text-[10px] font-semibold text-rose-500 hover:text-rose-600 dark:text-rose-400 dark:hover:text-rose-300 transition-colors uppercase tracking-wider"
                    >
                      Archive Goal
                    </button>
                 </div>
              </div>
            </div>
          );
        })}
      </div>

      {!loading && goals.length === 0 && (
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 bg-white/50 dark:bg-slate-950/40 p-12 text-center flex flex-col items-center">
          <div className="h-16 w-16 mb-4 rounded-full bg-slate-100 dark:bg-slate-900 flex items-center justify-center">
             <Target className="w-8 h-8 text-slate-400" />
          </div>
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-2">No active goals</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mb-6">
            Set a weekly or monthly target. E.g. "Work on side project" for 300 minutes this week.
          </p>
          <button 
             onClick={() => document.querySelector('input[placeholder="e.g. Master React"]')?.focus()}
             className="rounded-full bg-gradient-to-r from-emerald-500 to-sky-500 px-6 py-2.5 text-sm font-semibold text-white shadow-md hover:shadow-lg transition-all hover:-translate-y-0.5"
          >
             Set First Goal
          </button>
        </div>
      )}
    </div>
  );
}
