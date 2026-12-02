import React, { useState, useRef, useEffect, useCallback } from "react";
import { Wallet, ChevronDown, ArrowDownToLine, ArrowUpFromLine, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { request } from "../services/apiClient";
import WalletModal, { extractBalanceFromResponse } from "./WalletModal";

export default function WalletDropdown({ refreshVersion, onBalanceChange }) {
  const { authToken } = useAuth();
  const [balance, setBalance] = useState(0);
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [balanceError, setBalanceError] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [modalState, setModalState] = useState({ isOpen: false, mode: "deposit" });
  const containerRef = useRef(null);
  const latestRequest = useRef(0);

  const fetchBalance = useCallback(async () => {
    const requestId = ++latestRequest.current;
    const token = authToken || window.localStorage.getItem("token");
    if (!token) {
      setBalance(0);
      onBalanceChange?.(null);
      return;
    }

    setLoadingBalance(true);
    setBalanceError("");
    try {
      const responseData = await request("/wallet/balance", {
        cache: "no-store",
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "ngrok-skip-browser-warning": "true"
        }
      });

      const fetchedBalance = extractBalanceFromResponse(responseData);
      if (requestId === latestRequest.current && typeof fetchedBalance === "number" && Number.isFinite(fetchedBalance)) {
        setBalance(fetchedBalance);
        onBalanceChange?.(fetchedBalance);
      }
    } catch (err) {
      if (requestId === latestRequest.current) setBalanceError(err?.message || "Failed to load balance");
    } finally {
      if (requestId === latestRequest.current) setLoadingBalance(false);
    }
  }, [authToken, onBalanceChange]);

  useEffect(() => {
    fetchBalance();
    return () => { latestRequest.current += 1; };
  }, [fetchBalance, refreshVersion]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleToggleDropdown = () => {
    const nextOpen = !dropdownOpen;
    setDropdownOpen(nextOpen);
    if (nextOpen) {
      fetchBalance();
    }
  };

  const openModal = (mode) => {
    setDropdownOpen(false);
    setModalState({ isOpen: true, mode });
  };

  const handleTransactionSuccess = ({ updatedBalance }) => {
    if (typeof updatedBalance === "number" && Number.isFinite(updatedBalance)) {
      setBalance(updatedBalance);
      onBalanceChange?.(updatedBalance);
    }
    fetchBalance();
  };

  return (
    <>
      <div className="relative" ref={containerRef}>
        <button
          type="button"
          onClick={handleToggleDropdown}
          className="flex items-center gap-2 px-3 py-1.5 rounded bg-apex-card hover:bg-apex-hover border border-apex-border text-xs font-medium text-slate-200 transition-colors"
          aria-expanded={dropdownOpen}
          aria-haspopup="true"
        >
          <Wallet className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>Wallet</span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </button>

        {dropdownOpen && (
          <div className="absolute right-0 mt-1.5 w-64 bg-apex-card border border-apex-border rounded-lg shadow-2xl p-3.5 z-50 text-xs">
            <div className="flex items-center justify-between pb-2.5 border-b border-apex-border">
              <div className="flex items-center gap-1.5 font-semibold text-white">
                <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                <span>Wallet</span>
              </div>
              {loadingBalance && (
                <Loader2 className="w-3.5 h-3.5 text-slate-400 animate-spin" />
              )}
            </div>

            <div className="py-3 border-b border-apex-border">
              <div className="text-[11px] text-slate-400 mb-1">Available Balance</div>
              <div className="text-base font-mono font-semibold text-emerald-400 tabular-numbers">
                ₹{balance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              {balanceError && (
                <div className="mt-1 text-[11px] text-red-400">{balanceError}</div>
              )}
            </div>

            <div className="pt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => openModal("deposit")}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-400 border border-emerald-500/30 font-medium transition-colors"
              >
                <ArrowDownToLine className="w-3.5 h-3.5" />
                <span>Deposit</span>
              </button>
              <button
                type="button"
                onClick={() => openModal("withdraw")}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-blue-600/15 hover:bg-blue-600/25 text-blue-400 border border-blue-500/30 font-medium transition-colors"
              >
                <ArrowUpFromLine className="w-3.5 h-3.5" />
                <span>Withdraw</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <WalletModal
        isOpen={modalState.isOpen}
        mode={modalState.mode}
        currentBalance={balance}
        onClose={() => setModalState((prev) => ({ ...prev, isOpen: false }))}
        onSuccess={handleTransactionSuccess}
      />
    </>
  );
}
