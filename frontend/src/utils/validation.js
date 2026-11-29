/**
 * Form validation functions demonstrating controlled input verification.
 * In a Spring Boot app, this pairs with Jakarta Bean Validation:
 * @NotBlank, @Size(min = 3, max = 100), @FutureOrPresent, etc.
 */

export function validateTask(values) {
  const errors = {};

  if (!values.title || values.title.trim().length === 0) {
    errors.title = "Task title is required.";
  } else if (values.title.trim().length < 3) {
    errors.title = "Task title must be at least 3 characters long.";
  } else if (values.title.length > 100) {
    errors.title = "Task title cannot exceed 100 characters.";
  }

  if (values.description && values.description.length > 500) {
    errors.description = "Description cannot exceed 500 characters.";
  }

  if (!values.projectId) {
    errors.projectId = "Please select an associated project.";
  }

  if (!values.dueDate) {
    errors.dueDate = "Due date is required.";
  }

  const validStatuses = ["to_do", "in_progress", "review", "completed"];
  if (!validStatuses.includes(values.status)) {
    errors.status = "Please choose a valid status.";
  }

  const validPriorities = ["low", "medium", "high", "urgent"];
  if (!validPriorities.includes(values.priority)) {
    errors.priority = "Please choose a valid priority level.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

export function validateProject(values) {
  const errors = {};

  if (!values.name || values.name.trim().length === 0) {
    errors.name = "Project name is required.";
  } else if (values.name.trim().length < 2) {
    errors.name = "Project name must be at least 2 characters long.";
  } else if (values.name.length > 50) {
    errors.name = "Project name cannot exceed 50 characters.";
  }

  if (values.description && values.description.length > 300) {
    errors.description = "Project description cannot exceed 300 characters.";
  }

  if (!values.color) {
    errors.color = "Please pick a project color.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}
