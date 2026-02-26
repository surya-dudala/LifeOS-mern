import { useEffect, useMemo, useState } from "react";
import { Activity, Clock, Zap, Target, TrendingUp, BarChart } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m}m`;
  if (!m) return `${h}h`;
  return `${h}h ${m}m`;
}

function formatWhen(iso) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ActivitiesPage() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("recent");
  
  const [loading, setLoading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [error, setError] = useState("");
  const [stats, setStats] = useState(null);

  const totalPages = useMemo(
    () => (total ? Math.max(1, Math.ceil(total / limit)) : 1),
    [total, limit]
  );

  async function loadActivities(opts = {}) {
    const token = localStorage.getItem("lifeos_token");
    if (!token) return;

    const actualPage = opts.page ?? page;
    const params = new URLSearchParams({
      page: String(actualPage),
      limit: String(limit),
      search: search.trim(),
      category,
      sort,
    });

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/activities?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to load activities");
      }
      setItems(data.items || []);
      setTotal(data.total || 0);
      setPage(data.page || 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadStats() {
    const token = localStorage.getItem("lifeos_token");
    if (!token) return;
    setStatsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/activities/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setStats(data);
    } catch (err) {
      console.error("Failed to load activity stats", err);
    } finally {
      setStatsLoading(false);
    }
  }

  useEffect(() => {
    loadActivities({ page: 1 });
    loadStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, category, sort]);

  async function handleAddQuick() {
    const token = localStorage.getItem("lifeos_token");
    if (!token) return;

    const now = new Date();
    const payload = {
      title: "Quick deep work session",
      category: "Work",
      durationMinutes: 60,
      startedAt: now.toISOString(),
      endedAt: new Date(now.getTime() + 60 * 60 * 1000).toISOString(),
      notes: "",
    };

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/activities`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to create activity");
      }
      // Reload everything to update stats and table
      loadActivities({ page: 1 });
      loadStats();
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
      const res = await fetch(`${API_BASE}/api/activities/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to delete activity");
      }
      loadActivities({ page });
      loadStats();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4 md:space-y-6">
      
      {/* Overview Stats Header */}
      {!statsLoading && stats && (
        <div className="grid gap-3 md:grid-cols-4 md:gap-4">
          <div className="glass-card p-4 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl flex flex-col justify-between">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 mb-2">
              <Activity className="w-4 h-4 text-emerald-500" />
              Total Sessions
            </div>
            <div className="text-2xl font-bold text-slate-800 dark:text-slate-50">
              {stats.totalSessions}
            </div>
          </div>
          <div className="glass-card p-4 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl flex flex-col justify-between">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 mb-2">
              <Clock className="w-4 h-4 text-sky-500" />
              Lifetime Focus
            </div>
            <div className="text-2xl font-bold text-slate-800 dark:text-slate-50">
              {formatDuration(stats.totalMinutes)}
            </div>
          </div>
          <div className="glass-card p-4 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl flex flex-col justify-between">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 mb-2">
              <Target className="w-4 h-4 text-pink-500" />
              Average Session
            </div>
            <div className="text-2xl font-bold text-slate-800 dark:text-slate-50">
              {formatDuration(stats.avgSessionMinutes)}
            </div>
          </div>
          <div className="glass-card p-4 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl flex flex-col justify-between">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 mb-2">
              <TrendingUp className="w-4 h-4 text-amber-500" />
              Record Session
            </div>
            <div className="text-2xl font-bold text-slate-800 dark:text-slate-50">
              {formatDuration(stats.longestSession)}
            </div>
          </div>
        </div>
      )}

      {/* Distribution Chart (Simple Bar) */}
      {!statsLoading && stats && stats.totalSessions > 0 && (
        <div className="glass-card p-4 md:p-5 transition-all duration-200 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 mb-4">
             <BarChart className="w-4 h-4 text-emerald-500" />
             Session Length Distribution
          </div>
          <div className="w-full h-10 flex rounded-full overflow-hidden shadow-inner bg-slate-100 dark:bg-slate-900">
             <div className="h-full bg-sky-400 transition-all duration-500 flex items-center justify-center text-[10px] font-bold text-sky-900 border-r border-sky-500" style={{width: `${(stats.distribution.under30 / stats.totalSessions) * 100}%`}}>
                {stats.distribution.under30 > 0 && '<30m'}
             </div>
             <div className="h-full bg-emerald-400 transition-all duration-500 flex items-center justify-center text-[10px] font-bold text-emerald-900 border-r border-emerald-500" style={{width: `${(stats.distribution.between30And60 / stats.totalSessions) * 100}%`}}>
                {stats.distribution.between30And60 > 0 && '30-60m'}
             </div>
             <div className="h-full bg-amber-400 transition-all duration-500 flex items-center justify-center text-[10px] font-bold text-amber-900" style={{width: `${(stats.distribution.over60 / stats.totalSessions) * 100}%`}}>
                {stats.distribution.over60 > 0 && '60m+'}
             </div>
          </div>
          <div className="flex justify-between text-xs font-medium mt-3 px-2">
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
              <span className="w-3 h-3 rounded bg-sky-400" />
              Short ({stats.distribution.under30})
            </div>
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
              <span className="w-3 h-3 rounded bg-emerald-400" />
              Medium ({stats.distribution.between30And60})
            </div>
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
              <span className="w-3 h-3 rounded bg-amber-400" />
              Deep ({stats.distribution.over60})
            </div>
          </div>
        </div>
      )}

      {/* Main Activities Table */}
      <div className="glass-card min-h-[50vh] p-4 md:p-5 border border-white/40 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/70 rounded-2xl flex flex-col">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="text-xs font-medium uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
              Activity Log
            </div>
            <div className="mt-1 text-sm text-slate-800 dark:text-slate-200 font-semibold">
              Manage your tracked sessions
            </div>
          </div>
          <div className="flex flex-col gap-2 text-xs text-slate-600 dark:text-slate-300 md:flex-row md:items-center">
            <input
              className="h-8 md:w-48 rounded-lg border border-slate-200 bg-white/80 px-3 text-[13px] shadow-sm font-medium dark:border-slate-700/70 dark:bg-slate-900/70 dark:text-slate-200 focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all placeholder:text-slate-400"
              placeholder="Search title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="flex gap-2">
              <select
                className="h-8 rounded-lg border border-slate-200 bg-white/80 px-2 text-[13px] shadow-sm font-medium dark:border-slate-700/70 dark:bg-slate-900/70 dark:text-slate-200 focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="all">All filters</option>
                <option value="Work">Work</option>
                <option value="Study">Study</option>
                <option value="Health">Health</option>
                <option value="Chores">Chores</option>
                <option value="Leisure">Leisure</option>
              </select>
              <select
                className="h-8 rounded-lg border border-slate-200 bg-white/80 px-2 text-[13px] shadow-sm font-medium dark:border-slate-700/70 dark:bg-slate-900/70 dark:text-slate-200 focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="recent">Recent</option>
                <option value="durationDesc">Highest duration</option>
                <option value="durationAsc">Lowest duration</option>
              </select>
            </div>
            <button
              type="button"
              onClick={handleAddQuick}
              className="h-8 rounded-full bg-gradient-to-r from-emerald-500 to-sky-500 px-4 text-[12px] font-semibold text-white shadow-md hover:from-emerald-400 hover:to-sky-400 transition-colors"
            >
              + Quick Session
            </button>
          </div>
        </div>

        <div className="mt-4 flex-1 overflow-x-auto overflow-y-hidden rounded-xl border border-slate-100 dark:border-slate-800/80 bg-white/40 dark:bg-slate-950/40">
          <div className="w-full min-w-[600px]">
            <div className="grid grid-cols-[2fr,1fr,1fr,1.5fr,auto] gap-4 border-b border-slate-100 bg-slate-50/80 px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500 dark:border-slate-800/80 dark:bg-slate-900/80 dark:text-slate-400">
              <div>Title</div>
              <div>Category</div>
              <div>Duration</div>
              <div>Timestamp</div>
              <div className="w-12 text-right">Action</div>
            </div>
            
            {error && (
              <div className="border-b border-slate-100 dark:border-slate-800/80 bg-rose-50 dark:bg-rose-900/20 px-4 py-3 text-xs text-rose-600 dark:text-rose-400">
                {error}
              </div>
            )}
            
            {loading && (
              <div className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center gap-2">
                 <div className="w-4 h-4 rounded-full border-2 border-slate-300 dark:border-slate-600 border-t-emerald-500 animate-spin" />
                 Loading logs...
              </div>
            )}
            
            {!loading && items.length === 0 && (
              <div className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400 flex flex-col items-center">
                <Zap className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-3" />
                <p>No activities found matching your criteria.</p>
                <button
                  type="button"
                  onClick={handleAddQuick}
                  className="mt-4 text-emerald-600 dark:text-emerald-400 font-medium hover:underline text-xs"
                >
                  Create a quick session now
                </button>
              </div>
            )}
            
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm text-slate-700 dark:text-slate-200">
              {items.map((activity) => (
                <div
                  key={activity._id}
                  className="grid grid-cols-[2fr,1fr,1fr,1.5fr,auto] gap-4 px-4 py-3.5 items-center hover:bg-slate-50/50 dark:hover:bg-slate-900/40 transition-colors group"
                >
                  <div className="truncate">
                    <div className="font-semibold text-slate-800 dark:text-slate-50 truncate">
                      {activity.title}
                    </div>
                    {activity.notes && (
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {activity.notes}
                      </div>
                    )}
                  </div>
                  <div>
                    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {activity.category || "General"}
                    </span>
                  </div>
                  <div className="font-medium text-slate-600 dark:text-slate-300">
                    {formatDuration(activity.durationMinutes || 0)}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {formatWhen(activity.startedAt)}
                  </div>
                  <div className="flex items-center justify-end w-12">
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm("Delete this session record?")) handleDelete(activity._id);
                      }}
                      className="text-[11px] font-medium text-rose-500/0 hover:text-rose-600 dark:text-rose-400/0 dark:hover:text-rose-300 transition-colors group-hover:text-rose-500/70 dark:group-hover:text-rose-400/70"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 flex max-w-full items-center justify-between text-[11px] md:text-xs font-medium text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800/50 pt-4">
          <div>
            Showing page {page} of {totalPages} <span className="hidden md:inline">• {total} records</span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => loadActivities({ page: page - 1 })}
              className="rounded-full border border-slate-200 bg-white px-3 py-1.5 shadow-sm disabled:opacity-40 hover:bg-slate-50 dark:border-slate-700/70 dark:bg-slate-900/70 dark:hover:bg-slate-800 transition-colors"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => loadActivities({ page: page + 1 })}
              className="rounded-full border border-slate-200 bg-white px-3 py-1.5 shadow-sm disabled:opacity-40 hover:bg-slate-50 dark:border-slate-700/70 dark:bg-slate-900/70 dark:hover:bg-slate-800 transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
