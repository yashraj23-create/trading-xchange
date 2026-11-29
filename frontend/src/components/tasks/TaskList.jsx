import React from "react";
import { TaskCard } from "./TaskCard";
import { EmptyState } from "../common/EmptyState";
import { CheckSquare, Plus } from "lucide-react";

/**
 * TaskList Component.
 *
 * Teaches:
 * 1. List Rendering with Array.prototype.map(): Rendering dynamic collections
 * 2. React Keys (key={task.id}): Why unique, stable IDs are mandatory for list items
 *    (Warning: Array indices cause state bleeding when items are reordered, inserted, or deleted!)
 * 3. Conditional Layouts: Switching between CSS Grid (`grid-cols-1 md:grid-cols-2 xl:grid-cols-3`) and Flex/Stack
 * 4. Empty State Fallbacks: Showing contextual empty state when items list is zero
 */
export function TaskList({
  tasks = [],
  projects = [],
  viewMode = "list",
  onToggleStatus,
  onEdit,
  onDelete,
  onOpenCreate
}) {
  const getProject = (projId) => projects.find((p) => p.id === projId);

  if (tasks.length === 0) {
    return (
      <EmptyState
        icon={CheckSquare}
        title="No tasks match your criteria"
        description="Try adjusting your search query, clearing your filters, or create a brand new task."
        actionLabel="Create Task"
        onAction={onOpenCreate}
        actionIcon={Plus}
      />
    );
  }

  if (viewMode === "grid") {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            project={getProject(task.projectId)}
            onToggleStatus={onToggleStatus}
            onEdit={onEdit}
            onDelete={onDelete}
            isGrid={true}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          project={getProject(task.projectId)}
          onToggleStatus={onToggleStatus}
          onEdit={onEdit}
          onDelete={onDelete}
          isGrid={false}
        />
      ))}
    </div>
  );
}
