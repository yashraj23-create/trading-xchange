import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Mail, ArrowLeft, TrendingUp, CheckCircle, ShieldAlert, Send } from "lucide-react";

export default function ForgotPassword() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim()) {
      setError("Please enter your email address");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email format");
      return;
    }

    setLoading(true);
    try {
      await resetPassword(email);
      setSubmitted(true);
    } catch {
      setError("Failed to simulate password reset");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-apex-bg text-apex-text flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      {/* Background ambient decorative glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Container */}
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

        {/* DEMO Notice */}
        <div className="mb-5 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-300">
          <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-semibold uppercase tracking-wider block text-amber-200">
              SIMULATED RECOVERY
            </span>
            Password recovery is simulated for prototype demonstration.
          </div>
        </div>

        {/* Card */}
        <div className="bg-apex-card border border-apex-border rounded-xl p-7 shadow-2xl backdrop-blur-sm">
          {!submitted ? (
            <>
              <h1 className="text-lg font-semibold text-white mb-2">
                Reset Demo Password
              </h1>
              <p className="text-xs text-slate-400 mb-6">
                Enter your demo account email and we'll simulate sending recovery instructions.
              </p>

              {error && (
                <div className="mb-4 p-3 rounded bg-red-500/15 border border-red-500/30 text-red-400 text-xs">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Account Email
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
                        if (error) setError("");
                      }}
                      placeholder="trader@apexexchange.io"
                      className="w-full pl-9 pr-3 py-2 bg-apex-bg text-sm rounded border border-apex-border focus:border-blue-500 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-colors"
                    />
                  </div>
                </div>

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
                      Sending Simulation...
                    </span>
                  ) : (
                    <>
                      <span>Send Recovery Link</span>
                      <Send className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="text-center py-3">
              <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <CheckCircle className="w-6 h-6" />
              </div>
              <h2 className="text-base font-semibold text-white mb-2">
                Simulated Link Dispatched
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed mb-4">
                In a production system, a password reset link would be sent to:
                <br />
                <span className="font-mono text-blue-400 font-semibold">{email}</span>
              </p>
              <div className="p-3 bg-apex-bg rounded border border-apex-border text-[11px] text-slate-400 mb-6 text-left">
                💡 <span className="font-semibold text-slate-300">Prototype Tip:</span> You can sign in immediately using the pre-seeded demo credentials or sign up for a demo account in this session.
              </div>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="text-xs text-slate-400 hover:text-slate-200 underline block mx-auto mb-4"
              >
                Try another email
              </button>
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-apex-border text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
