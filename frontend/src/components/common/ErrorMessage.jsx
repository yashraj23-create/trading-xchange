import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "./Button";

/**
 * Reusable ErrorMessage banner/card.
 * Teaches:
 * 1. Presenting user-facing errors clearly
 * 2. Providing a recovery/retry callback
 */
export function ErrorMessage({
  title = "Something went wrong",
  message,
  onRetry,
  className = ""
}) {
  return (
    <div
      className={`rounded-xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-900/50 dark:bg-rose-950/20 text-rose-900 dark:text-rose-200 ${className}`}
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
        <div className="flex-1 space-y-1">
          <h4 className="text-sm font-semibold text-rose-900 dark:text-rose-100">
            {title}
          </h4>
          <p className="text-xs text-rose-700 dark:text-rose-300 leading-relaxed">
            {message || "An unexpected error occurred. Please try again."}
          </p>
          {onRetry && (
            <div className="pt-2">
              <Button
                variant="outline"
                size="sm"
                icon={RefreshCw}
                onClick={onRetry}
                className="bg-white hover:bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-900/30 dark:border-rose-800 dark:text-rose-200 text-xs"
              >
                Try Again
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
