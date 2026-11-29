import { Component } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "./Button";

/**
 * React Error Boundary Class Component.
 *
 * Teaches:
 * 1. Why Error Boundaries MUST be Class components in React (static getDerivedStateFromError & componentDidCatch)
 * 2. What they CATCH: Rendering errors, lifecycle method errors, constructor errors of children
 * 3. What they CANNOT CATCH: Event handlers (use try/catch), async code (fetch/setTimeout), server-side rendering, errors in the boundary itself
 * 4. Fallback UI pattern preventing the entire screen from going blank
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render shows the fallback UI
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Log the error to an error reporting service or console
    console.error("ErrorBoundary caught an unhandled error:", error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[400px] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-rose-200 dark:border-rose-900 p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 mx-auto flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Component Render Error
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                A JavaScript rendering exception occurred within this component subtree.
              </p>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-lg text-left overflow-x-auto text-xs font-mono text-rose-600 dark:text-rose-400 border border-slate-200 dark:border-slate-700">
              {this.state.error?.toString()}
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <Button
                variant="primary"
                size="sm"
                icon={RotateCcw}
                onClick={this.handleReset}
              >
                Reset Component
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
