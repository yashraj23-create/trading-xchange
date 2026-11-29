import { useState, useEffect, useRef } from "react";
import { Input } from "../common/Input";
import { Button } from "../common/Button";
import { validateProject } from "../../utils/validation";

const PRESET_COLORS = [
  { label: "Indigo", hex: "#6366f1" },
  { label: "Emerald", hex: "#10b981" },
  { label: "Amber", hex: "#f59e0b" },
  { label: "Purple", hex: "#8b5cf6" },
  { label: "Rose", hex: "#f43f5e" },
  { label: "Cyan", hex: "#06b6d4" },
  { label: "Blue", hex: "#3b82f6" }
];

/**
 * ProjectForm Component.
 *
 * Teaches:
 * 1. Controlled forms with custom UI widgets (color picker swatch selector)
 * 2. Form state immutability
 * 3. useRef auto-focusing on mount
 */
export function ProjectForm({
  projectToEdit = null,
  onSubmit,
  onCancel,
  isLoading = false
}) {
  const [values, setValues] = useState({
    name: "",
    description: "",
    color: "#6366f1"
  });

  const [errors, setErrors] = useState({});
  const nameInputRef = useRef(null);

  useEffect(() => {
    if (nameInputRef.current) {
      nameInputRef.current.focus();
    }
  }, []);

  useEffect(() => {
    if (projectToEdit) {
      setValues({
        name: projectToEdit.name || "",
        description: projectToEdit.description || "",
        color: projectToEdit.color || "#6366f1"
      });
    }
  }, [projectToEdit]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateProject(values);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    try {
      await onSubmit(values);
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        submit: err.message || "Failed to save project"
      }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-left">
      {errors.submit && (
        <div className="p-3 text-xs rounded-lg bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
          {errors.submit}
        </div>
      )}

      <Input
        ref={nameInputRef}
        label="Project Name"
        name="name"
        placeholder="e.g. Microservices Migration"
        value={values.name}
        onChange={handleChange}
        error={errors.name}
        required
      />

      <div className="space-y-1.5">
        <label
          htmlFor="proj-desc"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider"
        >
          Description
        </label>
        <textarea
          id="proj-desc"
          name="description"
          rows={3}
          value={values.description}
          onChange={handleChange}
          placeholder="What is the mission or scope of this project?"
          className="block w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 px-3.5 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-colors"
        />
        {errors.description && (
          <p className="text-xs text-rose-600 mt-1">{errors.description}</p>
        )}
      </div>

      {/* Color Swatch Picker */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
          Theme Color
        </label>
        <div className="flex items-center gap-2.5 pt-1">
          {PRESET_COLORS.map((c) => (
            <button
              key={c.hex}
              type="button"
              onClick={() => setValues((prev) => ({ ...prev, color: c.hex }))}
              style={{ backgroundColor: c.hex }}
              className={`w-7 h-7 rounded-full transition-transform active:scale-95 ${
                values.color === c.hex
                  ? "ring-3 ring-offset-2 ring-indigo-500 dark:ring-offset-slate-900 scale-110 shadow-sm"
                  : "opacity-80 hover:opacity-100"
              }`}
              title={c.label}
              aria-label={c.label}
            />
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
        <Button variant="secondary" onClick={onCancel} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" isLoading={isLoading}>
          {projectToEdit ? "Update Project" : "Create Project"}
        </Button>
      </div>
    </form>
  );
}
