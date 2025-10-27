import React from "react";
import { useTheme } from "../context/ThemeContext";

const ThemeToggle = ({ className = "" }) => {
  const { theme, toggleTheme } = useTheme();
  const icon = theme === "dark" ? "D" : "L";
  const label = theme === "dark" ? "Dark" : "Light";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:text-white ${className}`}
      aria-label="Toggle color theme"
    >
      <span aria-hidden="true" className="text-lg leading-none">
        {icon}
      </span>
      <span>{label} mode</span>
    </button>
  );
};

export default ThemeToggle;
