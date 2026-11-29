import React, { useState, useEffect } from "react";
import { X, ArrowDownToLine, ArrowUpFromLine, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { request } from "../services/apiClient";
import { useAuth } from "../context/AuthContext";

const MODE_CONFIG = {
  deposit: {
    title: "Deposit Funds",
    subtitle: "Add funds to your Apex Exchange wallet",
    buttonLabel: "Deposit",
    loadingLabel: "Depositing...",
    endpoint: "/wallet/deposit",
    successMessage: "Deposit completed successfully.",
    icon: ArrowDownToLine,
    accentClasses: "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/20",
    iconWrapperClasses: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
  },
  withdraw: {
    title: "Withdraw Funds",
    subtitle: "Withdraw available funds from your wallet",
    buttonLabel: "Withdraw",
    loadingLabel: "Withdrawing...",
    endpoint: "/wallet/withdraw",
    successMessage: "Withdrawal completed successfully.",
    icon: ArrowUpFromLine,
    accentClasses: "bg-blue-600 hover:bg-blue-500 shadow-blue-500/20",
    iconWrapperClasses: "bg-blue-500/10 text-blue-400 border-blue-500/20"
  }
};

export function extractBalanceFromResponse(data) {
  if (typeof data === "number" && Number.isFinite(data)) {
    return data;
  }
  if (typeof data === "string" && data.trim() !== "" && Number.isFinite(Number(data))) {
    return Number(data);
  }
  if (!data || typeof data !== "object") {
    return null;
  }

  const candidates = [
    data.balance,
    data.availableBalance,
    data.walletBalance,
    data.newBalance,
    data.totalBalance,
    data.amount,
    data.data?.balance,
    data.data?.availableBalance,
    data.data?.walletBalance,
    data.data?.amount,
    data.wallet?.balance,
    data.wallet?.amount
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "number" && Number.isFinite(candidate)) {
      return candidate;
    }
    if (typeof candidate === "string" && candidate.trim() !== "" && Number.isFinite(Number(candidate))) {
      return Number(candidate);
    }
  }

  return null;
}

function extractErrorMessage(err, fallback) {
  const details = err?.details;
  if (details && typeof details === "object") {
    if (typeof details.message === "string" && details.message.trim()) {
      return details.message;
    }
    if (typeof details.error === "string" && details.error.trim()) {
      return details.error;
    }
  }
  if (typeof details === "string" && details.trim()) {
    return details;
  }
  if (err?.message) {
    return err.message;
  }
  return fallback;
}

export default function WalletModal({ isOpen, mode = "deposit", currentBalance, onClose, onSuccess }) {
  const { authToken } = useAuth();
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const config = MODE_CONFIG[mode] || MODE_CONFIG.deposit;
  const Icon = config.icon;

  useEffect(() => {
    if (!isOpen) return;
    setAmount("");
    setError("");
    setSuccess("");
    setLoading(false);

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !loading) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, mode]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const parsedAmount = Number(amount);
    if (!amount.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Please enter an amount greater than 0.");
      return;
    }

    setLoading(true);
    try {
      const token = authToken || window.localStorage.getItem("token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const responseData = await request(config.endpoint, {
        method: "POST",
        headers,
        body: { amount: parsedAmount }
      });

      const updatedBalance = extractBalanceFromResponse(responseData);
      const serverMessage =
        responseData && typeof responseData === "object" && typeof responseData.message === "string"
          ? responseData.message
          : config.successMessage;

      setSuccess(serverMessage);
      setAmount("");

      if (onSuccess) {
        onSuccess({
          mode,
          amount: parsedAmount,
          updatedBalance
        });
      }
    } catch (err) {
      setError(extractErrorMessage(err, `Failed to ${mode}. Please try again.`));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wallet-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={() => !loading && onClose()}
    >
      <div
        className="w-full max-w-md bg-apex-card border border-apex-border rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-apex-border flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 rounded border ${config.iconWrapperClasses}`}>
              <Icon className="w-4 h-4" />
            </div>
            <div>
              <h2 id="wallet-modal-title" className="text-base font-semibold text-white">
                {config.title}
              </h2>
              <p className="text-xs text-slate-400">{config.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-apex-hover transition-colors disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-apex-bg border border-apex-border text-xs">
            <span className="text-slate-400">Available Balance</span>
            <span className="font-mono font-semibold text-emerald-400 tabular-numbers">
              ₹{Number(currentBalance ?? 0).toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
              })}
            </span>
          </div>

          <div>
            <label htmlFor="wallet-amount-input" className="block text-xs font-medium text-slate-300 mb-1.5">
              Amount (INR)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono text-sm">
                ₹
              </span>
              <input
                id="wallet-amount-input"
                type="number"
                step="any"
                min="0"
                placeholder="0.00"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (error) setError("");
                  if (success) setSuccess("");
                }}
                disabled={loading}
                autoFocus
                className="w-full pl-7 pr-3 py-2.5 rounded-lg bg-apex-bg border border-apex-border text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors disabled:opacity-60"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-apex-hover border border-apex-border transition-colors disabled:opacity-50"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`px-4 py-2 rounded-lg text-xs font-semibold text-white shadow-md transition-colors flex items-center gap-1.5 disabled:opacity-60 ${config.accentClasses}`}
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{loading ? config.loadingLabel : config.buttonLabel}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
