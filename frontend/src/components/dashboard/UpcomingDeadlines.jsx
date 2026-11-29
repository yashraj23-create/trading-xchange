import { Link } from "react-router-dom";
import { AlertTriangle, Calendar, CheckCircle2 } from "lucide-react";
import { formatDate, isOverdue } from "../../utils/dateUtils";
import { Badge } from "../common/Badge";
import { PRIORITY_CONFIG } from "../../utils/taskUtils";

/**
 * UpcomingDeadlines Dashboard Component.
 *
 * Teaches:
 * 1. Filtering by calculated condition (due soon or overdue)
 * 2. Visual urgency hierarchy using Tailwind color palettes
 */
export function UpcomingDeadlines({ tasks = [], projects = [] }) {
  const getProject = (projId) => projects.find((p) => p.id === projId);

  // Filter tasks that are not completed, sorted by due date
  const pendingTasks = tasks
    .filter((t) => t.status !== "completed" && t.dueDate)
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 5);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Upcoming Deadlines
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pending tasks requiring attention
          </p>
        </div>
        <Calendar className="w-4 h-4 text-slate-400" />
      </div>

      {pendingTasks.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-500/50" />
          <span>All caught up! No pressing deadlines.</span>
        </div>
      ) : (
        <div className="space-y-2.5">
          {pendingTasks.map((task) => {
            const project = getProject(task.projectId);
            const overdue = isOverdue(task.dueDate, task.status);
            const priorityCfg = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium;

            return (
              <Link
                key={task.id}
                to={`/tasks/${task.id}`}
                className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-all duration-150 block hover:shadow-xs ${
                  overdue
                    ? "bg-rose-50/40 border-rose-200 dark:bg-rose-950/20 dark:border-rose-900/60"
                    : "bg-slate-50/40 border-slate-200/60 dark:bg-slate-800/30 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-800"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {overdue && (
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    )}
                    <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {task.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mt-1">
                    {project && (
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {project.name}
                      </span>
                    )}
                    <span
                      className={`text-[11px] font-medium ${
                        overdue
                          ? "text-rose-600 dark:text-rose-400 font-semibold"
                          : "text-slate-400"
                      }`}
                    >
                      {overdue ? "Overdue: " : "Due: "}
                      {formatDate(task.dueDate)}
                    </span>
                  </div>
                </div>

                <Badge className={priorityCfg.colorClass}>
                  {priorityCfg.label}
                </Badge>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
