import React from "react";
import { Link } from "react-router-dom";
import { FolderKanban, CheckCircle2, Clock, Pencil, Trash2, ArrowRight } from "lucide-react";
import { Badge } from "../common/Badge";

/**
 * ProjectCard Component.
 *
 * Teaches:
 * 1. Progress visualization calculated from child entities (tasks belonging to project)
 * 2. Dynamic inline styles for customizable project colors (border & accent highlights)
 * 3. React Router Link with search params navigation (/tasks?projectId=...)
 */
export function ProjectCard({
  project,
  onEdit,
  onDelete
}) {
  const {
    id,
    name,
    description,
    color = "#6366f1",
    taskCount = 0,
    completedCount = 0,
    progressPercentage = 0
  } = project;

  return (
    <div className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between">
      <div>
        {/* Top Header: Color Pill and Action Buttons */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
              style={{
                backgroundColor: `${color}18`,
                color: color
              }}
            >
              <FolderKanban className="w-5 h-5" />
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                {name}
              </h3>
              <span className="text-[11px] text-slate-400 font-medium">
                {taskCount} {taskCount === 1 ? "task" : "tasks"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={() => onEdit(project)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Edit Project"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(project)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Delete Project"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Description */}
        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed mb-4">
          {description || "No project description provided."}
        </p>
      </div>

      {/* Progress and Link */}
      <div>
        <div className="space-y-1.5 mb-4">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              Progress
            </span>
            <span className="text-slate-800 dark:text-slate-200">
              {completedCount}/{taskCount} ({progressPercentage}%)
            </span>
          </div>

          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${progressPercentage}%`,
                backgroundColor: color
              }}
            />
          </div>
        </div>

        <Link
          to={`/tasks?projectId=${id}`}
          className="w-full py-2 px-3 rounded-xl bg-slate-50 hover:bg-indigo-50 dark:bg-slate-800/60 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 border border-slate-200/80 dark:border-slate-700/80 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors group/btn"
        >
          <span>View Project Tasks</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
        </Link>
      </div>
    </div>
  );
}
