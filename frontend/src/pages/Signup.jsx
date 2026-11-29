import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Eye, EyeOff, Lock, Mail, User, ShieldCheck, ArrowRight, TrendingUp } from "lucide-react";

const SIGNUP_URL = "https://misty-painedly-cleotilde.ngrok-free.dev/user/signup";

function getToken(responseData) {
  const token =
    responseData?.token ??
    responseData?.accessToken ??
    responseData?.access_token ??
    responseData?.jwt ??
    responseData?.data?.token ??
    responseData?.data?.accessToken ??
    responseData?.data?.access_token ??
    responseData?.data?.jwt;

  return typeof token === "string" && token.trim() ? token.trim() : null;
}

export default function Signup() {
  const { authenticate, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState("");

  // Redirect if already authenticated
  React.useEffect(() => {
    if (isAuthenticated) {
      navigate("/trading", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const validate = () => {
    const errs = {};
    if (!fullName.trim()) {
      errs.fullName = "Full name is required";
    } else if (fullName.trim().length < 2) {
      errs.fullName = "Name must be at least 2 characters";
    }

    if (!email.trim()) {
      errs.email = "Email address is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errs.email = "Please enter a valid email format";
    }

    if (!password) {
      errs.password = "Password is required";
    } else if (password.length < 8) {
      errs.password = "Password must be at least 8 characters long";
    }

    if (!confirmPassword) {
      errs.confirmPassword = "Confirm password is required";
    } else if (password !== confirmPassword) {
      errs.confirmPassword = "Passwords do not match";
    }

    if (!agreeTerms) {
      errs.agreeTerms = "You must accept the terms to continue";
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
      const response = await fetch(SIGNUP_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          username: fullName.trim(),
          email: email.trim(),
          password
        })
      });

      const responseText = await response.text();
      let responseData = null;
      if (responseText) {
        try {
          responseData = JSON.parse(responseText);
        } catch {
          responseData = responseText;
        }
      }

      if (!response.ok) {
        const message =
          typeof responseData === "object" &&
          (responseData?.message || responseData?.error);
        throw new Error(
          message || `Signup failed with status ${response.status}.`
        );
      }

      const token = getToken(responseData);
      if (!token) {
        throw new Error("Signup succeeded, but the server did not return a valid token.");
      }

      const user = responseData?.user || responseData?.data?.user || {
        name: fullName.trim(),
        email: email.trim()
      };
      authenticate(token, user);
      navigate("/trading", { replace: true });
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? error.message
          : "An unexpected error occurred during signup."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-apex-bg text-apex-text flex flex-col justify-center items-center px-4 py-10 relative overflow-hidden">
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

        {/* Registration information */}
        <div className="mb-5 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-300">
          <ShieldCheck className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-semibold uppercase tracking-wider block text-amber-200">
              Account Registration
            </span>
            Your credentials are sent securely to the signup service. Your password is not saved in this browser.
          </div>
        </div>

        {/* Auth Card */}
        <div className="bg-apex-card border border-apex-border rounded-xl p-7 shadow-2xl backdrop-blur-sm">
          <h1 className="text-lg font-semibold text-white mb-6 pb-3 border-b border-apex-border">
            Create Account
          </h1>

          {authError && (
            <div className="mb-4 p-3 rounded bg-red-500/15 border border-red-500/30 text-red-400 text-xs leading-relaxed">
              {authError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: null }));
                  }}
                  placeholder="e.g. Jordan Belfort"
                  className={`w-full pl-9 pr-3 py-2 bg-apex-bg text-sm rounded border ${
                    errors.fullName ? "border-red-500 focus:border-red-500" : "border-apex-border focus:border-blue-500"
                  } text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-colors`}
                />
              </div>
              {errors.fullName && (
                <p className="mt-1 text-xs text-red-400">{errors.fullName}</p>
              )}
            </div>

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
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Password <span className="text-slate-500 font-normal">(min 8 characters)</span>
              </label>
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
                  placeholder="Minimum 8 characters"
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

            {/* Confirm Password Field */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: null }));
                  }}
                  placeholder="Re-enter password"
                  className={`w-full pl-9 pr-3 py-2 bg-apex-bg text-sm rounded border ${
                    errors.confirmPassword ? "border-red-500 focus:border-red-500" : "border-apex-border focus:border-blue-500"
                  } text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-colors`}
                />
              </div>
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-red-400">{errors.confirmPassword}</p>
              )}
            </div>

            {/* Terms and Conditions Checkbox */}
            <div className="pt-1">
              <div className="flex items-start">
                <input
                  id="agreeTerms"
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => {
                    setAgreeTerms(e.target.checked);
                    if (errors.agreeTerms) setErrors((prev) => ({ ...prev, agreeTerms: null }));
                  }}
                  className="w-4 h-4 mt-0.5 rounded bg-apex-bg border-apex-border text-blue-600 focus:ring-blue-500 focus:ring-offset-0 focus:ring-offset-apex-bg cursor-pointer"
                />
                <label htmlFor="agreeTerms" className="ml-2 text-xs text-slate-400 cursor-pointer select-none leading-relaxed">
                  I agree to the <span className="text-slate-300 underline underline-offset-2">Terms of Service</span>.
                </label>
              </div>
              {errors.agreeTerms && (
                <p className="mt-1 text-xs text-red-400">{errors.agreeTerms}</p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-3 py-2.5 px-4 rounded font-medium text-sm text-white bg-blue-600 hover:bg-blue-500 active:bg-blue-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20"
            >
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Creating Account...
                </span>
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Footer Navigation */}
          <div className="mt-6 pt-4 border-t border-apex-border text-center text-xs text-slate-400">
            Already have an account?{" "}
            <Link to="/login" className="text-blue-400 hover:text-blue-300 font-medium">
              Sign In
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
