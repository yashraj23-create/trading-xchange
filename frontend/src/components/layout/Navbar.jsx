import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Menu,
  Plus,
  Sun,
  Moon,
  Search,
  CheckCircle2,
  GraduationCap
} from "lucide-react";
import { Button } from "../common/Button";
import { useTheme } from "../../hooks/useTheme";
import { useLocalStorage } from "../../hooks/useLocalStorage";

/**
 * Top Navbar component.
 *
 * Teaches:
 * 1. useLocation(): reading current browser URL path
 * 2. useNavigate(): programmatic navigation
 * 3. useContext / useTheme: toggling dark mode globally
 * 4. useLocalStorage: displaying user profile settings seamlessly
 */
export function Navbar({ onOpenMobileMenu, onOpenCreateTask }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const [profile] = useLocalStorage("reactlab_profile", {
    displayName: "Java & React Engineer"
  });

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === "/") return "Executive Dashboard";
    if (path.startsWith("/tasks/")) return "Task Details";
    if (path === "/tasks") return "Tasks Management";
    if (path === "/projects") return "Projects & Milestones";
    if (path === "/calendar") return "Schedule & Deadlines";
    if (path === "/settings") return "Application Settings";
    if (path === "/learn") return "Interactive React Masterclass";
    return "TaskFlow";
  };

  return (
    <header className="sticky top-0 z-20 h-16 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 px-4 sm:px-6 flex items-center justify-between">
      <div className="flex items-center gap-3">
        {/* Mobile menu hamburger toggle */}
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="p-2 -ml-2 rounded-lg text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
          aria-label="Open mobile menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight">
            {getPageTitle()}
          </h1>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 hidden sm:block">
            ReactLab • Spring Boot Ready SaaS Architecture
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Quick Search trigger (navigates to tasks with search focus) */}
        <button
          type="button"
          onClick={() => navigate("/tasks")}
          className="hidden md:flex items-center gap-2 px-3 py-1.5 text-xs text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors border border-slate-200/60 dark:border-slate-700"
        >
          <Search className="w-3.5 h-3.5" />
          <span>Quick search tasks...</span>
          <kbd className="hidden lg:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700">
            /
          </kbd>
        </button>

        {/* Learning Quick Pill */}
        <button
          type="button"
          onClick={() => navigate("/learn")}
          className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100/80 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80 transition-colors"
          title="Open React Concepts Learning Guide"
        >
          <GraduationCap className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          <span>Guide</span>
        </button>

        {/* Theme Toggle Button */}
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 rounded-lg text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          aria-label="Toggle application theme"
        >
          {isDark ? (
            <Sun className="w-4.5 h-4.5 text-amber-400" />
          ) : (
            <Moon className="w-4.5 h-4.5 text-slate-600" />
          )}
        </button>

        {/* Create Task Action Button */}
        <Button
          variant="primary"
          size="sm"
          icon={Plus}
          onClick={onOpenCreateTask}
          className="shadow-sm font-semibold"
        >
          <span className="hidden sm:inline">New Task</span>
          <span className="sm:hidden">New</span>
        </Button>

        {/* User Profile Avatar Pill */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
          <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center justify-center ring-2 ring-indigo-500/20">
            {profile.displayName?.charAt(0) || "U"}
          </div>
          <div className="hidden xl:block text-left text-xs">
            <span className="font-semibold block text-slate-800 dark:text-slate-200 leading-tight">
              {profile.displayName || "Developer"}
            </span>
            <span className="text-[10px] text-slate-400">Spring & React</span>
          </div>
        </div>
      </div>
    </header>
  );
}
