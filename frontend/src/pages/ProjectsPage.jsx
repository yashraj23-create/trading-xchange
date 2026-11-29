import { useState } from "react";
import { Plus, FolderKanban } from "lucide-react";
import { useTasks } from "../hooks/useTasks";
import { ProjectCard } from "../components/projects/ProjectCard";
import { ProjectForm } from "../components/projects/ProjectForm";
import { Modal } from "../components/common/Modal";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { Button } from "../components/common/Button";
import { EmptyState } from "../components/common/EmptyState";
import { LoadingSpinner } from "../components/common/LoadingSpinner";

/**
 * ProjectsPage Component.
 *
 * Teaches:
 * 1. Managing relational data in frontend state (Projects <-> Tasks)
 * 2. Lifting project mutations through custom hook / Context
 * 3. Safe cascade handling when parent entities are deleted
 */
export default function ProjectsPage() {
  const {
    projects,
    projectStats,
    isLoading,
    createProject,
    updateProject,
    deleteProject
  } = useTasks();

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [projectToEdit, setProjectToEdit] = useState(null);
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenCreate = () => {
    setProjectToEdit(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (project) => {
    setProjectToEdit(project);
    setIsFormModalOpen(true);
  };

  const handleOpenDelete = (project) => {
    setProjectToDelete(project);
  };

  const handleFormSubmit = async (values) => {
    setIsSubmitting(true);
    try {
      if (projectToEdit) {
        await updateProject(projectToEdit.id, values);
      } else {
        await createProject(values);
      }
      setIsFormModalOpen(false);
      setProjectToEdit(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!projectToDelete) return;
    setIsSubmitting(true);
    try {
      await deleteProject(projectToDelete.id);
      setProjectToDelete(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading && projects.length === 0) {
    return <LoadingSpinner fullScreen message="Loading projects..." />;
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Projects & Workspaces
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Organize tasks into structured repositories, initiatives, or client deliverables
          </p>
        </div>

        <Button
          variant="primary"
          icon={Plus}
          onClick={handleOpenCreate}
          className="self-start sm:self-auto font-semibold"
        >
          Create Project
        </Button>
      </div>

      {/* Projects Grid */}
      {projectStats.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects created yet"
          description="Create your first project workspace to start organizing and prioritizing tasks."
          actionLabel="Create Project"
          onAction={handleOpenCreate}
          actionIcon={Plus}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projectStats.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onEdit={handleOpenEdit}
              onDelete={handleOpenDelete}
            />
          ))}
        </div>
      )}

      {/* Create / Edit Project Modal */}
      <Modal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setProjectToEdit(null);
        }}
        title={projectToEdit ? "Edit Project" : "Create New Project"}
        subtitle={
          projectToEdit
            ? `Update properties for "${projectToEdit.name}"`
            : "Define project title, description, and color identity"
        }
      >
        <ProjectForm
          projectToEdit={projectToEdit}
          onSubmit={handleFormSubmit}
          onCancel={() => {
            setIsFormModalOpen(false);
            setProjectToEdit(null);
          }}
          isLoading={isSubmitting}
        />
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        isOpen={!!projectToDelete}
        onClose={() => setProjectToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Project"
        message={`Are you sure you want to delete "${projectToDelete?.name}"? Tasks associated with this project will be unassigned but not deleted.`}
        confirmText="Delete Project"
        isLoading={isSubmitting}
      />
    </div>
  );
}
