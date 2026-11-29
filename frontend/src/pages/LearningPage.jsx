import { useState, useMemo } from "react";
import { Search, GraduationCap, Sparkles, Filter, X } from "lucide-react";
import { LEARNING_CATEGORIES, CONCEPTS_DATA } from "../data/learningConcepts";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { ProgressTracker } from "../components/learning/ProgressTracker";
import { ConceptCard } from "../components/learning/ConceptCard";
import { ConceptModal } from "../components/learning/ConceptModal";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { EmptyState } from "../components/common/EmptyState";

/**
 * LearningPage Component.
 *
 * Teaches:
 * 1. Building a rich interactive curriculum directly inside a frontend application
 * 2. Multi-facet search and category filtering
 * 3. Persisting learning checklist progress in localStorage
 * 4. Modal deep-dives for code analysis
 */
export default function LearningPage() {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeConcept, setActiveConcept] = useState(null);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);

  // Persist set of learned concept IDs in localStorage
  const [learnedIds, setLearnedIds] = useLocalStorage("reactlab_learning_progress", [
    "components-and-jsx",
    "props-and-destructuring"
  ]);

  const toggleLearned = (conceptId) => {
    setLearnedIds((prev) => {
      if (prev.includes(conceptId)) {
        return prev.filter((id) => id !== conceptId);
      } else {
        return [...prev, conceptId];
      }
    });
  };

  const handleResetProgress = () => {
    setIsResetConfirmOpen(true);
  };

  const handleConfirmReset = () => {
    setLearnedIds([]);
  };

  // Filter concepts by search and category
  const filteredConcepts = useMemo(() => {
    return CONCEPTS_DATA.filter((concept) => {
      const matchesCategory =
        selectedCategory === "all" || concept.category === selectedCategory;

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        concept.name.toLowerCase().includes(q) ||
        concept.simpleExplanation.toLowerCase().includes(q) ||
        concept.filePath.toLowerCase().includes(q);

      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="space-y-8">
      {/* Interactive Progress Banner */}
      <ProgressTracker
        totalConcepts={CONCEPTS_DATA.length}
        learnedCount={learnedIds.length}
        onResetProgress={handleResetProgress}
      />

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-4">
        {/* Search Row */}
        <div className="relative">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search React concepts, hooks, Java comparisons, or source files..."
            className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 pl-10 pr-9 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Categories Horizontal Scroll / Wrap */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {LEARNING_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isSelected
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Concept Cards Grid */}
      {filteredConcepts.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No concepts found"
          description="Try modifying your keyword search or switch categories to explore all topics."
          actionLabel="Clear Search"
          onAction={() => {
            setSearchQuery("");
            setSelectedCategory("all");
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredConcepts.map((concept) => (
            <ConceptCard
              key={concept.id}
              concept={concept}
              isLearned={learnedIds.includes(concept.id)}
              onToggleLearned={toggleLearned}
              onOpenDetails={setActiveConcept}
            />
          ))}
        </div>
      )}

      {/* Deep-Dive Modal for Selected Concept */}
      <ConceptModal
        concept={activeConcept}
        isOpen={!!activeConcept}
        onClose={() => setActiveConcept(null)}
        isLearned={activeConcept ? learnedIds.includes(activeConcept.id) : false}
        onToggleLearned={toggleLearned}
      />

      {/* Confirm Progress Reset Dialog */}
      <ConfirmDialog
        isOpen={isResetConfirmOpen}
        onClose={() => setIsResetConfirmOpen(false)}
        onConfirm={handleConfirmReset}
        title="Reset Progress"
        message="Are you sure you want to reset your mastered concepts checklist? You can re-mark them at any time."
        confirmText="Reset Progress"
      />
    </div>
  );
}
