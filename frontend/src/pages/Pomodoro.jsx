import { useEffect, useMemo, useRef, useState } from "react";
import { Timer, CheckCircle, XCircle, TrendingUp, History, Flame, Coffee } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

const FOCUS_MINUTES = 25;
const BREAK_MINUTES = 5;

function getTodayRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return {
    from: start.toISOString(),
    to: end.toISOString(),
  };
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

export function PomodoroPage() {
  const [mode, setMode] = useState("focus"); // 'focus' | 'break'
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_MINUTES * 60);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);
  const [skippedCount, setSkippedCount] = useState(0); // Basic local state for demo purposes

  const intervalRef = useRef(null);

  const display = useMemo(() => {
    const m = Math.floor(secondsLeft / 60).toString().padStart(2, "0");
    const s = (secondsLeft % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  }, [secondsLeft]);

  const progress = useMemo(() => {
    const total = (mode === "focus" ? FOCUS_MINUTES : BREAK_MINUTES) * 60;
    return 1 - secondsLeft / total;
  }, [secondsLeft, mode]);

  async function loadHistory() {
    const token = localStorage.getItem("lifeos_token");
    if (!token) return;
    try {
      // Get the last 20 Pomodoro sessions
      const params = new URLSearchParams({
        category: "Pomodoro",
        limit: "20",
        sort: "recent"
      });
      const res = await fetch(`${API_BASE}/api/activities?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setHistory(data.items || []);
    } catch (e) {
      console.error(e);
    }
  }

  useEffect(() => {
    loadHistory();
    // Retrieve locally saved skipped count for this session
    const savedSkipped = localStorage.getItem("pomodoro_skipped_today");
    if (savedSkipped) setSkippedCount(parseInt(savedSkipped, 10));
  }, []);

  useEffect(() => {
    if (!running) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }
    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) return 0;
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [running]);

  useEffect(() => {
    if (secondsLeft === 0) {
      if (mode === "focus") {
        void handleFocusComplete();
      }
      setMode((prev) => (prev === "focus" ? "break" : "focus"));
      setSecondsLeft((mode === "focus" ? BREAK_MINUTES : FOCUS_MINUTES) * 60);
      setRunning(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  async function handleFocusComplete() {
    const token = localStorage.getItem("lifeos_token");
    if (!token) return;
    setError("");
    try {
      const now = new Date();
      const startedAt = new Date(now.getTime() - FOCUS_MINUTES * 60 * 1000);
      const payload = {
        title: "Pomodoro Focus",
        category: "Pomodoro",
        durationMinutes: FOCUS_MINUTES,
        startedAt: startedAt.toISOString(),
        endedAt: now.toISOString(),
      };
      const res = await fetch(`${API_BASE}/api/activities`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        throw new Error("Failed to save focus session");
      }
      loadHistory();
    } catch (e) {
      setError(e.message);
    }
  }

  function handleStartPause() {
    setRunning((prev) => !prev);
  }

  function handleReset() {
    setRunning(false);
    setSecondsLeft((mode === "focus" ? FOCUS_MINUTES : BREAK_MINUTES) * 60);
  }
  
  function handleSkip() {
    handleReset();
    if (mode === "focus") {
      const newSkipped = skippedCount + 1;
      setSkippedCount(newSkipped);
      localStorage.setItem("pomodoro_skipped_today", newSkipped.toString());
    }
    setMode((prev) => (prev === "focus" ? "break" : "focus"));
    setSecondsLeft((mode === "focus" ? BREAK_MINUTES : FOCUS_MINUTES) * 60);
  }

  // Calculate local stats
  const completedTodayList = history.filter(h => new Date(h.startedAt).setHours(0,0,0,0) === new Date().setHours(0,0,0,0));
  const completedToday = completedTodayList.length;
  const totalFocusMinToday = completedToday * FOCUS_MINUTES;
  const totalBreakMinToday = completedToday * BREAK_MINUTES; // Assuming a break for every focus
  const totalSessionsLifetime = history.length;
  
  // Motivational message
  let motivation = "Ready to start your first session of the day?";
  if (running && mode === "focus") motivation = "Deep focus. Block out all distractions. You got this.";
  else if (running && mode === "break") motivation = "Great job! Step away from the screen and stretch.";
  else if (completedToday === 1) motivation = "First session done! You've broken the friction.";
  else if (completedToday > 1 && completedToday < 4) motivation = "You're in the zone. Keep the momentum going.";
  else if (completedToday >= 4) motivation = "Over 2 hours of deep work today. Incredible focus!";

  const circumference = 2 * Math.PI * 90;
  const offset = circumference * (1 - progress);

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-xs font-medium uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
            Pomodoro Timer
          </div>
          <div className="mt-1 text-sm text-slate-800 dark:text-slate-200 font-semibold md:text-xl transform transition-all duration-300">
            {motivation}
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-50 text-rose-600 dark:bg-rose-900/20 px-4 py-3 text-[13px] dark:text-rose-200 font-medium">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {/* Timer Block */}
        <div className="glass-card col-span-2 p-6 md:p-8 flex items-center justify-center flex-col transition-all duration-300 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-3xl relative overflow-hidden group">
          {/* Background ambient glow behind the timer */}
          <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full blur-[80px] opacity-20 dark:opacity-30 transition-colors duration-1000 ${mode === "focus" ? "bg-emerald-500" : "bg-sky-500"}`} />
          
          <div className="relative h-64 w-64 md:h-80 md:w-80 transition-transform duration-500 hover:scale-105">
            <svg
              className="h-full w-full -rotate-90 text-slate-100 dark:text-slate-900 drop-shadow-sm"
              viewBox="0 0 200 200"
            >
              <circle cx="100" cy="100" r="90" stroke="currentColor" strokeWidth="6" fill="none" />
              <circle
                cx="100" cy="100" r="90"
                stroke={mode === "focus" ? "rgb(16 185 129)" : "rgb(56 189 248)"}
                strokeWidth="6"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                strokeLinecap="round"
                className="transition-all duration-1000 ease-linear"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] uppercase tracking-[0.2em] font-bold ${mode === "focus" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400" : "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-400"}`}>
                {mode === "focus" ? <Flame className="w-3 h-3" /> : <Coffee className="w-3 h-3" />}
                {mode === "focus" ? "Focus" : "Break"}
              </div>
              <div className="mt-3 text-5xl md:text-7xl font-bold tracking-tight text-slate-800 dark:text-slate-50 tabular-nums">
                {display}
              </div>
              <div className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">
                {mode === "focus" ? "Task on hand." : "Recharge quickly."}
              </div>
            </div>
          </div>

          <div className="flex gap-4 mt-8 relative z-10 w-full max-w-xs px-4">
            <button
              type="button"
              onClick={handleStartPause}
              className={`flex-1 h-12 rounded-2xl md:h-14 md:text-lg text-sm font-bold shadow-lg transition-all hover:-translate-y-0.5  ${
                 mode === "focus" 
                   ? "bg-gradient-to-r from-emerald-500 to-emerald-400 text-white shadow-emerald-500/20 hover:shadow-emerald-500/40" 
                   : "bg-gradient-to-r from-sky-500 to-sky-400 text-white shadow-sky-500/20 hover:shadow-sky-500/40"
              }`}
            >
              {running ? "Pause" : "Start"}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="h-12 w-12 shrink-0 md:h-14 md:w-14 rounded-2xl flex items-center justify-center bg-white border border-slate-200 text-slate-600 shadow-sm hover:bg-slate-50 transition-colors dark:bg-slate-900/80 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              title="Reset Timer"
            >
              <History className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleSkip}
              className="h-12 w-12 shrink-0 md:h-14 md:w-14 rounded-2xl flex items-center justify-center bg-white border border-slate-200 text-slate-600 shadow-sm hover:bg-slate-50 hover:text-rose-500 transition-colors dark:bg-slate-900/80 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-rose-400"
              title="Skip Session"
            >
              <span className="font-bold text-[10px] uppercase">Skip</span>
            </button>
          </div>
        </div>

        {/* Stats Column */}
        <div className="flex flex-col gap-4">
          <div className="glass-card p-4 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl">
            <div className="text-xs font-medium uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 mb-2">Today</div>
            <div className="flex items-end justify-between">
               <div className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{completedToday} <span className="text-sm font-medium text-slate-500 dark:text-slate-400">sessions</span></div>
               <div className="text-right">
                 <div className="text-sm font-bold text-slate-800 dark:text-slate-200">{totalFocusMinToday}m</div>
                 <div className="text-[10px] text-slate-500 uppercase font-medium">Focus Time</div>
               </div>
            </div>
            
            {/* Completed vs Skipped Mini Chart */}
            <div className="mt-4 flex h-2 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-900">
               <div className="bg-emerald-500 h-full transition-all" style={{width: `${completedToday === 0 && skippedCount === 0 ? 0 : (completedToday / (completedToday + skippedCount)) * 100}%`}} />
               <div className="bg-rose-400 h-full transition-all" style={{width: `${completedToday === 0 && skippedCount === 0 ? 0 : (skippedCount / (completedToday + skippedCount)) * 100}%`}} />
            </div>
            <div className="flex justify-between mt-1 text-[10px] font-medium text-slate-500">
               <span className="text-emerald-600 dark:text-emerald-400">{completedToday} Completed</span>
               <span className="text-rose-500 dark:text-rose-400">{skippedCount} Skipped</span>
            </div>
          </div>

          <div className="glass-card flex-1 p-4 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl flex flex-col">
            <div className="flex items-center justify-between mb-4">
               <div className="text-xs font-medium uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">Activity Split</div>
            </div>
            <div className="flex items-center justify-center flex-1 relative">
               <div className="absolute flex flex-col items-center">
                 <div className="text-2xl font-bold text-slate-800 dark:text-slate-200">{totalSessionsLifetime}</div>
                 <div className="text-[10px] font-medium uppercase text-slate-400">Total</div>
               </div>
               <svg viewBox="0 0 100 100" className="w-32 h-32 -rotate-90 text-slate-200 dark:text-slate-800 drop-shadow-sm">
                  <circle cx="50" cy="50" r="40" stroke="currentColor" strokeWidth="12" fill="none" />
                  {/* Focus vs Break split (assuming perfect ratio 25:5 -> 83% Focus, 17% Break in a full cycle) */}
                  <circle cx="50" cy="50" r="40" stroke="rgb(16 185 129)" strokeWidth="12" fill="none" strokeDasharray={`${2 * Math.PI * 40}`} strokeDashoffset={`${2 * Math.PI * 40 * 0.17}`} className="drop-shadow-[0_0_8px_rgba(16,185,129,0.3)]" />
               </svg>
            </div>
            <div className="flex justify-between mt-2 px-2 text-[11px] font-medium border-t border-slate-100 dark:border-slate-800/50 pt-3">
               <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400"><div className="w-2 h-2 rounded bg-emerald-500"/>83% Focus</div>
               <div className="flex items-center gap-1 text-sky-600 dark:text-sky-400"><div className="w-2 h-2 rounded bg-slate-300 dark:bg-slate-700"/>17% Breaks</div>
            </div>
          </div>
        </div>
      </div>

      {/* Focus History Table */}
      <div className="glass-card p-4 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl">
         <div className="flex items-center justify-between mb-4">
           <div className="flex items-center gap-2">
             <Timer className="w-4 h-4 text-emerald-500" />
             <div className="text-xs font-medium uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
               Session History
             </div>
           </div>
         </div>
         
         <div className="w-full overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="pb-2 font-medium">Session Title</th>
                  <th className="pb-2 font-medium">Date</th>
                  <th className="pb-2 font-medium text-right">Duration</th>
                  <th className="pb-2 font-medium text-right w-16">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {history.slice(0, 10).map((h) => (
                  <tr key={h._id} className="text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                    <td className="py-2.5 font-medium">{h.title}</td>
                    <td className="py-2.5 text-slate-500">{timeAgo(h.startedAt)}</td>
                    <td className="py-2.5 text-right font-semibold">{h.durationMinutes}m</td>
                    <td className="py-2.5 text-right flex justify-end">
                       <CheckCircle className="w-4 h-4 text-emerald-500" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {history.length === 0 && (
               <div className="py-8 text-center text-slate-400 text-[11px]">
                  No sessions recorded yet. Complete a Pomodoro block to build your history.
               </div>
            )}
         </div>
      </div>

    </div>
  );
}
