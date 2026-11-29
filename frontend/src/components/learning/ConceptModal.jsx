import React from "react";
import { Modal } from "../common/Modal";
import { Badge } from "../common/Badge";
import {
  FileCode2,
  CheckCircle2,
  AlertOctagon,
  Sparkles,
  HelpCircle,
  PlayCircle,
  Lightbulb,
  ExternalLink
} from "lucide-react";

/**
 * ConceptModal Component.
 * Presents all 10 pedagogical requirements for each React concept.
 */
export function ConceptModal({
  concept,
  isOpen,
  onClose,
  isLearned,
  onToggleLearned
}) {
  if (!concept) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={concept.name}
      subtitle={`Category: ${concept.category.toUpperCase()} • Implemented in ${concept.filePath}`}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-6 text-left py-2">
        {/* Learned Status Action Banner */}
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
              Concept Mastery:
            </span>
            <Badge variant={isLearned ? "success" : "default"}>
              {isLearned ? "Mastered" : "In Progress"}
            </Badge>
          </div>
          <button
            type="button"
            onClick={() => onToggleLearned(concept.id)}
            className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
              isLearned
                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                : "bg-indigo-600 text-white hover:bg-indigo-700"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isLearned ? "Mark as Unlearned" : "Mark as Learned"}</span>
          </button>
        </div>

        {/* 1 & 2: Simple Explanation */}
        <section className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
            <Lightbulb className="w-4 h-4" />
            1. Core Explanation (Mental Model for Java Developers)
          </h4>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
            {concept.simpleExplanation}
          </p>
        </section>

        {/* 3: Why it is Needed */}
        <section className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            2. Why is this concept essential?
          </h4>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
            {concept.whyNeeded}
          </p>
        </section>

        {/* 4 & 5: Implementation File & Live Code Snippet */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
              <FileCode2 className="w-4 h-4" />
              3. Implementation in ReactLab
            </h4>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
              {concept.filePath}
            </span>
          </div>

          <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-slate-950 text-slate-100 font-mono text-xs shadow-inner">
            <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
              <span>{concept.filePath}</span>
              <span className="text-[10px] text-indigo-400 uppercase font-semibold">
                ReactLab Source Code
              </span>
            </div>
            <pre className="p-4 overflow-x-auto leading-relaxed text-slate-200">
              <code>{concept.codeSnippet}</code>
            </pre>
          </div>
        </section>

        {/* 6: Line-by-Line Breakdown */}
        <section className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            4. Line-by-Line Breakdown
          </h4>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
            {concept.importantLines}
          </p>
        </section>

        {/* 7: Runtime Execution Flow */}
        <section className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
            <PlayCircle className="w-4 h-4" />
            5. What Happens When This Executes
          </h4>
          <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800 whitespace-pre-line font-mono">
            {concept.executionFlow}
          </div>
        </section>

        {/* 8: Common Mistakes & Pitfalls */}
        <section className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
            <AlertOctagon className="w-4 h-4" />
            6. Common Pitfalls to Avoid
          </h4>
          <p className="text-xs sm:text-sm text-rose-900 dark:text-rose-200 leading-relaxed bg-rose-50/60 dark:bg-rose-950/20 p-4 rounded-xl border border-rose-200 dark:border-rose-900/50 whitespace-pre-line">
            {concept.commonMistakes}
          </p>
        </section>

        {/* 9: Hands-On Exercise */}
        <section className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            7. Hands-on Exercise
          </h4>
          <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed bg-emerald-50/30 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/50">
            <p className="font-semibold text-emerald-900 dark:text-emerald-200 mb-1">
              Challenge:
            </p>
            <p>{concept.exercise}</p>
          </div>
        </section>

        {/* 10: Interview Question */}
        <section className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
            <HelpCircle className="w-4 h-4" />
            8. Senior React Interview Question
          </h4>
          <div className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 bg-amber-50/40 dark:bg-amber-950/20 p-4 rounded-xl border border-amber-200 dark:border-amber-900/50">
            <p className="font-bold text-amber-900 dark:text-amber-300 mb-1">
              Q: {concept.interviewQuestion}
            </p>
            <p className="text-xs text-amber-800/80 dark:text-amber-400 mt-2 italic">
              Hint: Think about how React's Virtual DOM reconciliation engine works and compare it to Java OOP memory references.
            </p>
          </div>
        </section>
      </div>
    </Modal>
  );
}
