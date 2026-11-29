import { Link } from "react-router-dom";
import { CheckCircle2, Circle, ArrowRight, Clock } from "lucide-react";
import { Badge } from "../common/Badge";
import { STATUS_CONFIG, PRIORITY_CONFIG } from "../../utils/taskUtils";
import { formatDate } from "../../utils/dateUtils";

/**
 * RecentTasks Dashboard Component.
 *
 * Teaches:
 * 1. Array slicing (.slice(0, 5)) for recent items
 * 2. Event handler callbacks with arguments (e.g. toggleTaskStatus(task.id))
 * 3. e.stopPropagation() to prevent navigation when clicking the completion checkbox
 */
export function RecentTasks({ tasks = [], projects = [], onToggleStatus }) {
  // Get recent 5 tasks sorted by creation date
  const recent = [...tasks]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  const getProject = (projId) => projects.find((p) => p.id === projId);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Recent Tasks
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Latest activities across all projects
          </p>
        </div>
        <Link
          to="/tasks"
          className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 flex items-center gap-1 group"
        >
          View all
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      {recent.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400">
          No tasks created yet.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {recent.map((task) => {
            const project = getProject(task.projectId);
            const statusCfg = STATUS_CONFIG[task.status] || STATUS_CONFIG.to_do;
            const priorityCfg = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium;
            const isDone = task.status === "completed";

            return (
              <div
                key={task.id}
                className="py-3 flex items-center justify-between gap-3 group hover:bg-slate-50/50 dark:hover:bg-slate-800/30 px-2 rounded-xl transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {/* Status Toggle Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleStatus(task.id);
                    }}
                    className={`shrink-0 transition-colors ${
                      isDone
                        ? "text-emerald-500 hover:text-emerald-600"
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

                  <div className="min-w-0">
                    <Link
                      to={`/tasks/${task.id}`}
                      className={`text-sm font-medium block truncate hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors ${
                        isDone
                          ? "line-through text-slate-400 dark:text-slate-500"
                          : "text-slate-800 dark:text-slate-200"
                      }`}
                    >
                      {task.title}
                    </Link>
                    <div className="flex items-center gap-2 mt-0.5">
                      {project && (
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[120px]">
                          {project.name}
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Due {formatDate(task.dueDate)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Badge className={priorityCfg.colorClass}>
                    {priorityCfg.label}
                  </Badge>
                  <Badge
                    dot
                    dotClass={statusCfg.dotClass}
                    className={statusCfg.colorClass}
                  >
                    {statusCfg.label}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
