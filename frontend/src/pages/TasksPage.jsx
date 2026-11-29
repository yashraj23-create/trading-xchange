import { useState, useMemo, useCallback, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { useTasks } from "../hooks/useTasks";
import { useDebounce } from "../hooks/useDebounce";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { filterAndSortTasks } from "../utils/taskUtils";
import { TaskFilters } from "../components/tasks/TaskFilters";
import { TaskList } from "../components/tasks/TaskList";
import { TaskForm } from "../components/tasks/TaskForm";
import { Modal } from "../components/common/Modal";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { Button } from "../components/common/Button";
import { LoadingSpinner } from "../components/common/LoadingSpinner";

/**
 * TasksPage Component.
 *
 * Teaches:
 * 1. Multi-criteria state filtering: Search + Status + Priority + Project + Sort
 * 2. useSearchParams: Synchronizing filter state with URL parameters (e.g., ?projectId=proj-1)
 * 3. useDebounce: Throttling high-frequency search input keystrokes
 * 4. useMemo: Preventing expensive re-filtering calculations when unrelated state updates
 * 5. CRUD orchestration: Modals, Form validation, and confirmation dialogs
 */
export default function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    tasks,
    projects,
    isLoading,
    createTask,
    updateTask,
    deleteTask,
    toggleTaskStatus
  } = useTasks();

  // Retrieve user's preferred view mode (list or grid) from localStorage
  const [savedSettings] = useLocalStorage("reactlab_settings", {
    defaultView: "list"
  });
  const [viewMode, setViewMode] = useState(savedSettings.defaultView || "list");

  // Filters State
  const initialProjectId = searchParams.get("projectId") || "all";
  const [filters, setFilters] = useState({
    search: "",
    status: "all",
    priority: "all",
    projectId: initialProjectId,
    sortBy: "dueDate_asc"
  });

  // Sync with searchParams if navigated with ?projectId=
  useEffect(() => {
    const pId = searchParams.get("projectId");
    if (pId && pId !== filters.projectId) {
      setFilters((prev) => ({ ...prev, projectId: pId }));
    }
  }, [searchParams]);

  // Debounce search input by 250ms to optimize filtering performance
  const debouncedSearch = useDebounce(filters.search, 250);

  // Memoize filtered and sorted task collection
  const filteredTasks = useMemo(() => {
    return filterAndSortTasks(tasks, {
      ...filters,
      search: debouncedSearch
    });
  }, [tasks, filters, debouncedSearch]);

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState(null);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Handlers
  const handleOpenCreate = () => {
    setTaskToEdit(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = useCallback((task) => {
    setTaskToEdit(task);
    setIsFormModalOpen(true);
  }, []);

  const handleOpenDelete = useCallback((task) => {
    setTaskToDelete(task);
  }, []);

  const handleFormSubmit = async (values) => {
    setIsSubmitting(true);
    try {
      if (taskToEdit) {
        await updateTask(taskToEdit.id, values);
      } else {
        await createTask(values);
      }
      setIsFormModalOpen(false);
      setTaskToEdit(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!taskToDelete) return;
    setIsSubmitting(true);
    try {
      await deleteTask(taskToDelete.id);
      setTaskToDelete(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetFilters = () => {
    setFilters({
      search: "",
      status: "all",
      priority: "all",
      projectId: "all",
      sortBy: "dueDate_asc"
    });
    setSearchParams({});
  };

  if (isLoading && tasks.length === 0) {
    return <LoadingSpinner fullScreen message="Loading tasks..." />;
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            All Tasks
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage, filter, and track deliverables ({filteredTasks.length} matching{" "}
            {filteredTasks.length === 1 ? "task" : "tasks"})
          </p>
        </div>

        <Button
          variant="primary"
          icon={Plus}
          onClick={handleOpenCreate}
          className="self-start sm:self-auto font-semibold"
        >
          Create Task
        </Button>
      </div>

      {/* Multi-Criteria Filters & View Switcher */}
      <TaskFilters
        filters={filters}
        onChange={setFilters}
        onReset={handleResetFilters}
        projects={projects}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {/* Task Collection (List or Grid) */}
      <TaskList
        tasks={filteredTasks}
        projects={projects}
        viewMode={viewMode}
        onToggleStatus={toggleTaskStatus}
        onEdit={handleOpenEdit}
        onDelete={handleOpenDelete}
        onOpenCreate={handleOpenCreate}
      />

      {/* Create / Edit Task Modal */}
      <Modal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setTaskToEdit(null);
        }}
        title={taskToEdit ? "Edit Task" : "Create New Task"}
        subtitle={
          taskToEdit
            ? `Update properties for "${taskToEdit.title}"`
            : "Fill in task details and deadline"
        }
      >
        <TaskForm
          projects={projects}
          taskToEdit={taskToEdit}
          onSubmit={handleFormSubmit}
          onCancel={() => {
            setIsFormModalOpen(false);
            setTaskToEdit(null);
          }}
          isLoading={isSubmitting}
        />
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        isOpen={!!taskToDelete}
        onClose={() => setTaskToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Task"
        message={`Are you sure you want to permanently delete "${taskToDelete?.title}"? This action cannot be undone.`}
        confirmText="Delete Task"
        isLoading={isSubmitting}
      />
    </div>
  );
}
