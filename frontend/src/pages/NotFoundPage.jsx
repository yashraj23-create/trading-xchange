import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Home, HelpCircle } from "lucide-react";
import { Button } from "../components/common/Button";

/**
 * NotFoundPage (404) Component.
 *
 * Teaches:
 * 1. Wildcard route handling (`path: '*'`) in React Router
 * 2. Client-side fallback: Catching unmatched client URLs before hitting server 404
 * 3. Graceful degradation and user recovery navigation
 */
export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6 space-y-5">
      <div className="w-16 h-16 rounded-3xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shadow-lg ring-8 ring-indigo-50/50 dark:ring-indigo-950/20">
        <HelpCircle className="w-8 h-8" />
      </div>

      <div className="space-y-1.5 max-w-md">
        <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
          Error 404
        </span>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Page Not Found
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
          The route you navigated to does not exist in React Router's route registry.
          In a Single Page Application, client routes must be declared in <code>router.jsx</code>.
        </p>
      </div>

      <div className="flex items-center gap-3 pt-2">
        <Button
          variant="outline"
          size="sm"
          icon={ArrowLeft}
          onClick={() => navigate(-1)}
        >
          Go Back
        </Button>
        <Link to="/">
          <Button variant="primary" size="sm" icon={Home}>
            Return to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}
