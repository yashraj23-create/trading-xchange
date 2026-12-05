import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  TrendingUp,
  TrendingDown,
  Wallet,
  DollarSign,
  PieChart,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  RefreshCw,
  Activity
} from "lucide-react";
import Navbar from "../components/Navbar";
import OrdersModal from "../components/OrdersModal";
import { useAuth } from "../context/AuthContext";
import { request } from "../services/apiClient";

const ALLOCATION_COLORS = [
  "#3b82f6",
  "#10b981",
  "#8b5cf6",
  "#f59e0b",
  "#06b6d4",
  "#ec4899",
  "#6366f1",
  "#14b8a6"
];

function formatCurrency(value) {
  if (value == null) return "—";
  const num = Number(value);
  const abs = Math.abs(num).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return num < 0 ? `-₹${abs}` : `₹${abs}`;
}

export default function PortfolioPage() {
  const { authToken } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loadingBalance, setLoadingBalance] = useState(true);
  const [error, setError] = useState("");
  const [isOrdersModalOpen, setIsOrdersModalOpen] = useState(false);
  const latestRequest = useRef(0);

  const fetchPortfolio = useCallback(async () => {
    const requestId = ++latestRequest.current;
    const token = authToken || window.localStorage.getItem("token");
    if (!token) {
      setDashboard(null);
      setError("Sign in to view your portfolio.");
      setLoadingBalance(false);
      return;
    }

    setLoadingBalance(true);
    setError("");
    try {
      const data = await request("/portfolio", {
        cache: "no-store",
        headers: {
          Authorization: 'Bearer ' + token,
          "ngrok-skip-browser-warning": "true"
        }
      });
      if (!Array.isArray(data?.holdings) || !Array.isArray(data?.recentTrades)) {
        throw new Error("The server did not return portfolio data.");
      }
      if (requestId === latestRequest.current) setDashboard(data);
    } catch (err) {
      if (requestId === latestRequest.current) setError(err.message || "Unable to load portfolio.");
    } finally {
      if (requestId === latestRequest.current) setLoadingBalance(false);
    }
  }, [authToken]);

  useEffect(() => {
    setDashboard(null);
    fetchPortfolio();
    return () => { latestRequest.current += 1; };
  }, [fetchPortfolio]);

  const holdings = dashboard?.holdings ?? [];
  const recentTrades = dashboard?.recentTrades ?? [];
  const availableBalance = dashboard?.availableBalance;
  const summary = dashboard ?? {};
  // Asset allocation slices (holdings + cash)
  const allocationSlices = useMemo(() => {
    if (holdings.some((holding) => holding.currentValue == null)) return [];
    const items = holdings.map((h, idx) => ({
      label: h.symbol,
      name: h.company,
      value: h.currentValue,
      color: ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length]
    }));

    if (availableBalance > 0) {
      items.push({
        label: "CASH",
        name: "Available Balance",
        value: availableBalance,
        color: "#64748b"
      });
    }

    const total = items.reduce((sum, item) => sum + item.value, 0);
    return items.map((item) => ({
      ...item,
      percent: total > 0 ? (item.value / total) * 100 : 0
    }));
  }, [holdings, availableBalance]);

  const donutRadius = 56;
  const donutCircumference = 2 * Math.PI * donutRadius;

  return (
    <div className="min-h-screen flex flex-col bg-apex-bg text-apex-text">
      <Navbar
        onOpenOrders={() => setIsOrdersModalOpen(true)}
        activeNavTab="portfolio"
        onWalletBalanceChange={fetchPortfolio}
      />

      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-blue-600/15 border border-blue-500/30 text-blue-400">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white tracking-tight">Portfolio Overview</h1>
              <p className="text-xs text-slate-400">
                Real-time valuation, holdings breakdown, and recent trade activity
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={fetchPortfolio}
              disabled={loadingBalance}
              className="px-3 py-1.5 rounded bg-apex-card hover:bg-apex-hover border border-apex-border text-xs font-medium text-slate-300 hover:text-white transition-colors flex items-center gap-1.5 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingBalance ? "animate-spin" : ""}`} />
              <span>Refresh Portfolio</span>
            </button>
            <Link
              to="/trading"
              className="px-3.5 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors flex items-center gap-1.5"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Trade Markets</span>
            </Link>
          </div>
        </div>

        {error && <p role="alert" className="text-sm text-rose-400">{error}</p>}

        {/* 1. Summary Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {/* Portfolio Value */}
          <div className="bg-apex-card border border-apex-border rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span>Portfolio Value</span>
              <Briefcase className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-xl font-mono font-bold text-white tabular-numbers">
              {formatCurrency(summary.portfolioValue)}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              Holdings + Cash Balance
            </div>
          </div>

          {/* Invested Amount */}
          <div className="bg-apex-card border border-apex-border rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span>Invested Amount</span>
              <DollarSign className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="text-xl font-mono font-bold text-white tabular-numbers">
              {formatCurrency(summary.investedAmount)}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              Across {holdings.length} active {holdings.length === 1 ? "position" : "positions"}
            </div>
          </div>

          {/* Available Balance */}
          <div className="bg-apex-card border border-apex-border rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span>Available Balance</span>
              <Wallet className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-xl font-mono font-bold text-emerald-400 tabular-numbers">
              {loadingBalance ? "..." : formatCurrency(availableBalance)}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              Live wallet balance
            </div>
          </div>

          {/* Total P&L */}
          <div className="bg-apex-card border border-apex-border rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span>Total P&L</span>
              {summary.totalPnl >= 0 ? (
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              ) : (
                <TrendingDown className="w-4 h-4 text-rose-400" />
              )}
            </div>
            <div
              className={`text-xl font-mono font-bold tabular-numbers ${
                summary.totalPnl >= 0 ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {summary.totalPnl != null && summary.totalPnl >= 0 ? "+" : ""}
              {formatCurrency(summary.totalPnl)}
            </div>
            <div
              className={`mt-1 text-[11px] font-mono inline-flex items-center gap-0.5 ${
                summary.totalPnl >= 0 ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {summary.totalPnl >= 0 ? (
                <ArrowUpRight className="w-3 h-3" />
              ) : (
                <ArrowDownRight className="w-3 h-3" />
              )}
              <span>
                {summary.totalPnlPercent != null && summary.totalPnlPercent >= 0 ? "+" : ""}
                {summary.totalPnlPercent == null ? "—" : summary.totalPnlPercent.toFixed(2) + "%"}
              </span>
            </div>
          </div>

          {/* Today's P&L */}
          <div className="bg-apex-card border border-apex-border rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span>Today&apos;s P&amp;L</span>
              {summary.todaysPnl >= 0 ? (
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              ) : (
                <TrendingDown className="w-4 h-4 text-rose-400" />
              )}
            </div>
            <div
              className={`text-xl font-mono font-bold tabular-numbers ${
                summary.todaysPnl >= 0 ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {summary.todaysPnl != null && summary.todaysPnl >= 0 ? "+" : ""}
              {formatCurrency(summary.todaysPnl)}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              Intraday mark-to-market
            </div>
          </div>
        </section>

        {/* 2. Performance Chart + Asset Allocation Donut */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-apex-card border border-apex-border rounded-xl p-4">
            <h2 className="text-sm font-semibold text-white">Portfolio Performance</h2>
            <p className="mt-3 text-xs text-slate-400">Portfolio history is unavailable.</p>
          </div>
          {/* Asset Allocation Donut Chart */}
          <div className="bg-apex-card border border-apex-border rounded-xl p-4 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-apex-border">
              <div>
                <h2 className="text-sm font-semibold text-white">Asset Allocation</h2>
                <p className="text-[11px] text-slate-400">Weight by current value</p>
              </div>
              <PieChart className="w-4 h-4 text-blue-400" />
            </div>

            {allocationSlices.length === 0 ? (
              <div className="flex-1 flex items-center justify-center py-10 text-xs text-slate-500">
                {!dashboard ? "Allocation unavailable." : summary.holdingsValue == null ? "Some holdings have no current price." : "No holdings or cash balance to display."}
              </div>
            ) : (
              <div className="flex-1 flex flex-col justify-between pt-4 gap-4">
                <div className="flex items-center justify-center">
                  <div className="relative w-40 h-40">
                    <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                      {allocationSlices.reduce(
                        (acc, slice) => {
                          const dashLength = (slice.percent / 100) * donutCircumference;
                          const dashOffset = -acc.offset;
                          acc.elements.push(
                            <circle
                              key={slice.label}
                              cx="70"
                              cy="70"
                              r={donutRadius}
                              fill="transparent"
                              stroke={slice.color}
                              strokeWidth="16"
                              strokeDasharray={`${dashLength} ${donutCircumference - dashLength}`}
                              strokeDashoffset={dashOffset}
                            />
                          );
                          acc.offset += dashLength;
                          return acc;
                        },
                        { offset: 0, elements: [] }
                      ).elements}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-[10px] uppercase tracking-wider text-slate-400">
                        Total
                      </span>
                      <span className="text-xs font-mono font-bold text-white tabular-numbers">
                        {formatCurrency(summary.portfolioValue)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {allocationSlices.map((slice) => (
                    <div key={slice.label} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: slice.color }}
                        />
                        <span className="font-mono font-semibold text-white">{slice.label}</span>
                        <span className="text-slate-400 truncate text-[11px]">{slice.name}</span>
                      </div>
                      <div className="font-mono text-slate-200 tabular-numbers shrink-0 ml-2">
                        {slice.percent.toFixed(1)}%
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 3. Holdings Table */}
        <section className="bg-apex-card border border-apex-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-apex-border flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">Holdings</h2>
              <p className="text-[11px] text-slate-400">Open equity positions from executed orders</p>
            </div>
            <span className="text-xs font-mono text-slate-400">
              {holdings.length} {holdings.length === 1 ? "Asset" : "Assets"}
            </span>
          </div>

          {!dashboard ? (
            <div className="p-10 text-center text-xs text-slate-400">{loadingBalance ? "Loading holdings…" : "Holdings unavailable."}</div>
          ) : holdings.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              No active holdings yet. Place a BUY order in the{" "}
              <Link to="/trading" className="text-blue-400 hover:underline">
                Trading Terminal
              </Link>{" "}
              to build your portfolio.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-apex-bg/80 text-slate-400 uppercase tracking-wider text-[10px] border-b border-apex-border">
                  <tr>
                    <th className="py-2.5 px-4">Symbol</th>
                    <th className="py-2.5 px-4">Company</th>
                    <th className="py-2.5 px-4 text-right">Quantity</th>
                    <th className="py-2.5 px-4 text-right">Average Buy Price</th>
                    <th className="py-2.5 px-4 text-right">LTP</th>
                    <th className="py-2.5 px-4 text-right">Invested Value</th>
                    <th className="py-2.5 px-4 text-right">Current Value</th>
                    <th className="py-2.5 px-4 text-right">P&amp;L</th>
                    <th className="py-2.5 px-4 text-right">P&amp;L%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-apex-border/40">
                  {holdings.map((h) => {
                    const isPositive = h.pnl != null && h.pnl >= 0;
                    return (
                      <tr key={h.symbol} className="hover:bg-apex-hover/40 transition-colors">
                        <td className="py-3 px-4 font-bold text-white">{h.symbol}</td>
                        <td className="py-3 px-4 text-slate-300 font-sans">{h.company}</td>
                        <td className="py-3 px-4 text-right text-slate-200 tabular-numbers">
                          {h.quantity}
                        </td>
                        <td className="py-3 px-4 text-right text-slate-300 tabular-numbers">
                          {formatCurrency(h.avgBuyPrice)}
                        </td>
                        <td className="py-3 px-4 text-right text-white tabular-numbers">
                          {formatCurrency(h.ltp)}
                        </td>
                        <td className="py-3 px-4 text-right text-slate-300 tabular-numbers">
                          {formatCurrency(h.investedValue)}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-white tabular-numbers">
                          {formatCurrency(h.currentValue)}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-semibold tabular-numbers ${
                            isPositive ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {isPositive ? "+" : ""}
                          {formatCurrency(h.pnl)}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-semibold tabular-numbers ${
                            isPositive ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {isPositive ? "+" : ""}
                          {h.pnlPercent == null ? "—" : h.pnlPercent.toFixed(2) + "%"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* 4. Recent Transactions (BUY/SELL) */}
        <section className="bg-apex-card border border-apex-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-apex-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-400" />
              <div>
                <h2 className="text-sm font-semibold text-white">Recent Transactions</h2>
                <p className="text-[11px] text-slate-400">Latest executed trades</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOrdersModalOpen(true)}
              className="text-xs text-blue-400 hover:text-blue-300 font-medium"
            >
              Manage Orders
            </button>
          </div>

          {!dashboard ? (
            <div className="p-8 text-center text-xs text-slate-400">{loadingBalance ? "Loading trades…" : "Trades unavailable."}</div>
          ) : recentTrades.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No recent BUY/SELL transactions recorded.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-apex-bg/80 text-slate-400 uppercase tracking-wider text-[10px] border-b border-apex-border">
                  <tr>
                    <th className="py-2.5 px-4">ID</th>
                    <th className="py-2.5 px-4">Side</th>
                    <th className="py-2.5 px-4">Symbol</th>
                    <th className="py-2.5 px-4 text-right">Qty</th>
                    <th className="py-2.5 px-4 text-right">Price</th>
                    <th className="py-2.5 px-4 text-right">Total</th>
                    <th className="py-2.5 px-4 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-apex-border/40">
                  {recentTrades.map((ord) => {
                    const isBuy = ord.side === "BUY";
                    return (
                      <tr key={ord.id} className="hover:bg-apex-hover/40 transition-colors">
                        <td className="py-2.5 px-4 text-slate-400">{ord.id}</td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              isBuy
                                ? "bg-emerald-500/15 text-emerald-400"
                                : "bg-rose-500/15 text-rose-400"
                            }`}
                          >
                            {ord.side}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-bold text-white">{ord.symbol}</td>
                        <td className="py-2.5 px-4 text-right text-slate-200 tabular-numbers">
                          {ord.quantity}
                        </td>
                        <td className="py-2.5 px-4 text-right text-slate-300 tabular-numbers">
                          {formatCurrency(ord.price)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-semibold text-white tabular-numbers">
                          {formatCurrency(ord.total)}
                        </td>
                        <td className="py-2.5 px-4 text-right text-slate-400">{new Date(ord.time).toLocaleString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <OrdersModal
        isOpen={isOrdersModalOpen}
        onClose={() => setIsOrdersModalOpen(false)}
      />
    </div>
  );
}
