import { useEffect, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

export function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [generating, setGenerating] = useState(false);

  async function loadNotifications() {
    const token = localStorage.getItem("lifeos_token");
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/notifications`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to load notifications");
      }
      setItems(data || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNotifications();
  }, []);

  async function markRead(id) {
    const token = localStorage.getItem("lifeos_token");
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/api/notifications/${id}/read`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to update notification");
      }
      setItems((prev) => prev.map((n) => (n._id === id ? data : n)));
    } catch (e) {
      setError(e.message);
    }
  }

  async function generateWeeklySummary() {
    const token = localStorage.getItem("lifeos_token");
    if (!token) return;
    setGenerating(true);
    setError("");
    try {
      const res = await fetch(
        `${API_BASE}/api/notifications/generate-weekly-summary`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to generate summary");
      }
      setItems((prev) => [data, ...prev]);
    } catch (e) {
      setError(e.message);
    } finally {
      setGenerating(false);
    }
  }

  const unreadCount = items.filter((n) => !n.read).length;
  const latestSummary = items.find((n) => n.type === "summary");

  return (
    <div className="glass-card min-h-[40vh] p-4 md:p-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">
            Notifications
          </div>
          <div className="mt-1 text-sm text-slate-200">
            Reminders, alerts, and weekly email preview
          </div>
        </div>
        <div className="flex flex-col items-start gap-1 text-xs text-slate-400 md:items-end">
          <div>
            Unread:{" "}
            <span className="text-emerald-300">{unreadCount}</span>
          </div>
          <button
            type="button"
            onClick={generateWeeklySummary}
            disabled={generating}
            className="mt-1 inline-flex h-7 items-center justify-center rounded-full border border-slate-700/70 bg-slate-900/80 px-3 text-[11px] text-slate-200 hover:border-emerald-400/70 hover:text-emerald-300 disabled:opacity-70"
          >
            {generating ? "Generating…" : "Generate weekly email preview"}
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-3 rounded-lg border border-rose-500/40 bg-rose-900/40 px-3 py-2 text-xs text-rose-100">
          {error}
        </div>
      )}

      <div className="mt-4 space-y-3 text-xs text-slate-200">
        {items.map((n) => (
          <div
            key={n._id}
            className={`rounded-xl border border-slate-800/80 bg-slate-950/70 p-3 ${
              !n.read ? "ring-1 ring-emerald-500/40" : ""
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                  {n.type === "summary"
                    ? "Weekly summary"
                    : n.type === "alert"
                    ? "Alert"
                    : "Reminder"}
                </div>
                <div className="mt-1 text-sm text-slate-100">{n.title}</div>
                <pre className="mt-1 whitespace-pre-wrap text-[11px] text-slate-300">
                  {n.body}
                </pre>
              </div>
              {!n.read && (
                <button
                  type="button"
                  onClick={() => markRead(n._id)}
                  className="text-[10px] text-slate-400 hover:text-emerald-300"
                >
                  Mark read
                </button>
              )}
            </div>
          </div>
        ))}
        {!loading && !items.length && (
          <div className="rounded-xl border border-dashed border-slate-800/80 bg-slate-950/40 p-3 text-xs text-slate-400">
            No notifications yet. As you use LifeOS, reminders, alerts, and a
            weekly productivity email preview will appear here.
          </div>
        )}
      </div>

      {latestSummary && (
        <div className="mt-4 rounded-2xl border border-slate-800/80 bg-slate-950/80 p-4 text-xs text-slate-200">
          <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            Latest weekly email preview
          </div>
          <div className="mt-1 text-sm text-slate-100">
            {latestSummary.title}
          </div>
          <pre className="mt-2 whitespace-pre-wrap text-[11px] text-slate-300">
            {latestSummary.body}
          </pre>
        </div>
      )}
    </div>
  );
}

