import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar as CalendarIcon,
  CheckCircle2,
  AlertTriangle
} from "lucide-react";
import { useTasks } from "../hooks/useTasks";
import {
  getCalendarGrid,
  formatMonthYear,
  toInputDateFormat,
  isOverdue
} from "../utils/dateUtils";
import { PRIORITY_CONFIG } from "../utils/taskUtils";
import { Modal } from "../components/common/Modal";
import { TaskForm } from "../components/tasks/TaskForm";
import { Button } from "../components/common/Button";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/**
 * CalendarPage Component.
 *
 * Teaches:
 * 1. Functional calendar algorithm: calculating dynamic calendar grid cells without heavy libraries
 * 2. State-driven date navigation: managing year/month state transitions
 * 3. Association: mapping date strings to tasks array in O(n) or indexed lookup
 * 4. Interactive UX: clicking any calendar day opens the task creation modal with that date prefilled!
 */
export default function CalendarPage() {
  const { tasks, projects, createTask } = useTasks();

  // Initialize calendar view to October 2026 (matching system reference date)
  const [viewDate, setViewDate] = useState(() => new Date(2026, 9, 1)); // 9 = October (0-indexed)

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  // Calendar matrix calculation
  const calendarDays = useMemo(() => {
    return getCalendarGrid(year, month);
  }, [year, month]);

  // Group tasks by dueDate (formatted as 'YYYY-MM-DD') for instant lookup
  const tasksByDate = useMemo(() => {
    const map = {};
    tasks.forEach((t) => {
      if (t.dueDate) {
        const dateKey = toInputDateFormat(t.dueDate);
        if (!map[dateKey]) map[dateKey] = [];
        map[dateKey].push(t);
      }
    });
    return map;
  }, [tasks]);

  // Month navigation handlers
  const handlePrevMonth = () => {
    setViewDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    setViewDate(new Date());
  };

  // Quick Create Task for selected date
  const [selectedDateForNewTask, setSelectedDateForNewTask] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCellClick = (dateString) => {
    setSelectedDateForNewTask(dateString);
  };

  const handleCreateTaskForDate = async (values) => {
    setIsSubmitting(true);
    try {
      await createTask(values);
      setSelectedDateForNewTask(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Calendar Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <CalendarIcon className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            <span>Interactive Calendar</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Visual roadmap of task delivery dates, sprints, and upcoming milestones
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={handleToday}
            className="text-xs font-semibold"
          >
            Today
          </Button>

          <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 min-w-[130px] text-center select-none">
              {formatMonthYear(year, month)}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Calendar Grid Container */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        {/* Weekday Column Headers */}
        <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-center">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              {day}
            </div>
          ))}
        </div>

        {/* 7-column Date Matrix */}
        <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800/80">
          {calendarDays.map((cell, idx) => {
            const dayTasks = tasksByDate[cell.dateString] || [];
            const isSelected = cell.dateString === selectedDateForNewTask;

            return (
              <div
                key={idx}
                onClick={() => handleCellClick(cell.dateString)}
                className={`min-h-[110px] sm:min-h-[130px] p-2 flex flex-col justify-between transition-colors cursor-pointer group relative ${
                  cell.isCurrentMonth
                    ? "bg-white dark:bg-slate-900 hover:bg-indigo-50/20 dark:hover:bg-indigo-950/20"
                    : "bg-slate-50/50 dark:bg-slate-950/40 text-slate-400 dark:text-slate-600"
                } ${isSelected ? "ring-2 ring-indigo-500 inset-0" : ""}`}
              >
                {/* Cell Header: Day Number & Add Task Quick Icon */}
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className={`inline-flex items-center justify-center text-xs font-semibold w-6 h-6 rounded-full ${
                      cell.isToday
                        ? "bg-indigo-600 text-white font-bold shadow-xs"
                        : cell.isCurrentMonth
                        ? "text-slate-700 dark:text-slate-300"
                        : "text-slate-400 dark:text-slate-600"
                    }`}
                  >
                    {cell.dayOfMonth}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCellClick(cell.dateString);
                    }}
                    className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                    title={`Add task for ${cell.dateString}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Tasks List inside Calendar Cell */}
                <div className="flex-1 space-y-1 overflow-y-auto max-h-[85px]">
                  {dayTasks.map((t) => {
                    const isDone = t.status === "completed";
                    const overdue = isOverdue(t.dueDate, t.status);
                    const priorityCfg = PRIORITY_CONFIG[t.priority] || PRIORITY_CONFIG.medium;

                    return (
                      <Link
                        key={t.id}
                        to={`/tasks/${t.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className={`block text-[11px] px-1.5 py-0.5 rounded truncate transition-all border ${
                          isDone
                            ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 line-through opacity-75"
                            : overdue
                            ? "bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-900 font-semibold"
                            : "bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 border-indigo-200/80 dark:border-indigo-800"
                        } hover:scale-[1.02] shadow-xs`}
                        title={`${t.title} (${priorityCfg.label} priority)`}
                      >
                        <div className="flex items-center gap-1 truncate">
                          {isDone ? (
                            <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                          ) : overdue ? (
                            <AlertTriangle className="w-2.5 h-2.5 text-rose-500 shrink-0" />
                          ) : (
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                t.priority === "urgent"
                                  ? "bg-rose-500"
                                  : t.priority === "high"
                                  ? "bg-orange-500"
                                  : "bg-indigo-500"
                              }`}
                            />
                          )}
                          <span className="truncate">{t.title}</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Task Creation Modal with Pre-selected Date */}
      <Modal
        isOpen={!!selectedDateForNewTask}
        onClose={() => setSelectedDateForNewTask(null)}
        title="Schedule Task"
        subtitle={`Create task with due date set to ${selectedDateForNewTask}`}
      >
        <TaskForm
          projects={projects}
          taskToEdit={{ dueDate: selectedDateForNewTask, status: "to_do", priority: "medium" }}
          onSubmit={handleCreateTaskForDate}
          onCancel={() => setSelectedDateForNewTask(null)}
          isLoading={isSubmitting}
        />
      </Modal>
    </div>
  );
}
