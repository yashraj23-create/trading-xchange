import { useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Folder,
  Pencil,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  FolderKanban
} from "lucide-react";
import { useTasks } from "../hooks/useTasks";
import { formatDate, formatDateTime, isOverdue } from "../utils/dateUtils";
import { STATUS_CONFIG, PRIORITY_CONFIG } from "../utils/taskUtils";
import { Badge } from "../components/common/Badge";
import { Button } from "../components/common/Button";
import { Modal } from "../components/common/Modal";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { TaskForm } from "../components/tasks/TaskForm";
import { EmptyState } from "../components/common/EmptyState";
import { LoadingSpinner } from "../components/common/LoadingSpinner";

/**
 * TaskDetailsPage Component.
 *
 * Teaches:
 * 1. useParams(): Reading dynamic route parameters (/tasks/:taskId)
 * 2. useNavigate(): Programmatic redirect after deletion
 * 3. Immediate partial updates: Updating status directly from a select element
 * 4. Error / 404 handling: Rendering friendly not-found view when taskId is invalid
 */
export default function TaskDetailsPage() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const {
    tasks,
    projects,
    isLoading,
    updateTask,
    deleteTask,
    toggleTaskStatus
  } = useTasks();

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Find task from global tasks state
  const task = useMemo(() => {
    return tasks.find((t) => t.id === taskId);
  }, [tasks, taskId]);

  const project = useMemo(() => {
    if (!task || !task.projectId) return null;
    return projects.find((p) => p.id === task.projectId);
  }, [task, projects]);

  if (isLoading && tasks.length === 0) {
    return <LoadingSpinner fullScreen message="Loading task details..." />;
  }

  if (!task) {
    return (
      <div className="py-12">
        <EmptyState
          icon={AlertTriangle}
          title="Task Not Found"
          description={`The task with identifier "${taskId}" could not be located. It may have been deleted.`}
          actionLabel="Back to All Tasks"
          onAction={() => navigate("/tasks")}
          actionIcon={ArrowLeft}
        />
      </div>
    );
  }

  const isDone = task.status === "completed";
  const overdue = isOverdue(task.dueDate, task.status);
  const statusCfg = STATUS_CONFIG[task.status] || STATUS_CONFIG.to_do;
  const priorityCfg = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium;

  const handleStatusChange = async (newStatus) => {
    try {
      await updateTask(task.id, { status: newStatus });
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  };

  const handleEditSubmit = async (values) => {
    setIsSubmitting(true);
    try {
      await updateTask(task.id, values);
      setIsEditModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    setIsSubmitting(true);
    try {
      await deleteTask(task.id);
      navigate("/tasks");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 text-left">
      {/* Back button and Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            icon={Pencil}
            onClick={() => setIsEditModalOpen(true)}
          >
            Edit Task
          </Button>
          <Button
            variant="danger"
            size="sm"
            icon={Trash2}
            onClick={() => setIsDeleteConfirmOpen(true)}
          >
            Delete
          </Button>
        </div>
      </div>

      {/* Main Task Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-6">
        {/* Status & Priority Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Status:
            </span>
            <select
              value={task.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 py-1.5 px-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="to_do">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="review">In Review</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Badge className={priorityCfg.colorClass}>{priorityCfg.label} Priority</Badge>
            <Badge dot dotClass={statusCfg.dotClass} className={statusCfg.colorClass}>
              {statusCfg.label}
            </Badge>
          </div>
        </div>

        {/* Title & Description */}
        <div>
          <h1
            className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${
              isDone
                ? "line-through text-slate-400 dark:text-slate-500"
                : "text-slate-900 dark:text-white"
            }`}
          >
            {task.title}
          </h1>

          <div className="mt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
              Description & Specifications
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line bg-slate-50/50 dark:bg-slate-800/40 p-5 rounded-2xl border border-slate-100 dark:border-slate-800/80">
              {task.description || "No detailed description provided for this task."}
            </p>
          </div>
        </div>

        {/* Relational Metadata Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          {/* Associated Project */}
          <div className="p-4 rounded-2xl bg-slate-50/50 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800/60">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-1.5">
              <FolderKanban className="w-3.5 h-3.5 text-indigo-500" />
              <span>Project</span>
            </div>
            {project ? (
              <Link
                to={`/tasks?projectId=${project.id}`}
                className="text-sm font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1.5 transition-colors"
              >
                <span>{project.name}</span>
              </Link>
            ) : (
              <span className="text-sm text-slate-400">Unassigned</span>
            )}
          </div>

          {/* Due Date & Overdue Indicator */}
          <div className="p-4 rounded-2xl bg-slate-50/50 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800/60">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-1.5">
              <Calendar className="w-3.5 h-3.5 text-indigo-500" />
              <span>Deadline</span>
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <span>{formatDate(task.dueDate)}</span>
              {overdue && (
                <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60">
                  Overdue
                </span>
              )}
            </div>
          </div>

          {/* Creation Timestamp */}
          <div className="p-4 rounded-2xl bg-slate-50/50 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800/60">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-1.5">
              <Clock className="w-3.5 h-3.5 text-indigo-500" />
              <span>Created On</span>
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              {formatDateTime(task.createdAt)}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Task"
        subtitle={`Update attributes for "${task.title}"`}
      >
        <TaskForm
          projects={projects}
          taskToEdit={task}
          onSubmit={handleEditSubmit}
          onCancel={() => setIsEditModalOpen(false)}
          isLoading={isSubmitting}
        />
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isDeleteConfirmOpen}
        onClose={() => setIsDeleteConfirmOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Task"
        message={`Are you sure you want to permanently delete "${task.title}"?`}
        confirmText="Delete Task"
        isLoading={isSubmitting}
      />
    </div>
  );
}
