import React, { useState, useEffect, useRef } from "react";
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
    if (typeof details.errorMessage === "string" && details.errorMessage.trim()) {
      return details.errorMessage;
    }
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

function fundingAmount(value) {
  const input = value.trim();
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(input)) return null;
  const [whole, fraction = ""] = input.split(".");
  const rupees = whole.replace(/^0+/, "") || "0";
  const cents = fraction.padEnd(2, "0");
  return rupees === "0" && cents === "00" ? null : `${rupees}.${cents}`;
}

function readPendingDeposit(key) {
  try {
    const pending = JSON.parse(sessionStorage.getItem(key));
    return pending?.key && fundingAmount(pending.amount) ? pending : null;
  } catch {
    return null;
  }
}

export default function WalletModal({ isOpen, mode = "deposit", currentBalance, onClose, onSuccess }) {
  const { authToken, currentUser } = useAuth();
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pendingDeposit, setPendingDeposit] = useState(null);
  const inFlight = useRef(false);

  const config = MODE_CONFIG[mode] || MODE_CONFIG.deposit;
  const Icon = config.icon;
  const isDeposit = config === MODE_CONFIG.deposit;
  const storageKey = currentUser?.email ? `apex:pending-deposit:${currentUser.email}` : null;

  useEffect(() => {
    if (!isOpen) return;
    const pending = isDeposit && storageKey ? readPendingDeposit(storageKey) : null;
    setPendingDeposit(pending);
    setAmount(pending?.amount ?? "");
    setError("");
    setSuccess("");
  }, [isOpen, isDeposit, storageKey]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = event => {
      if (event.key === "Escape" && !loading) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async event => {
    event.preventDefault();
    if (inFlight.current) return;
    setError("");
    setSuccess("");

    const requestedAmount = isDeposit ? (pendingDeposit?.amount ?? fundingAmount(amount)) : Number(amount);
    if (isDeposit ? !requestedAmount : !Number.isFinite(requestedAmount) || requestedAmount <= 0) {
      setError(isDeposit ? "Enter a positive INR amount with at most two decimal places."
        : "Please enter an amount greater than 0.");
      return;
    }
    if (!authToken || (isDeposit && !storageKey)) {
      setError("Sign in to manage your wallet.");
      return;
    }

    inFlight.current = true;
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${authToken}`, "ngrok-skip-browser-warning": "true" };
      if (isDeposit) {
        const pending = pendingDeposit ?? { amount: requestedAmount, key: crypto.randomUUID() };
        sessionStorage.setItem(storageKey, JSON.stringify(pending));
        setPendingDeposit(pending);
        headers["Idempotency-Key"] = pending.key;
      }

      const response = await request(config.endpoint, {
        method: "POST",
        headers,
        body: { amount: requestedAmount }
      });

      const updatedBalance = extractBalanceFromResponse(response);
      if (isDeposit && updatedBalance === null) throw new Error("The server did not confirm the deposit.");
      if (isDeposit) {
        sessionStorage.removeItem(storageKey);
        setPendingDeposit(null);
      }
      setSuccess(config.successMessage);
      setAmount("");
      // Deposit retries can return a historical balance. Reload the current balance from the server.
      onSuccess?.({ mode, amount: requestedAmount, updatedBalance: isDeposit ? null : updatedBalance });
    } catch (err) {
      if (isDeposit && [400, 409, 422].includes(err?.status)) {
        sessionStorage.removeItem(storageKey);
        setPendingDeposit(null);
      }
      setError(extractErrorMessage(err, `Failed to ${mode}. Please try again.`));
    } finally {
      inFlight.current = false;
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
                step={isDeposit ? "0.01" : "any"}
                min="0"
                placeholder="0.00"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (error) setError("");
                  if (success) setSuccess("");
                }}
                disabled={loading || Boolean(pendingDeposit)}
                autoFocus
                className="w-full pl-7 pr-3 py-2.5 rounded-lg bg-apex-bg border border-apex-border text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors disabled:opacity-60"
              />
            </div>
          </div>

          {pendingDeposit && !loading && (
            <p role="status" className="text-xs text-amber-300">
              This deposit is awaiting confirmation. Retry to check its result without depositing twice.
            </p>
          )}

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
              <span>{loading ? config.loadingLabel : pendingDeposit ? "Retry deposit" : config.buttonLabel}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
