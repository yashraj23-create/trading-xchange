import React, { useState } from "react";
import { Search, TrendingUp, TrendingDown, ArrowUpDown } from "lucide-react";

export default function MarketWatch({
  instruments,
  selectedSymbol,
  onSelectInstrument
}) {
  const [search, setSearch] = useState("");

  const filtered = instruments.filter(
    (inst) =>
      inst.symbol.toLowerCase().includes(search.toLowerCase()) ||
      inst.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-apex-panel border-r border-apex-border select-none">
      {/* Header & Search */}
      <div className="p-3 border-b border-apex-border space-y-2 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Market Watch
            </span>
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-apex-card text-slate-400 font-mono border border-apex-border">
              {filtered.length}
            </span>
          </div>
          <span className="text-[10px] text-slate-500 font-mono">INR</span>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search symbol / company..."
            className="w-full pl-8 pr-2 py-1.5 bg-apex-bg text-xs rounded border border-apex-border text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
          />
        </div>
      </div>

      {/* Table Column Labels */}
      <div className="grid grid-cols-12 px-3 py-1.5 bg-apex-card/60 text-[10px] font-semibold uppercase tracking-wider text-slate-400 border-b border-apex-border shrink-0">
        <div className="col-span-5">Instrument</div>
        <div className="col-span-4 text-right">Price</div>
        <div className="col-span-3 text-right">24h %</div>
      </div>

      {/* Instruments List */}
      <div className="flex-1 overflow-y-auto divide-y divide-apex-border/40">
        {filtered.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No matching symbols
          </div>
        ) : (
          filtered.map((inst) => {
            const isSelected = inst.symbol === selectedSymbol;
            const isPositive = inst.changePercent >= 0;

            return (
              <button
                key={inst.symbol}
                type="button"
                onClick={() => onSelectInstrument(inst.symbol)}
                className={`w-full text-left grid grid-cols-12 items-center px-3 py-2 text-xs transition-colors ${
                  isSelected
                    ? "bg-blue-600/15 border-l-2 border-blue-500 pl-[10px]"
                    : "hover:bg-apex-hover"
                }`}
              >
                {/* Symbol & Name */}
                <div className="col-span-5 pr-1">
                  <div className="font-semibold text-white font-mono flex items-center gap-1">
                    {inst.symbol}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate max-w-[110px]" title={inst.name}>
                    {inst.name}
                  </div>
                </div>

                {/* Price */}
                <div className="col-span-4 text-right font-mono tabular-numbers font-medium text-slate-200">
                  ₹{inst.price.toFixed(2)}
                </div>

                {/* Change Percent */}
                <div className="col-span-3 text-right">
                  <span
                    className={`inline-flex items-center justify-end font-mono text-[11px] font-semibold tabular-numbers px-1.5 py-0.5 rounded ${
                      isPositive
                        ? "text-emerald-400 bg-emerald-500/10"
                        : "text-rose-400 bg-rose-500/10"
                    }`}
                  >
                    {isPositive ? "+" : ""}
                    {inst.changePercent.toFixed(2)}%
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Footer summary */}
      <div className="p-2 border-t border-apex-border bg-apex-panel text-[10px] text-slate-500 flex justify-between shrink-0 font-mono">
        <span>Click row to inspect</span>
        <span>{instruments.length} Demo Equities</span>
      </div>
    </div>
  );
}
