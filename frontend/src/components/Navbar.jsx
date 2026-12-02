import React, { useState, useRef, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  TrendingUp,
  LogOut,
  User,
  SlidersHorizontal,
  ChevronDown,
  Activity,
  Layers,
  Briefcase
} from "lucide-react";
import WalletDropdown from "./WalletDropdown";

export default function Navbar({ onOpenOrders, onSelectMarketTab, activeNavTab = "trading", walletRefresh, onWalletBalanceChange }) {
  const { currentUser, logout, simulatedOrders } = useAuth();
  const [walletBalance, setWalletBalance] = useState(null);
  const handleWalletBalanceChange = useCallback((balance) => {
    setWalletBalance(balance);
    onWalletBalanceChange?.(balance);
  }, [onWalletBalanceChange]);
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const activeOrdersCount = simulatedOrders.filter((o) => o.status === "Open").length;
  const displayName =
    currentUser?.name ||
    currentUser?.username ||
    currentUser?.fullName ||
    currentUser?.email ||
    "Demo Trader";
  const avatarLetter = displayName.charAt(0).toUpperCase();

  return (
    <header className="h-14 bg-apex-panel border-b border-apex-border px-4 flex items-center justify-between select-none z-30 relative shrink-0">
      {/* Left: Brand Logo + Primary Nav */}
      <div className="flex items-center gap-6">
        <Link to="/trading" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-md shadow-blue-500/20">
            <TrendingUp className="w-4 h-4 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-tight text-white font-mono leading-none">
              APEX<span className="text-blue-500">EXCHANGE</span>
            </span>
            <span className="text-[9px] uppercase tracking-wider text-slate-400 font-medium">
              PRO TRADER
            </span>
          </div>
        </Link>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center space-x-1">
          <button
            type="button"
            onClick={() => (onSelectMarketTab ? onSelectMarketTab("markets") : navigate("/trading"))}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
              activeNavTab === "markets"
                ? "bg-apex-card text-blue-400 border border-apex-border"
                : "text-slate-300 hover:text-white hover:bg-apex-hover"
            }`}
          >
            Markets
          </button>

          <Link
            to="/trading"
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
              activeNavTab === "trading"
                ? "bg-blue-600/15 text-blue-400 border border-blue-500/30"
                : "text-slate-300 hover:text-white hover:bg-apex-hover"
            }`}
          >
            Trading
          </Link>

          <button
            type="button"
            onClick={onOpenOrders}
            className="px-3 py-1.5 rounded text-xs font-medium text-slate-300 hover:text-white hover:bg-apex-hover transition-colors flex items-center gap-1.5"
          >
            <span>Orders</span>
            {simulatedOrders.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-blue-500/20 text-blue-300 border border-blue-500/30">
                {simulatedOrders.length}
              </span>
            )}
          </button>

          <Link
            to="/portfolio"
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
              activeNavTab === "portfolio"
                ? "bg-blue-600/15 text-blue-400 border border-blue-500/30"
                : "text-slate-300 hover:text-white hover:bg-apex-hover"
            }`}
          >
            Portfolio
          </Link>
        </nav>
      </div>

      {/* Right: Wallet + Profile + Logout */}
      <div className="flex items-center gap-3">
        <WalletDropdown refreshVersion={walletRefresh} onBalanceChange={handleWalletBalanceChange} />

        {/* User Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded hover:bg-apex-hover text-xs font-medium text-slate-200 transition-colors border border-transparent hover:border-apex-border"
          >
            <div className="w-6 h-6 rounded-full bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-blue-300 text-xs font-semibold">
              {currentUser ? avatarLetter : "U"}
            </div>
            <span className="hidden sm:inline max-w-[120px] truncate text-slate-300">
              {displayName}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-1.5 w-64 bg-apex-card border border-apex-border rounded-lg shadow-2xl py-2 z-50 text-xs">
              <div className="px-3.5 py-2.5 border-b border-apex-border">
                <div className="font-medium text-white">{displayName}</div>
                <div className="text-[11px] text-slate-400 font-mono truncate">{currentUser?.email}</div>
              </div>

              <div className="px-3.5 py-2 border-b border-apex-border space-y-1">
                <div className="flex justify-between text-slate-400">
                  <span>Buying Power:</span>
                  <span className="font-mono text-emerald-400 font-medium">
                    {walletBalance == null ? "—" : `₹${walletBalance.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Total Simulated Orders:</span>
                  <span className="font-mono text-white">{simulatedOrders.length}</span>
                </div>
              </div>

              <div className="px-1 pt-1">
                <Link
                  to="/portfolio"
                  onClick={() => setProfileOpen(false)}
                  className="w-full text-left px-3 py-1.5 rounded hover:bg-apex-hover text-slate-300 hover:text-white flex items-center gap-2"
                >
                  <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                  Portfolio
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onOpenOrders();
                  }}
                  className="w-full text-left px-3 py-1.5 rounded hover:bg-apex-hover text-slate-300 hover:text-white flex items-center gap-2"
                >
                  <Layers className="w-3.5 h-3.5 text-slate-400" />
                  Order Management
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-1.5 rounded hover:bg-red-500/10 text-red-400 hover:text-red-300 flex items-center gap-2 mt-0.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out of Demo
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Direct Logout Button */}
        <button
          type="button"
          onClick={handleLogout}
          title="Sign out of demo session"
          className="p-1.5 rounded text-slate-400 hover:text-red-400 hover:bg-apex-hover transition-colors"
          aria-label="Logout"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
