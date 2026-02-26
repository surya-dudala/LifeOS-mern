import { useEffect, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

export function AdminPage() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const token = localStorage.getItem("lifeos_token");
      if (!token) return;
      setLoading(true);
      setError("");
      try {
        const [statsRes, usersRes] = await Promise.all([
          fetch(`${API_BASE}/api/admin/stats`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_BASE}/api/admin/users`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        const statsJson = await statsRes.json();
        const usersJson = await usersRes.json();
        if (!statsRes.ok) {
          throw new Error(statsJson.message || "Failed to load admin stats");
        }
        if (!usersRes.ok) {
          throw new Error(usersJson.message || "Failed to load users");
        }
        setStats(statsJson);
        setUsers(usersJson);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function updateRole(id, role) {
    const token = localStorage.getItem("lifeos_token");
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/users/${id}/role`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to update role");
      }
      setUsers((prev) => prev.map((u) => (u._id === id ? data : u)));
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="glass-card min-h-[40vh] p-4 md:p-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">
            Admin
          </div>
          <div className="mt-1 text-sm text-slate-200">
            Platform overview and power tools
          </div>
        </div>
        <div className="text-[11px] text-slate-400">
          Admin-only. Set `role: \"admin\"` on your user in the database to
          unlock this view.
        </div>
      </div>

      {error && (
        <div className="mt-3 rounded-lg border border-rose-500/40 bg-rose-900/40 px-3 py-2 text-xs text-rose-100">
          {error}
        </div>
      )}

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-800/80 bg-slate-950/70 p-4 text-xs text-slate-200">
          <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            Users
          </div>
          <div className="mt-2 text-2xl font-semibold text-slate-50">
            {stats?.users ?? "–"}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            Total registered accounts
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800/80 bg-slate-950/70 p-4 text-xs text-slate-200">
          <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            Activities
          </div>
          <div className="mt-2 text-2xl font-semibold text-slate-50">
            {stats?.activities ?? "–"}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            Tracked sessions across the platform
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800/80 bg-slate-950/70 p-4 text-xs text-slate-200">
          <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            Total focus minutes
          </div>
          <div className="mt-2 text-2xl font-semibold text-slate-50">
            {stats?.totalMinutes ?? "–"}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            Aggregate across all users
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-slate-800/80 bg-slate-950/70 p-4 text-xs text-slate-200">
        <div className="flex items-center justify-between">
          <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            Users &amp; roles
          </div>
        </div>
        <div className="mt-3 max-h-64 overflow-auto rounded-xl border border-slate-800/80 bg-slate-950/60">
          <table className="min-w-full border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/80 text-slate-400">
                <th className="px-3 py-2 text-left font-medium">Email</th>
                <th className="px-3 py-2 text-left font-medium">Name</th>
                <th className="px-3 py-2 text-left font-medium">Role</th>
                <th className="px-3 py-2 text-left font-medium">Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr
                  key={u._id}
                  className="border-b border-slate-800/80 last:border-b-0"
                >
                  <td className="px-3 py-2 text-slate-100">{u.email}</td>
                  <td className="px-3 py-2 text-slate-300">
                    {u.name || "—"}
                  </td>
                  <td className="px-3 py-2">
                    <select
                      className="h-7 rounded-lg border border-slate-700/70 bg-slate-900/70 px-2 text-[11px]"
                      value={u.role || "user"}
                      onChange={(e) => updateRole(u._id, e.target.value)}
                    >
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="px-3 py-2 text-slate-400">
                    {new Date(u.createdAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </td>
                </tr>
              ))}
              {!loading && !users.length && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-3 py-3 text-slate-400"
                  >
                    No users loaded yet. Create an account and mark it as
                    admin in the database to test this panel.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

