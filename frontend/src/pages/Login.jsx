import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Eye, EyeOff, Lock, Mail, ShieldAlert, ArrowRight, TrendingUp, Sparkles } from "lucide-react";

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState("");

  // Redirect if already authenticated
  React.useEffect(() => {
    if (isAuthenticated) {
      const from = location.state?.from?.pathname || "/trading";
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, location]);

  const validate = () => {
    const errs = {};
    if (!email.trim()) {
      errs.email = "Email address is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errs.email = "Please enter a valid email format";
    }

    if (!password) {
      errs.password = "Password is required";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");

    if (!validate()) return;

    setLoading(true);
    try {
      const res = await login(email, password);
      if (res.success) {
        const from = location.state?.from?.pathname || "/trading";
        navigate(from, { replace: true });
      } else {
        setAuthError(res.error || "Authentication failed");
      }
    } catch {
      setAuthError("An unexpected error occurred during demo login");
    } finally {
      setLoading(false);
    }
  };

  const handleUseDemoAccount = () => {
    setEmail("demo@apexexchange.io");
    setPassword("Password123");
    setErrors({});
    setAuthError("");
  };

  return (
    <div className="min-h-screen bg-apex-bg text-apex-text flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      {/* Background ambient decorative glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Auth Container */}
      <div className="w-full max-w-md z-10">
        {/* Logo and Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center gap-2.5 mb-2">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold tracking-tight text-white font-mono">
              APEX<span className="text-blue-500">EXCHANGE</span>
            </span>
          </div>
          <p className="text-xs uppercase tracking-widest text-slate-400 font-medium">
            Institutional-Grade Trading Prototype
          </p>
        </div>

        {/* DEMO AUTHENTICATION Banner */}
        <div className="mb-5 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-300">
          <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-semibold uppercase tracking-wider block text-amber-200">
              DEMO AUTHENTICATION
            </span>
            Frontend-only simulation. Real credentials or passwords are never stored or transmitted.
          </div>
        </div>

        {/* Auth Card */}
        <div className="bg-apex-card border border-apex-border rounded-xl p-7 shadow-2xl backdrop-blur-sm">
          <div className="flex items-center justify-between mb-6 pb-3 border-b border-apex-border">
            <h1 className="text-lg font-semibold text-white">Sign In to Terminal</h1>
            <button
              type="button"
              onClick={handleUseDemoAccount}
              className="text-xs inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-500/15 text-blue-400 border border-blue-500/30 hover:bg-blue-500/25 transition-colors font-medium"
              title="Auto-fill pre-configured demo account"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Fill Demo User
            </button>
          </div>

          {authError && (
            <div className="mb-4 p-3 rounded bg-red-500/15 border border-red-500/30 text-red-400 text-xs leading-relaxed">
              {authError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Field */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: null }));
                  }}
                  placeholder="trader@apexexchange.io"
                  className={`w-full pl-9 pr-3 py-2 bg-apex-bg text-sm rounded border ${
                    errors.email ? "border-red-500 focus:border-red-500" : "border-apex-border focus:border-blue-500"
                  } text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-colors`}
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-red-400">{errors.email}</p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: null }));
                  }}
                  placeholder="Enter demo password"
                  className={`w-full pl-9 pr-10 py-2 bg-apex-bg text-sm rounded border ${
                    errors.password ? "border-red-500 focus:border-red-500" : "border-apex-border focus:border-blue-500"
                  } text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-colors`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-200"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-red-400">{errors.password}</p>
              )}
            </div>

            {/* Remember Me Checkbox */}
            <div className="flex items-center">
              <input
                id="rememberMe"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded bg-apex-bg border-apex-border text-blue-600 focus:ring-blue-500 focus:ring-offset-0 focus:ring-offset-apex-bg cursor-pointer"
              />
              <label htmlFor="rememberMe" className="ml-2 text-xs text-slate-400 cursor-pointer select-none">
                Remember me on this browser
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 rounded font-medium text-sm text-white bg-blue-600 hover:bg-blue-500 active:bg-blue-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20"
            >
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Authenticating Demo User...
                </span>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Footer Navigation */}
          <div className="mt-6 pt-4 border-t border-apex-border text-center text-xs text-slate-400">
            Don't have a demo account?{" "}
            <Link to="/signup" className="text-blue-400 hover:text-blue-300 font-medium">
              Create an account
            </Link>
          </div>
        </div>

        {/* Prototype session notice */}
        <p className="mt-4 text-center text-[11px] text-slate-500">
          Refreshing the page may reset in-memory prototype session state.
        </p>
      </div>
    </div>
  );
}
