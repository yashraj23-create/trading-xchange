import React from "react";
import { TrendingUp, TrendingDown, Clock, Activity, BarChart2 } from "lucide-react";

export default function MarketHeader({ instrument }) {
  if (!instrument) return null;

  const isPositive = instrument.change >= 0;

  return (
    <div className="bg-apex-panel border-b border-apex-border px-4 py-2.5 flex flex-wrap items-center justify-between gap-4 select-none shrink-0">
      {/* Symbol & Name */}
      <div className="flex items-center gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold font-mono text-white tracking-wide">
              {instrument.symbol}
            </h1>
            <span className="text-xs px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/30 font-medium">
              EQUITY / INR
            </span>
          </div>
          <p className="text-xs text-slate-400">{instrument.name}</p>
        </div>

        {/* Live Status indicator */}
        <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded bg-apex-card border border-apex-border text-[11px] text-slate-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
          <span>Market Open (Simulated)</span>
        </div>
      </div>

      {/* Price & Stats Group */}
      <div className="flex flex-wrap items-center gap-5 sm:gap-7">
        {/* Main Price & Change */}
        <div className="flex items-baseline gap-2.5">
          <span className="text-2xl font-bold font-mono tabular-numbers text-white">
            ₹{instrument.price.toFixed(2)}
          </span>
          <div
            className={`flex items-center gap-1 font-mono text-xs font-semibold tabular-numbers px-2 py-0.5 rounded ${
              isPositive
                ? "text-emerald-400 bg-emerald-500/10 border border-emerald-500/20"
                : "text-rose-400 bg-rose-500/10 border border-rose-500/20"
            }`}
          >
            {isPositive ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
            <span>
              {isPositive ? "+" : ""}
              {instrument.change.toFixed(2)} ({isPositive ? "+" : ""}
              {instrument.changePercent.toFixed(2)}%)
            </span>
          </div>
        </div>

        {/* Daily High */}
        <div className="text-left font-mono">
          <div className="text-[10px] uppercase tracking-wider text-slate-500">24h High</div>
          <div className="text-xs font-medium text-slate-200 tabular-numbers">
            ₹{instrument.high.toFixed(2)}
          </div>
        </div>

        {/* Daily Low */}
        <div className="text-left font-mono">
          <div className="text-[10px] uppercase tracking-wider text-slate-500">24h Low</div>
          <div className="text-xs font-medium text-slate-200 tabular-numbers">
            ₹{instrument.low.toFixed(2)}
          </div>
        </div>

        {/* 24h Volume */}
        <div className="text-left font-mono">
          <div className="text-[10px] uppercase tracking-wider text-slate-500">24h Volume</div>
          <div className="text-xs font-medium text-slate-200 tabular-numbers">
            {instrument.volume}
          </div>
        </div>
      </div>
    </div>
  );
}
