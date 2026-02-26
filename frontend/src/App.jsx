import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Layout } from "./components/Layout";
import { DashboardPage } from "./pages/Dashboard";
import { ActivitiesPage } from "./pages/Activities";
import { AnalyticsPage } from "./pages/Analytics";
import { HabitsPage } from "./pages/Habits";
import { PomodoroPage } from "./pages/Pomodoro";
import { CalendarPage } from "./pages/Calendar";
import { GoalsPage } from "./pages/Goals";
import { NotificationsPage } from "./pages/Notifications";
import { ProfilePage } from "./pages/Profile";
import { AdminPage } from "./pages/Admin";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

function AuthScreen({ onAuthSuccess }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isSignup = mode === "signup";

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/auth/${isSignup ? "signup" : "login"}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: isSignup ? name : undefined,
            email,
            password,
          }),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Request failed");
      }

      localStorage.setItem("lifeos_token", data.token);
      onAuthSuccess(data.user, data.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 px-4 text-slate-100">
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-slate-800/80 bg-slate-950/80 p-6 shadow-glass-strong backdrop-blur-2xl">
        <div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-2xl bg-gradient-to-br from-emerald-400 to-sky-400 shadow-lg" />
            <div>
              <div className="text-sm font-semibold tracking-tight">LifeOS</div>
              <div className="text-[11px] text-slate-400 uppercase tracking-[0.18em]">
                Personal Analytics
              </div>
            </div>
          </div>
          <h1 className="mt-4 text-xl font-semibold">
            {isSignup ? "Create your LifeOS account" : "Welcome back"}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {isSignup
              ? "Sign up to start tracking your habits and focus."
              : "Log in to open your personal operating system."}
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          {isSignup && (
            <div className="space-y-1.5 text-sm">
              <label className="text-xs font-medium text-slate-300">
                Name
              </label>
              <input
                className="h-9 w-full rounded-lg border border-slate-700/70 bg-slate-900/70 px-3 text-sm text-slate-100 placeholder-slate-500 outline-none"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Doe"
              />
            </div>
          )}
          <div className="space-y-1.5 text-sm">
            <label className="text-xs font-medium text-slate-300">
              Email
            </label>
            <input
              className="h-9 w-full rounded-lg border border-slate-700/70 bg-slate-900/70 px-3 text-sm text-slate-100 placeholder-slate-500 outline-none"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
          <div className="space-y-1.5 text-sm">
            <label className="text-xs font-medium text-slate-300">
              Password
            </label>
            <input
              className="h-9 w-full rounded-lg border border-slate-700/70 bg-slate-900/70 px-3 text-sm text-slate-100 placeholder-slate-500 outline-none"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              minLength={6}
              required
            />
          </div>
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-900/40 px-3 py-2 text-xs text-rose-100">
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="mt-1 inline-flex h-9 w-full items-center justify-center rounded-full bg-gradient-to-r from-emerald-400 to-sky-400 text-sm font-semibold text-slate-950 shadow-md hover:from-emerald-300 hover:to-sky-300 disabled:opacity-70"
          >
            {loading ? "Please wait..." : isSignup ? "Sign up" : "Log in"}
          </button>
        </form>
        <button
          type="button"
          onClick={() => setMode(isSignup ? "login" : "signup")}
          className="w-full text-center text-xs text-slate-400 hover:text-sky-300"
        >
          {isSignup
            ? "Already have an account? Log in"
            : "Need an account? Sign up"}
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem("lifeos_token") || "");

  function handleAuthSuccess(nextUser, nextToken) {
    setUser(nextUser);
    setToken(nextToken);
  }

  function handleLogout() {
    localStorage.removeItem("lifeos_token");
    setUser(null);
    setToken("");
  }

  if (!token || !user) {
    return <AuthScreen onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <Routes>
      <Route
        element={
          <Layout
            user={user}
            onLogout={handleLogout}
          />
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="/activities" element={<ActivitiesPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/habits" element={<HabitsPage />} />
        <Route path="/pomodoro" element={<PomodoroPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/goals" element={<GoalsPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

