import { forwardRef } from "react";

/**
 * Reusable Input component using React.forwardRef.
 *
 * Teaches:
 * 1. forwardRef: How parent components can pass a ref down to a native DOM element
 * 2. Controlled component input handling (value + onChange)
 * 3. Accessibility: htmlFor, aria-invalid, aria-describedby
 * 4. Conditional styling based on error state
 */
export const Input = forwardRef(function Input(
  {
    label,
    id,
    name,
    type = "text",
    value,
    onChange,
    placeholder = "",
    error,
    helperText,
    required = false,
    disabled = false,
    icon: Icon,
    className = "",
    ...props
  },
  ref
) {
  const inputId = id || name;

  return (
    <div className="w-full space-y-1.5 text-left">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider"
        >
          {label} {required && <span className="text-rose-500 font-bold">*</span>}
        </label>
      )}

      <div className="relative rounded-lg shadow-sm">
        {Icon && (
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <Icon className="w-4 h-4" />
          </div>
        )}

        <input
          ref={ref}
          id={inputId}
          name={name}
          type={type}
          value={value ?? ""}
          onChange={onChange}
          disabled={disabled}
          placeholder={placeholder}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={`block w-full rounded-lg border text-sm transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:bg-slate-100 disabled:cursor-not-allowed dark:disabled:bg-slate-800 ${
            Icon ? "pl-9.5 pr-3.5" : "px-3.5"
          } py-2 ${
            error
              ? "border-rose-400 text-rose-900 placeholder-rose-300 focus:border-rose-500 focus:ring-rose-500 bg-rose-50/30 dark:bg-rose-950/20 dark:border-rose-600 dark:text-rose-200"
              : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-indigo-500 focus:ring-indigo-500"
          } ${className}`}
          {...props}
        />
      </div>

      {error ? (
        <p id={`${inputId}-error`} className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1 mt-1 font-medium">
          <span>•</span> {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{helperText}</p>
      ) : null}
    </div>
  );
});
