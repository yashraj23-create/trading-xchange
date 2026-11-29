import { useState } from "react";
import {
  User,
  Palette,
  Layout,
  Database,
  Trash2,
  CheckCircle2,
  Save,
  Sun,
  Moon,
  Laptop
} from "lucide-react";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { useTheme } from "../hooks/useTheme";
import { useTasks } from "../hooks/useTasks";
import { Input } from "../components/common/Input";
import { Button } from "../components/common/Button";
import { ConfirmDialog } from "../components/common/ConfirmDialog";

/**
 * SettingsPage Component.
 *
 * Teaches:
 * 1. Synchronizing settings across localStorage and Context
 * 2. Controlled configuration forms with instant UI feedback
 * 3. Safe application data reset with destructive action confirmation
 */
export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { resetAllData } = useTasks();

  // Profile localStorage state
  const [profile, setProfile] = useLocalStorage("reactlab_profile", {
    displayName: "Java & React Engineer",
    email: "developer@reactlab.dev",
    role: "Full Stack Engineer"
  });

  // Application preferences localStorage state
  const [settings, setSettings] = useLocalStorage("reactlab_settings", {
    defaultView: "list",
    compactCards: false,
    emailAlerts: true
  });

  // Local form editing state
  const [formData, setFormData] = useState({
    displayName: profile.displayName || "",
    email: profile.email || "",
    role: profile.role || ""
  });

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [resetMessage, setResetMessage] = useState("");

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    setProfile(formData);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleResetData = () => {
    resetAllData();
    localStorage.removeItem("reactlab_learning_progress");
    setResetMessage("All application data and learning progress have been reset to defaults!");
    setTimeout(() => setResetMessage(""), 4000);
  };

  return (
    <div className="max-w-4xl space-y-8 text-left">
      {/* Page Title */}
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Application Settings
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Customize your profile, dashboard view preferences, and local mock database
        </p>
      </div>

      {resetMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 text-xs sm:text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          <span>{resetMessage}</span>
        </div>
      )}

      {/* Section 1: User Profile */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-7 shadow-xs">
        <div className="flex items-center gap-3 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              User Profile
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Personalized display details displayed in the top navbar
            </p>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Display Name"
              name="displayName"
              value={formData.displayName}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, displayName: e.target.value }))
              }
              placeholder="e.g. Alex Chen"
              required
            />

            <Input
              label="Professional Role"
              name="role"
              value={formData.role}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, role: e.target.value }))
              }
              placeholder="e.g. Senior Spring & React Architect"
            />
          </div>

          <Input
            label="Email Address"
            name="email"
            type="email"
            value={formData.email}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, email: e.target.value }))
            }
            placeholder="developer@reactlab.dev"
          />

          <div className="flex items-center justify-between pt-3">
            {savedSuccess ? (
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Profile changes saved!
              </span>
            ) : (
              <span />
            )}

            <Button type="submit" variant="primary" size="sm" icon={Save}>
              Save Profile
            </Button>
          </div>
        </form>
      </section>

      {/* Section 2: Appearance & Theme */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-7 shadow-xs">
        <div className="flex items-center gap-3 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center">
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Interface Theme
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Choose your visual color mode preference
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`p-4 rounded-2xl border text-left flex items-center gap-3.5 transition-all ${
              theme === "light"
                ? "border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/20 dark:bg-indigo-950/30"
                : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
            }`}
          >
            <div className="p-2.5 rounded-xl bg-amber-100 text-amber-700">
              <Sun className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Light Mode
              </div>
              <div className="text-xs text-slate-400">
                Crisp, clean high-contrast daytime interface
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`p-4 rounded-2xl border text-left flex items-center gap-3.5 transition-all ${
              theme === "dark"
                ? "border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/20 dark:bg-indigo-950/30"
                : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
            }`}
          >
            <div className="p-2.5 rounded-xl bg-slate-800 text-indigo-300">
              <Moon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Dark Mode
              </div>
              <div className="text-xs text-slate-400">
                Reduced eye-strain for late night development
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Section 3: Task Flow View Defaults */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-7 shadow-xs">
        <div className="flex items-center gap-3 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Layout className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Default Task View
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select your initial layout preference when opening the Tasks page
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() =>
              setSettings((prev) => ({ ...prev, defaultView: "list" }))
            }
            className={`p-4 rounded-2xl border text-left flex items-center justify-between transition-all ${
              settings.defaultView === "list"
                ? "border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/20 dark:bg-indigo-950/30"
                : "border-slate-200 dark:border-slate-700"
            }`}
          >
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Compact List View
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Dense row-based format ideal for large task volumes
              </div>
            </div>
            {settings.defaultView === "list" && (
              <CheckCircle2 className="w-5 h-5 text-indigo-600 shrink-0" />
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              setSettings((prev) => ({ ...prev, defaultView: "grid" }))
            }
            className={`p-4 rounded-2xl border text-left flex items-center justify-between transition-all ${
              settings.defaultView === "grid"
                ? "border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/20 dark:bg-indigo-950/30"
                : "border-slate-200 dark:border-slate-700"
            }`}
          >
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Visual Grid Cards
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Spacious multi-column card layout with rich descriptions
              </div>
            </div>
            {settings.defaultView === "grid" && (
              <CheckCircle2 className="w-5 h-5 text-indigo-600 shrink-0" />
            )}
          </button>
        </div>
      </section>

      {/* Section 4: Data Management & Reset */}
      <section className="bg-rose-50/40 dark:bg-rose-950/20 rounded-3xl border border-rose-200/80 dark:border-rose-900/40 p-6 sm:p-7 shadow-xs">
        <div className="flex items-center gap-3 pb-5 border-b border-rose-200/60 dark:border-rose-900/40">
          <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 flex items-center justify-center">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-rose-950 dark:text-rose-100">
              Local Application Data
            </h3>
            <p className="text-xs text-rose-800/80 dark:text-rose-300">
              Clear or restore default sample tasks, projects, and learning checklist
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-rose-900/80 dark:text-rose-200 max-w-md leading-relaxed">
            Resetting clears changes you made in localStorage and restores clean mock data
            matching the initial sprint state.
          </p>

          <Button
            variant="danger"
            size="sm"
            icon={Trash2}
            onClick={() => setIsResetConfirmOpen(true)}
            className="shrink-0"
          >
            Reset All Application Data
          </Button>
        </div>
      </section>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isResetConfirmOpen}
        onClose={() => setIsResetConfirmOpen(false)}
        onConfirm={handleResetData}
        title="Reset Application Data"
        message="Are you sure you want to reset all tasks, projects, and learning guide checklist items? This will reload the default mock data."
        confirmText="Yes, Reset Everything"
      />
    </div>
  );
}
