import React from "react";
import { History } from "lucide-react";

export default function RecentTrades({ trades = [] }) {
  return (
    <div className="flex flex-col h-full bg-apex-panel select-none">
      {/* Header */}
      <div className="p-2.5 border-b border-apex-border flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1.5">
          <History className="w-3.5 h-3.5 text-blue-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Recent Trades
          </span>
        </div>
        <span className="text-[10px] text-slate-500 font-mono">Market Feed</span>
      </div>

      {/* Column Titles */}
      <div className="grid grid-cols-12 px-3 py-1 bg-apex-card/40 text-[10px] font-mono uppercase tracking-wider text-slate-400 border-b border-apex-border/60 shrink-0">
        <div className="col-span-5 text-left">Price (INR)</div>
        <div className="col-span-3 text-right">Size</div>
        <div className="col-span-4 text-right">Time</div>
      </div>

      {/* Trades List */}
      <div className="flex-1 overflow-y-auto divide-y divide-apex-border/30 text-xs font-mono">
        {trades.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No recent trades
          </div>
        ) : (
          trades.map((trade) => {
            const isBuy = trade.side === "buy" || trade.side === "BUY";
            return (
              <div
                key={trade.id}
                className="grid grid-cols-12 px-3 py-1 items-center hover:bg-apex-hover/50 transition-colors"
              >
                <div
                  className={`col-span-5 font-semibold tabular-numbers flex items-center gap-1 ${
                    isBuy ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  <span>₹{trade.price.toFixed(2)}</span>
                </div>
                <div className="col-span-3 text-right text-slate-300 tabular-numbers">
                  {trade.quantity}
                </div>
                <div className="col-span-4 text-right text-slate-500 tabular-numbers text-[11px]">
                  {trade.time}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className="px-3 py-1.5 border-t border-apex-border bg-apex-panel text-[10px] text-slate-500 font-mono flex items-center justify-between shrink-0">
        <span>Simulated Tape</span>
        <span className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Live
        </span>
      </div>
    </div>
  );
}
