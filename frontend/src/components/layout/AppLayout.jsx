import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Navbar } from "./Navbar";
import { Modal } from "../common/Modal";
import { TaskForm } from "../tasks/TaskForm";
import { ErrorBoundary } from "../common/ErrorBoundary";
import { useTasks } from "../../hooks/useTasks";

/**
 * Root AppLayout component.
 *
 * Teaches:
 * 1. Layout composition: persistent Sidebar & Navbar wrapping the routed <Outlet />
 * 2. Lifting state up: mobile menu open/close & quick task modal state managed at layout level
 * 3. Error Boundary wrapping: protecting the entire application view from catastrophic render exceptions
 */
export function AppLayout() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const { projects, createTask } = useTasks();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreateTask = async (taskData) => {
    setIsSubmitting(true);
    try {
      await createTask(taskData);
      setIsCreateModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-900 transition-colors duration-200">
      {/* Sidebar Navigation */}
      <Sidebar
        mobileOpen={mobileSidebarOpen}
        setMobileOpen={setMobileSidebarOpen}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        <Navbar
          onOpenMobileMenu={() => setMobileSidebarOpen(true)}
          onOpenCreateTask={() => setIsCreateModalOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>

      {/* Global Quick Create Task Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create New Task"
        subtitle="Add a new task to your sprint or backlog"
      >
        <TaskForm
          projects={projects}
          onSubmit={handleCreateTask}
          onCancel={() => setIsCreateModalOpen(false)}
          isLoading={isSubmitting}
        />
      </Modal>
    </div>
  );
}
