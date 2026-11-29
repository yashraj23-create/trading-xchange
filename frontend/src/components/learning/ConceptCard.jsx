import React from "react";
import { CheckCircle2, Circle, BookOpen, FileCode2, ArrowRight } from "lucide-react";
import { Badge } from "../common/Badge";

/**
 * ConceptCard Component for the Learning Guide.
 *
 * Teaches:
 * 1. Progress tracking state passed via callbacks
 * 2. Visual completion state transitions
 */
export function ConceptCard({
  concept,
  isLearned,
  onToggleLearned,
  onOpenDetails
}) {
  const { name, category, simpleExplanation, filePath } = concept;

  return (
    <div
      className={`bg-white dark:bg-slate-900 rounded-2xl border p-5 transition-all duration-200 flex flex-col justify-between hover:shadow-md ${
        isLearned
          ? "border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/10"
          : "border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-800"
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <Badge
            variant={isLearned ? "success" : "primary"}
            className="capitalize"
          >
            {category}
          </Badge>

          {/* Mark as Learned Toggle Button */}
          <button
            type="button"
            onClick={() => onToggleLearned(concept.id)}
            className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full transition-colors ${
              isLearned
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200"
            }`}
            title={isLearned ? "Mark as unlearned" : "Mark as mastered"}
          >
            {isLearned ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Learned</span>
              </>
            ) : (
              <>
                <Circle className="w-3.5 h-3.5" />
                <span>Mark Learned</span>
              </>
            )}
          </button>
        </div>

        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2 leading-snug">
          {name}
        </h3>

        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed mb-4">
          {simpleExplanation}
        </p>
      </div>

      <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
        <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
          <FileCode2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <span className="truncate">{filePath}</span>
        </div>

        <button
          type="button"
          onClick={() => onOpenDetails(concept)}
          className="w-full py-2 px-3 rounded-xl bg-slate-50 hover:bg-indigo-50 dark:bg-slate-800/60 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 border border-slate-200/80 dark:border-slate-700/80 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors group"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Study Concept & Code</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>
    </div>
  );
}
