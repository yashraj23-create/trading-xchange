import { useState, useEffect, useRef } from "react";
import { Input } from "../common/Input";
import { Select } from "../common/Select";
import { Button } from "../common/Button";
import { validateTask } from "../../utils/validation";
import { toInputDateFormat } from "../../utils/dateUtils";

/**
 * TaskForm Component.
 *
 * Teaches:
 * 1. Controlled Components: React state is the "single source of truth" for all input elements
 * 2. useRef: Automatically focusing the title input as soon as the modal mounts
 * 3. Form Validation: Validating required fields before submission and displaying inline errors
 * 4. e.preventDefault(): Stopping browser page reload on form submit
 * 5. Reusability: Seamlessly handles both "Create" and "Edit" modes via taskToEdit prop
 */
export function TaskForm({
  projects = [],
  taskToEdit = null,
  onSubmit,
  onCancel,
  isLoading = false
}) {
  // 1. Controlled Form State
  const [values, setValues] = useState({
    title: "",
    description: "",
    projectId: projects[0]?.id || "",
    status: "to_do",
    priority: "medium",
    dueDate: toInputDateFormat(new Date(Date.now() + 86400000 * 3)) // default 3 days ahead
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // 2. useRef to imperatively focus the title input when the component mounts
  const titleInputRef = useRef(null);

  useEffect(() => {
    // Focus the title input when form renders
    if (titleInputRef.current) {
      titleInputRef.current.focus();
    }
  }, []);

  // Populate form if editing an existing task
  useEffect(() => {
    if (taskToEdit) {
      setValues({
        title: taskToEdit.title || "",
        description: taskToEdit.description || "",
        projectId: taskToEdit.projectId || projects[0]?.id || "",
        status: taskToEdit.status || "to_do",
        priority: taskToEdit.priority || "medium",
        dueDate: toInputDateFormat(taskToEdit.dueDate)
      });
    }
  }, [taskToEdit, projects]);

  // Generic controlled change handler
  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({
      ...prev,
      [name]: value
    }));

    // Clear validation error on change if already touched
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: null
      }));
    }
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const validation = validateTask(values);
    if (validation.errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: validation.errors[name] }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Mark all as touched
    setTouched({
      title: true,
      description: true,
      projectId: true,
      status: true,
      priority: true,
      dueDate: true
    });

    const validation = validateTask(values);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    try {
      await onSubmit(values);
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        submit: err.message || "Failed to save task"
      }));
    }
  };

  const projectOptions = projects.map((p) => ({
    value: p.id,
    label: p.name
  }));

  const statusOptions = [
    { value: "to_do", label: "To Do" },
    { value: "in_progress", label: "In Progress" },
    { value: "review", label: "In Review" },
    { value: "completed", label: "Completed" }
  ];

  const priorityOptions = [
    { value: "low", label: "Low Priority" },
    { value: "medium", label: "Medium Priority" },
    { value: "high", label: "High Priority" },
    { value: "urgent", label: "Urgent Priority" }
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-left">
      {errors.submit && (
        <div className="p-3 text-xs rounded-lg bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
          {errors.submit}
        </div>
      )}

      {/* Title Input with useRef */}
      <Input
        ref={titleInputRef}
        label="Task Title"
        name="title"
        placeholder="e.g. Implement Spring Security JWT filter"
        value={values.title}
        onChange={handleChange}
        onBlur={handleBlur}
        error={touched.title ? errors.title : null}
        required
      />

      {/* Description Textarea */}
      <div className="space-y-1.5">
        <label
          htmlFor="task-description"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider"
        >
          Description
        </label>
        <textarea
          id="task-description"
          name="description"
          rows={3}
          value={values.description}
          onChange={handleChange}
          placeholder="Brief details, acceptance criteria, or technical notes..."
          className="block w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 px-3.5 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-colors"
        />
        {errors.description && (
          <p className="text-xs text-rose-600 mt-1">{errors.description}</p>
        )}
      </div>

      {/* Project & Due Date Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select
          label="Project"
          name="projectId"
          value={values.projectId}
          onChange={handleChange}
          options={projectOptions}
          error={touched.projectId ? errors.projectId : null}
          required
        />

        <Input
          label="Due Date"
          name="dueDate"
          type="date"
          value={values.dueDate}
          onChange={handleChange}
          onBlur={handleBlur}
          error={touched.dueDate ? errors.dueDate : null}
          required
        />
      </div>

      {/* Status & Priority Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select
          label="Initial Status"
          name="status"
          value={values.status}
          onChange={handleChange}
          options={statusOptions}
        />

        <Select
          label="Priority Level"
          name="priority"
          value={values.priority}
          onChange={handleChange}
          options={priorityOptions}
        />
      </div>

      {/* Form Action Buttons */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
        <Button variant="secondary" onClick={onCancel} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" isLoading={isLoading}>
          {taskToEdit ? "Update Task" : "Create Task"}
        </Button>
      </div>
    </form>
  );
}
