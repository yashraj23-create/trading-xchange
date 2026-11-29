import { isOverdue, isDueSoon } from "./dateUtils.js";

/**
 * Computes dashboard statistics dynamically from live tasks.
 * Notice: This is pure business logic separated from UI rendering!
 */
export function calculateTaskStats(tasks = []) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === "completed").length;
  const pending = total - completed;
  
  const overdue = tasks.filter((t) => isOverdue(t.dueDate, t.status)).length;
  const dueSoon = tasks.filter((t) => isDueSoon(t.dueDate, t.status)).length;
  const completionPercentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  const byStatus = {
    to_do: tasks.filter((t) => t.status === "to_do").length,
    in_progress: tasks.filter((t) => t.status === "in_progress").length,
    review: tasks.filter((t) => t.status === "review").length,
    completed
  };

  const byPriority = {
    low: tasks.filter((t) => t.priority === "low").length,
    medium: tasks.filter((t) => t.priority === "medium").length,
    high: tasks.filter((t) => t.priority === "high").length,
    urgent: tasks.filter((t) => t.priority === "urgent").length
  };

  return {
    total,
    completed,
    pending,
    overdue,
    dueSoon,
    completionPercentage,
    byStatus,
    byPriority
  };
}

/**
 * Calculates progress and task breakdown per project.
 */
export function calculateProjectStats(projects = [], tasks = []) {
  return projects.map((project) => {
    const projectTasks = tasks.filter((t) => t.projectId === project.id);
    const total = projectTasks.length;
    const completed = projectTasks.filter((t) => t.status === "completed").length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    return {
      ...project,
      taskCount: total,
      completedCount: completed,
      pendingCount: total - completed,
      progressPercentage: percentage
    };
  });
}

/**
 * Unified filter and sort handler.
 * Demonstrates immutable array methods: .filter() and .sort()
 */
export function filterAndSortTasks(tasks = [], filters = {}) {
  const {
    search = "",
    status = "all",
    priority = "all",
    projectId = "all",
    sortBy = "dueDate_asc"
  } = filters;

  return tasks
    .filter((task) => {
      // Search by title or description
      const matchesSearch =
        !search.trim() ||
        task.title.toLowerCase().includes(search.toLowerCase().trim()) ||
        (task.description && task.description.toLowerCase().includes(search.toLowerCase().trim()));

      // Status filter
      const matchesStatus = status === "all" || task.status === status;

      // Priority filter
      const matchesPriority = priority === "all" || task.priority === priority;

      // Project filter
      const matchesProject = projectId === "all" || task.projectId === projectId;

      return matchesSearch && matchesStatus && matchesPriority && matchesProject;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "dueDate_asc":
          return new Date(a.dueDate || "9999-12-31") - new Date(b.dueDate || "9999-12-31");
        case "dueDate_desc":
          return new Date(b.dueDate || "1970-01-01") - new Date(a.dueDate || "1970-01-01");
        case "createdAt_desc":
          return new Date(b.createdAt) - new Date(a.createdAt);
        case "createdAt_asc":
          return new Date(a.createdAt) - new Date(b.createdAt);
        case "priority_desc": {
          const rank = { urgent: 4, high: 3, medium: 2, low: 1 };
          return (rank[b.priority] || 0) - (rank[a.priority] || 0);
        }
        case "title_asc":
          return a.title.localeCompare(b.title);
        default:
          return 0;
      }
    });
}

export const STATUS_CONFIG = {
  to_do: {
    label: "To Do",
    colorClass: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700",
    dotClass: "bg-slate-400"
  },
  in_progress: {
    label: "In Progress",
    colorClass: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border-blue-200 dark:border-blue-800",
    dotClass: "bg-blue-500 animate-pulse"
  },
  review: {
    label: "In Review",
    colorClass: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200 dark:border-amber-800",
    dotClass: "bg-amber-500"
  },
  completed: {
    label: "Completed",
    colorClass: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    dotClass: "bg-emerald-500"
  }
};

export const PRIORITY_CONFIG = {
  low: {
    label: "Low",
    colorClass: "bg-slate-100 text-slate-600 dark:bg-slate-800/80 dark:text-slate-300 border-slate-200 dark:border-slate-700"
  },
  medium: {
    label: "Medium",
    colorClass: "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800"
  },
  high: {
    label: "High",
    colorClass: "bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300 border-orange-200 dark:border-orange-800"
  },
  urgent: {
    label: "Urgent",
    colorClass: "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800 font-semibold"
  }
};
