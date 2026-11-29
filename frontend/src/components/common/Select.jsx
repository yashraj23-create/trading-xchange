import React from "react";

/**
 * Reusable Select component for controlled dropdowns.
 * Demonstrates:
 * 1. Array mapping for <option> rendering
 * 2. Controlled component value binding
 * 3. Error styling matching Input component
 */
export function Select({
  label,
  id,
  name,
  value,
  onChange,
  options = [],
  error,
  required = false,
  disabled = false,
  className = "",
  placeholder = "Select an option...",
  ...props
}) {
  const selectId = id || name;

  return (
    <div className="w-full space-y-1.5 text-left">
      {label && (
        <label
          htmlFor={selectId}
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider"
        >
          {label} {required && <span className="text-rose-500 font-bold">*</span>}
        </label>
      )}

      <select
        id={selectId}
        name={name}
        value={value ?? ""}
        onChange={onChange}
        disabled={disabled}
        aria-invalid={!!error}
        className={`block w-full rounded-lg border text-sm transition-colors duration-150 px-3.5 py-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-60 disabled:cursor-not-allowed ${
          error
            ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500 bg-rose-50/30 dark:bg-rose-950/20"
            : "border-slate-300 dark:border-slate-700 focus:border-indigo-500 focus:ring-indigo-500"
        } ${className}`}
        {...props}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      {error && (
        <p className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1 mt-1 font-medium">
          <span>•</span> {error}
        </p>
      )}
    </div>
  );
}
