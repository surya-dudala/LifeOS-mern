import { useEffect, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

export function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState("");
  const [theme, setTheme] = useState("system");
  const [layoutDensity, setLayoutDensity] = useState("comfortable");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [error, setError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  useEffect(() => {
    async function load() {
      const token = localStorage.getItem("lifeos_token");
      if (!token) return;
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`${API_BASE}/api/profile`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || "Failed to load profile");
        }
        setProfile(data);
        setName(data.name || "");
        const prefs = data.preferences || {};
        setTheme(prefs.theme || "system");
        setLayoutDensity(prefs.layoutDensity || "comfortable");
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleSaveProfile(e) {
    e.preventDefault();
    const token = localStorage.getItem("lifeos_token");
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          preferences: { theme, layoutDensity },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to update profile");
      }
      setProfile(data);
      if (theme === "dark" || theme === "light") {
        const root = document.documentElement;
        if (theme === "dark") {
          root.classList.add("dark");
        } else {
          root.classList.remove("dark");
        }
        localStorage.setItem("lifeos_theme", theme);
      } else {
        localStorage.removeItem("lifeos_theme");
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    const token = localStorage.getItem("lifeos_token");
    if (!token) return;
    setPasswordLoading(true);
    setPasswordError("");
    setPasswordSuccess("");
    try {
      const res = await fetch(`${API_BASE}/api/profile/password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to change password");
      }
      setPasswordSuccess("Password updated successfully.");
      setCurrentPassword("");
      setNewPassword("");
    } catch (e) {
      setPasswordError(e.message);
    } finally {
      setPasswordLoading(false);
    }
  }

  return (
    <div className="glass-card min-h-[40vh] p-4 md:p-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">
            Profile &amp; Settings
          </div>
          <div className="mt-1 text-sm text-slate-200">
            Account details and preferences
          </div>
        </div>
        {profile && (
          <div className="text-xs text-slate-400">
            Joined{" "}
            {new Date(profile.createdAt).toLocaleDateString(undefined, {
              month: "short",
              year: "numeric",
            })}
          </div>
        )}
      </div>

      {error && (
        <div className="mt-3 rounded-lg border border-rose-500/40 bg-rose-900/40 px-3 py-2 text-xs text-rose-100">
          {error}
        </div>
      )}

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-slate-800/80 bg-slate-950/70 p-4 text-xs text-slate-200"
        >
          <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            Profile
          </div>
          <div className="mt-3 space-y-2">
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400">Name</label>
              <input
                className="h-8 w-full rounded-lg border border-slate-700/70 bg-slate-900/70 px-3 text-[13px] text-slate-100 placeholder-slate-500 outline-none"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400">Email</label>
              <input
                className="h-8 w-full cursor-not-allowed rounded-lg border border-slate-800/70 bg-slate-900/40 px-3 text-[13px] text-slate-400"
                value={profile?.email || ""}
                disabled
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="mt-4 inline-flex h-8 items-center justify-center rounded-full bg-gradient-to-r from-emerald-400 to-sky-400 px-4 text-[11px] font-semibold text-slate-950 shadow hover:from-emerald-300 hover:to-sky-300 disabled:opacity-70"
          >
            {loading ? "Saving…" : "Save profile"}
          </button>
        </form>

        <div className="space-y-3">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl border border-slate-800/80 bg-slate-950/70 p-4 text-xs text-slate-200"
          >
            <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
              Preferences
            </div>
            <div className="mt-3 space-y-2">
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">
                  Theme preference
                </label>
                <select
                  className="h-8 w-full rounded-lg border border-slate-700/70 bg-slate-900/70 px-2 text-[13px]"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                >
                  <option value="system">System</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">
                  Layout density
                </label>
                <select
                  className="h-8 w-full rounded-lg border border-slate-700/70 bg-slate-900/70 px-2 text-[13px]"
                  value={layoutDensity}
                  onChange={(e) => setLayoutDensity(e.target.value)}
                >
                  <option value="comfortable">Comfortable</option>
                  <option value="compact">Compact</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="mt-4 inline-flex h-8 items-center justify-center rounded-full border border-slate-700/70 bg-slate-900/80 px-4 text-[11px] font-semibold text-slate-200 hover:border-emerald-400/70 hover:text-emerald-300 disabled:opacity-70"
            >
              {loading ? "Saving…" : "Save preferences"}
            </button>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="rounded-2xl border border-slate-800/80 bg-slate-950/70 p-4 text-xs text-slate-200"
          >
            <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
              Security
            </div>
            <div className="mt-3 space-y-2">
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">
                  Current password
                </label>
                <input
                  type="password"
                  className="h-8 w-full rounded-lg border border-slate-700/70 bg-slate-900/70 px-3 text-[13px] text-slate-100 placeholder-slate-500 outline-none"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">
                  New password
                </label>
                <input
                  type="password"
                  className="h-8 w-full rounded-lg border border-slate-700/70 bg-slate-900/70 px-3 text-[13px] text-slate-100 placeholder-slate-500 outline-none"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={6}
                />
              </div>
            </div>
            {passwordError && (
              <div className="mt-2 rounded-lg border border-rose-500/40 bg-rose-900/40 px-3 py-1.5 text-[11px] text-rose-100">
                {passwordError}
              </div>
            )}
            {passwordSuccess && (
              <div className="mt-2 rounded-lg border border-emerald-500/40 bg-emerald-900/30 px-3 py-1.5 text-[11px] text-emerald-100">
                {passwordSuccess}
              </div>
            )}
            <button
              type="submit"
              disabled={passwordLoading}
              className="mt-4 inline-flex h-8 items-center justify-center rounded-full border border-slate-700/70 bg-slate-900/80 px-4 text-[11px] font-semibold text-slate-200 hover:border-emerald-400/70 hover:text-emerald-300 disabled:opacity-70"
            >
              {passwordLoading ? "Updating…" : "Update password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

