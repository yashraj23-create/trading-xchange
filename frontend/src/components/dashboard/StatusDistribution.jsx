import React from "react";
import { STATUS_CONFIG } from "../../utils/taskUtils";

/**
 * StatusDistribution Component.
 *
 * Teaches:
 * 1. Derived calculations from props (percentages)
 * 2. Visual presentation of multi-state collections
 */
export function StatusDistribution({ stats }) {
  const { total = 0, byStatus = { to_do: 0, in_progress: 0, review: 0, completed: 0 } } = stats;

  const getPercentage = (count) => (total > 0 ? Math.round((count / total) * 100) : 0);

  const statuses = [
    { key: "to_do", count: byStatus.to_do, color: "bg-slate-400", bgLight: "bg-slate-100 dark:bg-slate-800" },
    { key: "in_progress", count: byStatus.in_progress, color: "bg-blue-500", bgLight: "bg-blue-50 dark:bg-blue-950/30" },
    { key: "review", count: byStatus.review, color: "bg-amber-500", bgLight: "bg-amber-50 dark:bg-amber-950/30" },
    { key: "completed", count: byStatus.completed, color: "bg-emerald-500", bgLight: "bg-emerald-50 dark:bg-emerald-950/30" }
  ];

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs">
      <div>
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Status Breakdown
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Distribution across active workflow stages
        </p>
      </div>

      {/* Segmented bar */}
      <div className="w-full h-3 rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800 my-5 gap-0.5">
        {statuses.map(({ key, count, color }) => {
          const pct = getPercentage(count);
          if (pct === 0) return null;
          return (
            <div
              key={key}
              style={{ width: `${pct}%` }}
              className={`${color} h-full transition-all duration-500`}
              title={`${STATUS_CONFIG[key].label}: ${count} (${pct}%)`}
            />
          );
        })}
      </div>

      {/* Breakdown list */}
      <div className="grid grid-cols-2 gap-3">
        {statuses.map(({ key, count, color }) => {
          const pct = getPercentage(count);
          const cfg = STATUS_CONFIG[key];
          return (
            <div
              key={key}
              className="p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-800/40"
            >
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
                  <span className={`w-2 h-2 rounded-full ${color}`} />
                  {cfg.label}
                </span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{count}</span>
              </div>
              <div className="text-[11px] text-slate-400 font-medium">
                {pct}% of tasks
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
