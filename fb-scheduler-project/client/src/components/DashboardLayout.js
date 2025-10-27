import React, { useEffect, useMemo } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useDashboard } from "../context/DashboardContext";
import ThemeToggle from "./ThemeToggle";

const baseNavItems = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/create", label: "Create Post" },
  { to: "/connect", label: "Connect Facebook" },
];

const DashboardLayout = () => {
  const {
    user,
    loadingUser,
    successMessage,
    errorMessage,
    clearMessages,
    refreshUser,
    loadingPosts,
    setUser,
  } = useDashboard();
  const location = useLocation();

  useEffect(() => {
    clearMessages();
  }, [location.pathname, clearMessages]);

  useEffect(() => {
    if (!user && !loadingUser) {
      refreshUser();
    }
  }, [user, loadingUser, refreshUser]);

  const navigationItems = useMemo(() => {
    const items = [...baseNavItems];
    if (user?.role === "admin") {
      items.push({ to: "/admin", label: "Admin" });
    }
    return items;
  }, [user]);

  if (loadingUser || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 dark:bg-slate-950">
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-4 text-sm font-medium text-slate-500 shadow dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          Loading your workspace...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 pb-16 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur dark:border-slate-800/70 dark:bg-slate-900/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div>
            <h1 className="text-lg font-semibold text-slate-900 dark:text-white">
              FB Scheduler
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage content for your pages and profile
            </p>
          </div>
          <div className="flex items-center gap-3">
            <nav className="flex items-center gap-2 text-sm font-medium">
              {navigationItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `rounded-full px-4 py-2 transition ${
                      isActive
                        ? "bg-sky-600 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <ThemeToggle />
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-red-400 hover:text-red-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-red-500 dark:hover:text-red-300"
            >
              Logout
            </button>
          </div>
        </div>
        {(successMessage || errorMessage) && (
          <div className="bg-slate-50 dark:bg-slate-900/80">
            <div className="mx-auto max-w-6xl px-4 pb-3">
              {errorMessage && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-800/60 dark:bg-red-900/30 dark:text-red-200">
                  {errorMessage}
                </div>
              )}
              {successMessage && (
                <div className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-900/30 dark:text-emerald-200">
                  {successMessage}
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10">
        <Outlet context={{ loadingPosts }} />
      </main>
    </div>
  );
};

export default DashboardLayout;
  const handleLogout = () => {
    localStorage.removeItem("token");
    setUser(null);
    window.location.href = "/login";
  };
