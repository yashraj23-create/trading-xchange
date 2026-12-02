import React from "react";

export default function PriceChart({ instrument }) {
  return (
    <div className="flex flex-col h-full bg-apex-panel select-none relative">
      <div className="h-10 px-3 bg-apex-panel border-b border-apex-border flex items-center justify-between shrink-0 font-mono text-xs text-slate-400">
        <span>Price History</span>
        {instrument && <strong className="text-white">{instrument.symbol}</strong>}
      </div>
      <div className="flex-1 min-h-[300px] grid place-items-center bg-apex-bg/70 text-xs text-slate-500">
        {instrument ? "Price history unavailable" : "Select a stock to view its details"}
      </div>
    </div>
  );
}
