import React from "react";
import { Loader2 } from "lucide-react";

/**
 * Reusable LoadingSpinner component.
 * Demonstrates conditional rendering of loading feedback.
 */
export function LoadingSpinner({
  size = "md",
  message = "Loading...",
  fullScreen = false,
  className = ""
}) {
  const sizeMap = {
    sm: "w-5 h-5",
    md: "w-8 h-8",
    lg: "w-12 h-12"
  };

  const content = (
    <div className={`flex flex-col items-center justify-center gap-3 ${className}`}>
      <Loader2 className={`${sizeMap[size] || sizeMap.md} animate-spin text-indigo-600 dark:text-indigo-400`} />
      {message && (
        <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
          {message}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-[50vh] w-full flex items-center justify-center">
        {content}
      </div>
    );
  }

  return content;
}
