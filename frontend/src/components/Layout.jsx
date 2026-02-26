import { NavLink, Outlet } from "react-router-dom";
import { useState } from "react";
import {
  LayoutDashboard,
  ListChecks,
  BarChart3,
  Flame,
  Timer,
  CalendarRange,
  Target,
  Bell,
  User,
  Shield,
  SunMedium,
  MoonStar,
} from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";
import { useFocus } from "../contexts/FocusContext";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/activities", label: "Activities", icon: ListChecks },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/habits", label: "Habits", icon: Flame },
  { to: "/pomodoro", label: "Pomodoro", icon: Timer },
  { to: "/calendar", label: "Calendar", icon: CalendarRange },
  { to: "/goals", label: "Goals", icon: Target },
  { to: "/notifications", label: "Notifications", icon: Bell },
  { to: "/profile", label: "Profile & Settings", icon: User },
  { to: "/admin", label: "Admin", icon: Shield },
];

export function Layout({ user, onLogout }) {
  const { theme, toggleTheme } = useTheme();
  const { focusMode, toggleFocusMode } = useFocus();
  const [isSeeding, setIsSeeding] = useState(false);

  const handleSeedData = async () => {
    if (!window.confirm("This will generate 60 days of demo data. Proceed?")) return;
    setIsSeeding(true);
    try {
      const token = localStorage.getItem("lifeos_token");
      const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";
      const res = await fetch(`${API_BASE}/api/seed/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ force: false }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || "Data seeded successfully!");
        if (!data.skipped) {
          window.location.reload();
        }
      } else {
        alert("Failed to seed data: " + data.message);
      }
    } catch (err) {
      console.error(err);
      alert("Error generating demo data.");
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <div className="flex h-screen bg-white text-slate-800 dark:bg-gradient-to-br dark:from-slate-900 dark:via-slate-950 dark:to-slate-900 dark:text-slate-100 transition-colors duration-300">
      {!focusMode && (
        <aside className="hidden md:flex w-64 flex-col border-r border-slate-200 bg-white/50 dark:border-slate-800/80 dark:bg-slate-950/70 backdrop-blur-xl transition-all duration-300">
          <div className="flex items-center gap-2 px-6 py-5 border-b border-slate-200 dark:border-slate-800/80">
            <div className="h-8 w-8 rounded-2xl bg-gradient-to-br from-emerald-500 to-sky-500 dark:from-emerald-400 dark:to-sky-400 shadow-lg" />
            <div>
              <div className="text-sm font-semibold tracking-tight">LifeOS</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 uppercase tracking-[0.18em]">
                Personal Analytics
              </div>
            </div>
          </div>
          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  className={({ isActive }) =>
                    [
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                      "hover:bg-slate-100 dark:hover:bg-slate-800/70",
                      isActive
                        ? "bg-slate-200/60 text-emerald-700 font-medium dark:bg-slate-800/90 dark:text-emerald-300 dark:font-normal"
                        : "text-slate-600 dark:text-slate-300",
                    ].join(" ")
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
          <div className="border-t border-slate-200 dark:border-slate-800/80 px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-100">
                  {user?.email?.[0]?.toUpperCase()}
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-800 dark:text-slate-100">
                    {user?.email}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Premium</div>
                </div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="text-[11px] text-slate-500 hover:text-rose-500 dark:text-slate-400 dark:hover:text-rose-300 transition-colors"
              >
                Log out
              </button>
            </div>
          </div>
        </aside>
      )}

      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white/50 dark:border-slate-800/80 dark:bg-slate-950/70 px-4 py-3 backdrop-blur-xl md:px-6 transition-colors duration-300">
          <div className="flex items-center gap-2 md:hidden">
            <div className="h-7 w-7 rounded-2xl bg-gradient-to-br from-emerald-500 to-sky-500 dark:from-emerald-400 dark:to-sky-400 shadow-lg" />
            <div>
              <div className="text-xs font-semibold tracking-tight text-slate-800 dark:text-slate-100">LifeOS</div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-[0.18em]">
                Dashboard
              </div>
            </div>
          </div>
          <div className="hidden md:block">
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
              Today&apos;s View
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-200">
              Your personal operating system
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-3">
            <button
              type="button"
              onClick={handleSeedData}
              disabled={isSeeding}
              className="hidden items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs text-sky-600 transition-colors hover:bg-sky-100 disabled:opacity-50 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300 dark:hover:bg-sky-500/20 md:flex"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
              {isSeeding ? "Seeding..." : "Seed Demo Data"}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-md hover:border-slate-300 hover:text-amber-500 dark:border-slate-700/70 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:border-slate-500/80 dark:hover:text-amber-300 transition-colors"
            >
              {theme === "dark" ? (
                <SunMedium className="h-4 w-4" />
              ) : (
                <MoonStar className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={toggleFocusMode}
              className={`hidden items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors md:flex ${focusMode
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-500/50 dark:bg-emerald-500/10 dark:text-emerald-300"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700/70 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${focusMode ? "bg-emerald-500 dark:bg-emerald-400" : "bg-slate-400 dark:bg-slate-500"}`} />
              {focusMode ? "Focus active" : "Focus mode"}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-white dark:bg-gradient-to-br dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 px-3 py-4 md:px-6 md:py-6 transition-colors duration-300">
          <div className="mx-auto h-full max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

