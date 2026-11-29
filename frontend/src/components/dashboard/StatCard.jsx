import { memo } from "react";

/**
 * StatCard component.
 *
 * Teaches:
 * 1. React.memo: Memoizing functional components to prevent re-renders when parent re-renders but props haven't changed!
 * 2. Component composition with icon components passed as props
 * 3. Tailwind CSS card styling with subtle transitions
 */
export const StatCard = memo(function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  badgeText,
  badgeType = "info",
  progress = null,
  colorClass = "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 dark:text-indigo-400"
}) {
  const badgeStyles = {
    info: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
    warning: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
    danger: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-sm transition-all duration-200">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            {title}
          </p>
          <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1.5 tracking-tight">
            {value}
          </h3>
        </div>

        <div className={`p-3 rounded-xl ${colorClass}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      {(subtitle || badgeText) && (
        <div className="mt-3 flex items-center gap-2">
          {badgeText && (
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${badgeStyles[badgeType]}`}
            >
              {badgeText}
            </span>
          )}
          {subtitle && (
            <span className="text-xs text-slate-400 dark:text-slate-500 truncate">
              {subtitle}
            </span>
          )}
        </div>
      )}

      {progress !== null && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex justify-between text-[11px] text-slate-500 mb-1">
            <span>Overall Progress</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">{progress}%</span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-indigo-600 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
});
