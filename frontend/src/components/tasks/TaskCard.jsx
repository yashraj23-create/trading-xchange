import { memo } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Circle,
  Clock,
  Calendar,
  Pencil,
  Trash2,
  AlertTriangle,
  Folder
} from "lucide-react";
import { Badge } from "../common/Badge";
import { STATUS_CONFIG, PRIORITY_CONFIG } from "../../utils/taskUtils";
import { formatDate, isOverdue } from "../../utils/dateUtils";

/**
 * TaskCard Component.
 *
 * Teaches:
 * 1. React.memo: prevents re-rendering unchanged task cards when sibling tasks update
 * 2. Props destructuring: extracting task, project, and action callbacks
 * 3. e.stopPropagation(): preventing link navigation when clicking interactive buttons (edit, delete, toggle)
 * 4. Flexible display modes: adaptable to both 'grid' and 'list' layout orientations
 */
export const TaskCard = memo(function TaskCard({
  task,
  project,
  onToggleStatus,
  onEdit,
  onDelete,
  isGrid = false
}) {
  const isDone = task.status === "completed";
  const overdue = isOverdue(task.dueDate, task.status);
  const statusCfg = STATUS_CONFIG[task.status] || STATUS_CONFIG.to_do;
  const priorityCfg = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium;

  if (isGrid) {
    // Grid View Card
    return (
      <div
        className={`group bg-white dark:bg-slate-900 rounded-2xl border p-4.5 transition-all duration-200 flex flex-col justify-between hover:shadow-md ${
          isDone
            ? "border-slate-200/60 dark:border-slate-800/60 opacity-80"
            : overdue
            ? "border-rose-300 dark:border-rose-900/60 shadow-xs"
            : "border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-800"
        }`}
      >
        <div>
          {/* Card Top: Project tag and Action icons */}
          <div className="flex items-center justify-between gap-2 mb-3">
            {project ? (
              <span
                className="text-[11px] font-semibold px-2 py-0.5 rounded-md truncate max-w-[140px] flex items-center gap-1 border"
                style={{
                  backgroundColor: `${project.color}15`,
                  borderColor: `${project.color}30`,
                  color: project.color
                }}
              >
                <Folder className="w-3 h-3 shrink-0" />
                {project.name}
              </span>
            ) : (
              <span className="text-[11px] text-slate-400">General</span>
            )}

            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(task);
                }}
                className="p-1 rounded text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Edit Task"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(task);
                }}
                className="p-1 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Delete Task"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Title and Completion Checkbox */}
          <div className="flex items-start gap-2.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleStatus(task.id);
              }}
              className={`shrink-0 mt-0.5 transition-transform active:scale-90 ${
                isDone
                  ? "text-emerald-500"
                  : "text-slate-300 dark:text-slate-600 hover:text-indigo-600"
              }`}
              title={isDone ? "Mark as Incomplete" : "Mark as Completed"}
            >
              {isDone ? (
                <CheckCircle2 className="w-5 h-5 fill-emerald-100 dark:fill-emerald-950/50" />
              ) : (
                <Circle className="w-5 h-5" />
              )}
            </button>

            <Link
              to={`/tasks/${task.id}`}
              className={`text-sm font-semibold block leading-snug hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors ${
                isDone
                  ? "line-through text-slate-400 dark:text-slate-500"
                  : "text-slate-900 dark:text-white"
              }`}
            >
              {task.title}
            </Link>
          </div>

          {/* Description Snippet */}
          {task.description && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2 pl-7.5 leading-relaxed">
              {task.description}
            </p>
          )}
        </div>

        {/* Card Footer: Badges & Due Date */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge className={priorityCfg.colorClass}>
              {priorityCfg.label}
            </Badge>
            <Badge dot dotClass={statusCfg.dotClass} className={statusCfg.colorClass}>
              {statusCfg.label}
            </Badge>
          </div>

          <div
            className={`flex items-center gap-1 text-[11px] font-medium shrink-0 ${
              overdue
                ? "text-rose-600 dark:text-rose-400 font-semibold"
                : "text-slate-400 dark:text-slate-500"
            }`}
            title={`Due on ${formatDate(task.dueDate)}`}
          >
            {overdue ? <AlertTriangle className="w-3 h-3 text-rose-500" /> : <Calendar className="w-3 h-3" />}
            <span>{formatDate(task.dueDate)}</span>
          </div>
        </div>
      </div>
    );
  }

  // List View Row
  return (
    <div
      className={`group bg-white dark:bg-slate-900 rounded-xl border px-4 py-3 transition-all duration-150 flex items-center justify-between gap-4 hover:shadow-xs ${
        isDone
          ? "border-slate-200/60 dark:border-slate-800/60 opacity-80"
          : overdue
          ? "border-rose-300 dark:border-rose-900/60 bg-rose-50/10"
          : "border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-800"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {/* Toggle Checkbox */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleStatus(task.id);
          }}
          className={`shrink-0 transition-transform active:scale-90 ${
            isDone
              ? "text-emerald-500"
              : "text-slate-300 dark:text-slate-600 hover:text-indigo-600"
          }`}
          title={isDone ? "Mark as Incomplete" : "Mark as Completed"}
        >
          {isDone ? (
            <CheckCircle2 className="w-5 h-5 fill-emerald-100 dark:fill-emerald-950/50" />
          ) : (
            <Circle className="w-5 h-5" />
          )}
        </button>

        {/* Title and Project */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Link
              to={`/tasks/${task.id}`}
              className={`text-sm font-semibold truncate hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors ${
                isDone
                  ? "line-through text-slate-400 dark:text-slate-500"
                  : "text-slate-900 dark:text-slate-100"
              }`}
            >
              {task.title}
            </Link>
          </div>

          <div className="flex items-center gap-3 mt-0.5 text-xs text-slate-400 dark:text-slate-500">
            {project && (
              <span className="font-medium text-slate-600 dark:text-slate-400 truncate max-w-[160px]">
                {project.name}
              </span>
            )}
            <span
              className={`flex items-center gap-1 ${
                overdue
                  ? "text-rose-600 dark:text-rose-400 font-semibold"
                  : "text-slate-400"
              }`}
            >
              <Clock className="w-3 h-3" />
              {overdue ? "Overdue: " : "Due: "}
              {formatDate(task.dueDate)}
            </span>
          </div>
        </div>
      </div>

      {/* Badges & Actions */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="hidden sm:flex items-center gap-2">
          <Badge className={priorityCfg.colorClass}>{priorityCfg.label}</Badge>
          <Badge dot dotClass={statusCfg.dotClass} className={statusCfg.colorClass}>
            {statusCfg.label}
          </Badge>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(task);
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Edit Task"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(task);
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Delete Task"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
});
