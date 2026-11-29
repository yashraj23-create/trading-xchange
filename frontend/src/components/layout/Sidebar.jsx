import React from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  CheckSquare,
  FolderKanban,
  CalendarDays,
  Settings,
  GraduationCap,
  X,
  Layers,
  Sparkles
} from "lucide-react";
import { useTasks } from "../../hooks/useTasks";

/**
 * Sidebar navigation component.
 *
 * Teaches:
 * 1. React Router's <NavLink>: dynamically applies styles based on `isActive`
 * 2. Client-side navigation: seamless transitions without full page refresh
 * 3. Responsive design: hidden on mobile by default, displayed via slide-over drawer
 * 4. Derived badge numbers: showing live pending task counts
 */
export function Sidebar({ mobileOpen = false, setMobileOpen = () => {} }) {
  const { stats } = useTasks();

  const navigation = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    {
      name: "All Tasks",
      href: "/tasks",
      icon: CheckSquare,
      badge: stats.pending > 0 ? stats.pending : null,
      badgeColor: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300"
    },
    { name: "Projects", href: "/projects", icon: FolderKanban },
    { name: "Calendar", href: "/calendar", icon: CalendarDays },
    { name: "Settings", href: "/settings", icon: Settings }
  ];

  const content = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      {/* Brand Header */}
      <div className="flex items-center justify-between h-16 px-5 border-b border-slate-100 dark:border-slate-800">
        <NavLink
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 group"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-400 text-white flex items-center justify-center shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-base tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5">
              ReactLab
              <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                v2.0
              </span>
            </span>
            <span className="block text-[11px] text-slate-400 font-medium">
              TaskFlow Pro
            </span>
          </div>
        </NavLink>

        {mobileOpen && (
          <button
            onClick={() => setMobileOpen(false)}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Main Navigation Links */}
      <div className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Productivity App
        </div>

        {navigation.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.name}
              to={item.href}
              end={item.href === "/"}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-semibold shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4.5 h-4.5 transition-colors ${
                        isActive
                          ? "text-indigo-600 dark:text-indigo-400"
                          : "text-slate-400 dark:text-slate-500 group-hover:text-slate-600"
                      }`}
                    />
                    <span>{item.name}</span>
                  </div>
                  {item.badge !== undefined && item.badge !== null && (
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${item.badgeColor}`}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}

        {/* Dedicated Learning Section */}
        <div className="pt-6 px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center justify-between">
          <span>React Mastery</span>
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
        </div>

        <NavLink
          to="/learn"
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
              isActive
                ? "bg-gradient-to-r from-amber-500/10 to-indigo-500/10 text-amber-900 dark:text-amber-200 border border-amber-300/40 dark:border-amber-700/40 font-semibold"
                : "text-slate-600 dark:text-slate-400 hover:bg-amber-50/50 dark:hover:bg-amber-950/20 hover:text-amber-700 dark:hover:text-amber-300"
            }`
          }
        >
          {({ isActive }) => (
            <>
              <div className="flex items-center gap-3">
                <GraduationCap
                  className={`w-4.5 h-4.5 ${
                    isActive
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-amber-500/80"
                  }`}
                />
                <span className="font-semibold">Learning Guide</span>
              </div>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300 uppercase">
                Interactive
              </span>
            </>
          )}
        </NavLink>
      </div>

      {/* Footer Info / Architecture status */}
      <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-xs">
        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
          <span className="font-medium">Backend Ready</span>
          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            Spring Boot Ready
          </span>
        </div>
        <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">
          REST API service layer ready for Spring Boot microservices.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop static sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 z-30">
        {content}
      </aside>

      {/* Mobile drawer backdrop and overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-72 bg-white dark:bg-slate-900 shadow-2xl z-10 animate-slide-right">
            {content}
          </div>
        </div>
      )}
    </>
  );
}
