import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Calendar as CalIcon, BarChart2, CheckCircle2, ListFilter } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

function dateKey(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function CalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(() => startOfMonth(new Date()));
  const [byDate, setByDate] = useState({});
  const [selectedDay, setSelectedDay] = useState(() => {
     // Default to today if in current month
     const today = new Date();
     if (today.getMonth() === currentMonth.getMonth() && today.getFullYear() === currentMonth.getFullYear()) {
         return today;
     }
     return null;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const start = useMemo(() => startOfMonth(currentMonth), [currentMonth]);
  const end = useMemo(() => endOfMonth(currentMonth), [currentMonth]);

  const firstWeekday = useMemo(() => {
    const wd = start.getDay();
    return (wd + 6) % 7; // Monday = 0
  }, [start]);

  const daysInMonth = useMemo(() => end.getDate(), [end]);

  const cells = useMemo(() => {
    const totalCells = Math.max(35, firstWeekday + daysInMonth);
    const arr = [];
    for (let idx = 0; idx < totalCells; idx += 1) {
      const dayNumber = idx - firstWeekday + 1;
      if (dayNumber < 1 || dayNumber > daysInMonth) {
         arr.push(null);
      } else {
        const date = new Date(start);
        date.setDate(dayNumber);
        arr.push(date);
      }
    }
    return arr;
  }, [firstWeekday, daysInMonth, start]);

  const { maxMinutes, totalMonthMinutes, totalMonthSessions } = useMemo(() => {
    const vals = Object.values(byDate).map((v) => v.totalMinutes || 0);
    const sessions = Object.values(byDate).reduce((acc, v) => acc + (v.items?.length || 0), 0);
    return {
       maxMinutes: vals.length ? Math.max(...vals, 60) : 60, // Minimum baseline for scale
       totalMonthMinutes: vals.reduce((a, b) => a + b, 0),
       totalMonthSessions: sessions
    };
  }, [byDate]);

  useEffect(() => {
    async function load() {
      const token = localStorage.getItem("lifeos_token");
      if (!token) return;
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({
          dateFrom: new Date(start.getFullYear(), start.getMonth(), 1).toISOString(),
          dateTo: new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59).toISOString(),
          limit: "500",
        });
        const res = await fetch(`${API_BASE}/api/activities?${params.toString()}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || "Failed to load calendar data");
        }
        const items = data.items || [];
        const grouped = {};
        for (const a of items) {
          const d = new Date(a.startedAt);
          const key = dateKey(d);
          if (!grouped[key]) {
            grouped[key] = { totalMinutes: 0, items: [] };
          }
          grouped[key].totalMinutes += a.durationMinutes || 0;
          grouped[key].items.push(a);
        }
        setByDate(grouped);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [start, end]);

  // Adjust intensity to map to 5 levels (0-4) similar to github contributions
  function getLevel(minutes) {
    if (!minutes) return 0;
    const ratio = minutes / maxMinutes;
    if (ratio > 0.75) return 4;
    if (ratio > 0.5) return 3;
    if (ratio > 0.25) return 2;
    return 1;
  }
  
  function getIntensityClass(level) {
    switch(level) {
       case 4: return "bg-emerald-500 border-emerald-600 text-emerald-950 dark:border-emerald-500 shadow-sm";
       case 3: return "bg-emerald-400 border-emerald-500 text-emerald-950 dark:border-emerald-600";
       case 2: return "bg-emerald-300 border-emerald-400 text-emerald-950 dark:border-emerald-700";
       case 1: return "bg-emerald-200 border-emerald-300 text-emerald-900 dark:bg-emerald-900/40 dark:border-emerald-800 dark:text-emerald-100";
       default: return "bg-slate-50 border-slate-200 text-slate-400 dark:bg-slate-900/50 dark:border-slate-800/80 dark:text-slate-500";
    }
  }

  function changeMonth(delta) {
    const d = new Date(currentMonth);
    d.setMonth(d.getMonth() + delta);
    setCurrentMonth(startOfMonth(d));
    setSelectedDay(null); // Clear selection on month change
  }

  const selectedKey = selectedDay ? dateKey(selectedDay) : null;
  const selectedData = selectedKey ? byDate[selectedKey] : null;

  const monthLabel = currentMonth.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
             <CalIcon className="w-4 h-4 text-sky-500" />
             Month Overview
          </div>
          <div className="mt-1 text-sm text-slate-800 dark:text-slate-200 font-semibold md:text-xl transform transition-all duration-300">
             Visualize your effort over time
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-50 text-rose-600 dark:bg-rose-900/20 px-4 py-3 text-[13px] dark:text-rose-200 font-medium">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:gap-6 lg:grid-cols-[1.5fr,1fr]">
         
         {/* Calendar Heatmap Section */}
         <div className="glass-card p-5 md:p-6 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-3xl flex flex-col">
            <div className="flex items-center justify-between mb-8">
               <div className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-50">
                  {monthLabel}
               </div>
               <div className="flex items-center gap-2">
                 <button
                   type="button"
                   onClick={() => changeMonth(-1)}
                   className="h-8 w-8 rounded-full flex items-center justify-center border border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50 hover:text-emerald-600 transition-colors dark:bg-slate-900/80 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-emerald-400"
                 >
                   <ChevronLeft className="w-5 h-5 ml-0.5" />
                 </button>
                 <button
                   type="button"
                   onClick={() => changeMonth(1)}
                   className="h-8 w-8 rounded-full flex items-center justify-center border border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50 hover:text-emerald-600 transition-colors dark:bg-slate-900/80 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-emerald-400"
                 >
                   <ChevronRight className="w-5 h-5 mr-0.5" />
                 </button>
               </div>
            </div>

            <div className="flex-1">
               <div className="grid grid-cols-7 gap-2 md:gap-3 mb-2">
                 {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                   <div key={d} className="flex h-6 items-center justify-center text-[10px] uppercase font-bold tracking-wider text-slate-400 dark:text-slate-500">
                     {d}
                   </div>
                 ))}
               </div>
               
               <div className="grid grid-cols-7 gap-2 md:gap-3">
                 {cells.map((date, idx) => {
                   if (!date) {
                     return <div key={idx} className="aspect-square opacity-0" />;
                   }
                   const key = dateKey(date);
                   const info = byDate[key];
                   const level = getLevel(info?.totalMinutes);
                   const isSelected = selectedDay && dateKey(selectedDay) === key;
                   const isToday = key === dateKey(new Date());
                   const label = date.getDate();
                   
                   const baseClass = "relative aspect-square rounded-xl md:rounded-2xl border transition-all duration-300 hover:scale-105 flex items-center justify-center cursor-pointer overflow-hidden group";
                   const intensityClass = getIntensityClass(level);
                   const selectionClass = isSelected ? "ring-2 ring-emerald-500 ring-offset-2 dark:ring-offset-slate-950 scale-105 shadow-md" : "";
                   
                   return (
                     <button
                       key={key}
                       type="button"
                       onClick={() => setSelectedDay(date)}
                       className={`${baseClass} ${intensityClass} ${selectionClass}`}
                       title={`${date.toLocaleDateString()} - ${info?.totalMinutes || 0} mins`}
                     >
                       <span className={`text-base font-bold transition-colors ${isSelected ? '' : 'group-hover:text-emerald-700 dark:group-hover:text-emerald-300'}`}>
                         {label}
                       </span>
                       {/* Subtle dot for today indicator */}
                       {isToday && (
                          <span className="absolute bottom-1.5 w-1 h-1 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                       )}
                     </button>
                   );
                 })}
               </div>
            </div>
            
            <div className="mt-8 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between text-xs text-slate-500 dark:text-slate-400">
               <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-medium mr-1">Less</span>
                  {[0, 1, 2, 3, 4].map(l => (
                     <div key={l} className={`w-3.5 h-3.5 rounded-sm border ${getIntensityClass(l)}`} />
                  ))}
                  <span className="font-medium ml-1">More</span>
               </div>
               
               {loading && (
                 <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-medium">
                    <div className="w-3 h-3 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                    Loading...
                 </div>
               )}
            </div>
         </div>
         
         {/* Details & Summaries Panel */}
         <div className="flex flex-col gap-4 md:gap-6">
            
            {/* Month Summary Card */}
            <div className="glass-card p-5 md:p-6 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-3xl">
               <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 mb-4">
                 <BarChart2 className="w-4 h-4 text-emerald-500" />
                 Monthly Summary
               </div>
               <div className="grid grid-cols-2 gap-4">
                  <div>
                     <div className="text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-50">{Math.floor(totalMonthMinutes / 60)}<span className="text-lg text-slate-500">h</span> {totalMonthMinutes % 60}<span className="text-lg text-slate-500">m</span></div>
                     <div className="text-[10px] uppercase font-semibold text-slate-400 mt-1">Total Focus Time</div>
                  </div>
                  <div>
                     <div className="text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-50">{totalMonthSessions}</div>
                     <div className="text-[10px] uppercase font-semibold text-slate-400 mt-1">Total Sessions</div>
                  </div>
               </div>
            </div>

            {/* Daily Detail Panel */}
            <div className="glass-card flex-1 p-5 md:p-6 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-3xl flex flex-col">
               {selectedDay ? (
                 <>
                   <div className="flex justify-between items-start mb-6 pb-4 border-b border-slate-100 dark:border-slate-800/60">
                     <div>
                       <div className="text-sm font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                         {selectedDay.toLocaleDateString(undefined, { weekday: "long" })}
                       </div>
                       <div className="text-xl font-bold text-slate-800 dark:text-slate-100">
                         {selectedDay.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}
                       </div>
                     </div>
                     <div className="text-right">
                        <div className="text-2xl font-bold text-slate-800 dark:text-slate-100">{selectedData?.totalMinutes || 0}<span className="text-sm text-slate-500 ml-0.5">m</span></div>
                        <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Focus logged</div>
                     </div>
                   </div>

                   <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 mb-3">
                     <ListFilter className="w-3 h-3" />
                     Session Feed
                   </div>

                   <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
                     {(selectedData?.items || []).length > 0 ? (
                        selectedData.items.map((a) => (
                          <div
                            key={a._id}
                            className="flex items-center justify-between rounded-xl border border-slate-100 bg-white p-3 shadow-sm dark:border-slate-800/60 dark:bg-slate-900/60 hover:shadow-md transition-shadow"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-2 h-8 bg-emerald-400 dark:bg-emerald-500 rounded-full shrink-0" />
                              <div className="flex flex-col">
                                <span className="font-semibold text-slate-800 dark:text-slate-100 text-sm">{a.title}</span>
                                <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider mt-0.5">
                                  {a.category || "General"}
                                </span>
                              </div>
                            </div>
                            <div className="text-right flex flex-col gap-0.5">
                              <span className="font-bold text-emerald-600 dark:text-emerald-400">{a.durationMinutes || 0} min</span>
                              <span className="text-[10px] font-medium text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded-md">
                                {new Date(a.startedAt).toLocaleTimeString(undefined, {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </div>
                          </div>
                        ))
                     ) : (
                        <div className="flex flex-col items-center justify-center h-48 text-center px-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20">
                           <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-3">
                             <CheckCircle2 className="w-5 h-5 text-slate-400 dark:text-slate-500" />
                           </div>
                           <p className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">No sessions on this day</p>
                           <p className="text-xs text-slate-500 dark:text-slate-500">Take a rest or get started today.</p>
                        </div>
                     )}
                   </div>
                 </>
               ) : (
                 <div className="flex flex-col items-center justify-center h-full text-center px-6">
                    <CalIcon className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-4 opacity-50" />
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Select a date</p>
                    <p className="text-xs text-slate-500 mt-1">Tap any square on the heatmap to view its detailed activity feed.</p>
                 </div>
               )}
            </div>
         </div>
      </div>
    </div>
  );
}
