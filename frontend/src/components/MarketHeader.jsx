import React from "react";

export default function MarketHeader({ instrument }) {
  if (!instrument) return null;

  return (
    <div className="bg-apex-panel border-b border-apex-border px-4 py-2.5 flex flex-wrap items-center justify-between gap-4 select-none shrink-0">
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
          <p className="text-xs text-slate-400">{instrument.companyName}</p>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded bg-apex-card border border-apex-border text-[11px] text-slate-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <span>{instrument.status}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-5 sm:gap-7">
        <div className="text-2xl font-bold font-mono tabular-numbers text-white">
          <span className="text-xs text-slate-400">LTP </span>
          {instrument.currentPrice == null ? "—" : `₹${instrument.currentPrice.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`}
        </div>
        <div className="text-left font-mono">
          <div className="text-[10px] uppercase tracking-wider text-slate-500">Total Shares</div>
          <div className="text-xs font-medium text-slate-200 tabular-numbers">
            {instrument.totalShares.toLocaleString()}
          </div>
        </div>
      </div>
    </div>
  );
}
