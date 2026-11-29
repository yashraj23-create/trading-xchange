import React from "react";
import {
  CheckSquare,
  Clock,
  AlertTriangle,
  TrendingUp,
  FolderKanban,
  Sparkles
} from "lucide-react";
import { useTasks } from "../hooks/useTasks";
import { StatCard } from "../components/dashboard/StatCard";
import { RecentTasks } from "../components/dashboard/RecentTasks";
import { StatusDistribution } from "../components/dashboard/StatusDistribution";
import { UpcomingDeadlines } from "../components/dashboard/UpcomingDeadlines";
import { LoadingSpinner } from "../components/common/LoadingSpinner";
import { ErrorMessage } from "../components/common/ErrorMessage";

/**
 * DashboardPage Component.
 *
 * Teaches:
 * 1. Single source of truth: all statistics computed dynamically from live tasks (no hardcoding!)
 * 2. Component decomposition: cleanly breaking a large dashboard into StatCard, RecentTasks, StatusDistribution
 * 3. Handling asynchronous loading and error boundaries gracefully
 */
export default function DashboardPage() {
  const {
    tasks,
    projects,
    stats,
    isLoading,
    error,
    loadData,
    toggleTaskStatus
  } = useTasks();

  if (isLoading && tasks.length === 0) {
    return <LoadingSpinner fullScreen message="Loading dashboard metrics..." />;
  }

  if (error && tasks.length === 0) {
    return (
      <ErrorMessage
        title="Failed to load dashboard"
        message={error}
        onRetry={loadData}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            System Overview
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Real-time analytics and task velocity across {projects.length} active projects
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800 text-xs font-semibold self-start sm:self-auto">
          <Sparkles className="w-4 h-4 text-indigo-500" />
          <span>Sprint October 2026</span>
        </div>
      </div>

      {/* Top Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Tasks"
          value={stats.total}
          subtitle={`Across ${projects.length} projects`}
          icon={CheckSquare}
          colorClass="text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 dark:text-indigo-400"
        />

        <StatCard
          title="Completed"
          value={stats.completed}
          subtitle={`${stats.completionPercentage}% of total tasks`}
          icon={TrendingUp}
          badgeText="Delivered"
          badgeType="success"
          progress={stats.completionPercentage}
          colorClass="text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400"
        />

        <StatCard
          title="Pending"
          value={stats.pending}
          subtitle={`${stats.byStatus.in_progress} in progress`}
          icon={Clock}
          badgeText={stats.pending > 0 ? "Active" : "Clear"}
          badgeType={stats.pending > 0 ? "warning" : "success"}
          colorClass="text-amber-600 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-400"
        />

        <StatCard
          title="Overdue"
          value={stats.overdue}
          subtitle={stats.overdue === 0 ? "No overdue tasks!" : "Requires immediate action"}
          icon={AlertTriangle}
          badgeText={stats.overdue > 0 ? "Urgent" : "Good"}
          badgeType={stats.overdue > 0 ? "danger" : "success"}
          colorClass={
            stats.overdue > 0
              ? "text-rose-600 bg-rose-50 dark:bg-rose-950/40 dark:text-rose-400"
              : "text-slate-600 bg-slate-50 dark:bg-slate-800 dark:text-slate-400"
          }
        />
      </div>

      {/* Middle Grid: Status Distribution & Upcoming Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <StatusDistribution stats={stats} />
        </div>
        <div className="lg:col-span-2">
          <UpcomingDeadlines tasks={tasks} projects={projects} />
        </div>
      </div>

      {/* Bottom Section: Recent Tasks */}
      <div>
        <RecentTasks
          tasks={tasks}
          projects={projects}
          onToggleStatus={toggleTaskStatus}
        />
      </div>
    </div>
  );
}
