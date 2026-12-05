import React, { useState } from "react";
import { Search } from "lucide-react";

export default function MarketWatch({
  instruments,
  selectedStockId,
  loading,
  error,
  onSelectInstrument
}) {
  const [search, setSearch] = useState("");

  const filtered = instruments.filter(
    (inst) =>
      inst.symbol.toLowerCase().includes(search.toLowerCase()) ||
      inst.companyName.toLowerCase().includes(search.toLowerCase())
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
        <div className="col-span-8">Instrument</div>
        <div className="col-span-4 text-right">LTP</div>
      </div>

      {/* Instruments List */}
      <div className="flex-1 overflow-y-auto divide-y divide-apex-border/40">
        {loading || error || filtered.length === 0 ? (
          <div role={error ? "alert" : "status"} className="p-6 text-center text-xs text-slate-400">
            {loading ? "Loading stocks…" : error || (instruments.length ? "No matching symbols" : "No active stocks")}
          </div>
        ) : (
          filtered.map((inst) => {
            const isSelected = inst.id === selectedStockId;

            return (
              <button
                key={inst.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectInstrument(inst.id)}
                className={`w-full text-left grid grid-cols-12 items-center px-3 py-2 text-xs transition-colors ${
                  isSelected
                    ? "bg-blue-600/15 border-l-2 border-blue-500 pl-[10px]"
                    : "hover:bg-apex-hover"
                }`}
              >
                {/* Symbol & Name */}
                <div className="col-span-8 min-w-0 pr-1">
                  <div className="font-semibold text-white font-mono flex items-center gap-1">
                    {inst.symbol}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate" title={inst.companyName}>
                    {inst.companyName}
                  </div>
                </div>

                {/* Price */}
                <div className="col-span-4 text-right font-mono tabular-numbers font-medium text-slate-200">
                  {inst.currentPrice == null ? "—" : `₹${inst.currentPrice.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`}
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Footer summary */}
      <div className="p-2 border-t border-apex-border bg-apex-panel text-[10px] text-slate-500 flex justify-between shrink-0 font-mono">
        <span>Click row to inspect</span>
        <span>{instruments.length} Active Stocks</span>
      </div>
    </div>
  );
}
