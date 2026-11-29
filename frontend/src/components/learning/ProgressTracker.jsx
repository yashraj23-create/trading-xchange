import React from "react";
import { GraduationCap, Award, RotateCcw } from "lucide-react";
import { Button } from "../common/Button";

/**
 * ProgressTracker Component.
 *
 * Teaches:
 * 1. Deriving progress metrics from array states
 * 2. Visual feedback with dynamic width Tailwind styles
 */
export function ProgressTracker({
  totalConcepts = 0,
  learnedCount = 0,
  onResetProgress
}) {
  const percentage =
    totalConcepts > 0 ? Math.round((learnedCount / totalConcepts) * 100) : 0;

  return (
    <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
      {/* Background glow decoration */}
      <div className="absolute -top-12 -right-12 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-semibold backdrop-blur-xs">
            <GraduationCap className="w-4 h-4" />
            <span>React for Java Developers Curriculum</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Your React Mastery Progress
          </h2>

          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
            Every core React concept is connected directly to working code inside this TaskFlow
            application. Click any concept below to study its code, execution model, and interview questions.
          </p>
        </div>

        {/* Metric Badge */}
        <div className="flex flex-col sm:flex-row items-center gap-4 bg-white/5 border border-white/10 rounded-2xl p-4.5 backdrop-blur-xs shrink-0 w-full md:w-auto justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-300 text-slate-900 flex items-center justify-center font-black text-lg shadow-md">
              <Award className="w-6 h-6 text-slate-900" />
            </div>
            <div>
              <div className="text-2xl font-black tracking-tight">
                {learnedCount} / {totalConcepts}
              </div>
              <div className="text-xs text-slate-300 font-medium">
                Concepts Mastered
              </div>
            </div>
          </div>

          {learnedCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              icon={RotateCcw}
              onClick={onResetProgress}
              className="text-white/70 hover:text-white hover:bg-white/10 text-xs"
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-6 pt-6 border-t border-white/10">
        <div className="flex justify-between items-center text-xs font-semibold mb-2">
          <span className="text-indigo-200">Overall Course Completion</span>
          <span className="text-amber-300 font-bold text-sm">{percentage}%</span>
        </div>

        <div className="w-full bg-white/10 h-3 rounded-full overflow-hidden p-0.5">
          <div
            className="h-full bg-gradient-to-r from-amber-400 via-indigo-400 to-emerald-400 rounded-full transition-all duration-700 ease-out shadow-sm"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    </div>
  );
}
