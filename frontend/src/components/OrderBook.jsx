import React, { useState } from "react";
import { Layers } from "lucide-react";

const formatPrice = (price) => price == null
  ? "—"
  : `₹${price.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;

export default function OrderBook({
  orderBook,
  status,
  onSelectPrice
}) {
  const [filterMode, setFilterMode] = useState("all"); // 'all' | 'bids' | 'asks'

  if (!orderBook) {
    return (
      <div className="flex flex-col h-full bg-apex-panel border-r border-apex-border select-none">
        <div className="p-2.5 border-b border-apex-border flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-blue-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Order Book</span>
        </div>
        <div className="p-4 text-xs text-slate-500 text-center">{status}</div>
      </div>
    );
  }

  const { bestAsk, bestBid, spread, spreadPercent, asks, bids } = orderBook;

  // Decide how many rows to show based on filter mode
  const visibleAsks = filterMode === "bids" ? [] : filterMode === "asks" ? asks : asks.slice(-8);
  const visibleBids = filterMode === "asks" ? [] : filterMode === "bids" ? bids : bids.slice(0, 8);

  return (
    <div className="flex flex-col h-full bg-apex-panel border-r border-apex-border select-none">
      {/* Header & Filter Controls */}
      <div className="p-2.5 border-b border-apex-border flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-blue-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Order Book
          </span>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center space-x-1">
          <button
            type="button"
            onClick={() => setFilterMode("all")}
            className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-colors ${
              filterMode === "all"
                ? "bg-apex-card text-blue-400 border border-apex-border"
                : "text-slate-400 hover:text-white"
            }`}
            title="Show both Bids and Asks"
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("bids")}
            className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-colors ${
              filterMode === "bids"
                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                : "text-slate-400 hover:text-emerald-400"
            }`}
            title="Bids (Buyers) only"
          >
            Bids
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("asks")}
            className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-colors ${
              filterMode === "asks"
                ? "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                : "text-slate-400 hover:text-rose-400"
            }`}
            title="Asks (Sellers) only"
          >
            Asks
          </button>
        </div>
      </div>

      {/* Column Headers */}
      <div className="grid grid-cols-12 px-3 py-1 bg-apex-card/40 text-[10px] font-mono uppercase tracking-wider text-slate-400 border-b border-apex-border/60 shrink-0">
        <div className="col-span-5 text-left">Price (INR)</div>
        <div className="col-span-3 text-right">Size</div>
        <div className="col-span-4 text-right">Total</div>
      </div>

      {/* Order Lists Container */}
      <div className="flex-1 overflow-y-auto flex flex-col justify-between text-xs font-mono">
        {/* ASKS (SELLERS) - RED */}
        <div className="flex flex-col justify-end space-y-0.5 pt-1">
          {filterMode !== "bids" && asks.length === 0 && (
            <div className="px-3 py-1 text-slate-500">No sell orders</div>
          )}
          {visibleAsks.map((ask, idx) => (
            <div
              key={`ask-${ask.price}-${idx}`}
              onClick={() => onSelectPrice && onSelectPrice(ask.price)}
              className="grid grid-cols-12 px-3 py-0.5 hover:bg-rose-500/10 cursor-pointer relative items-center transition-colors group"
            >
              {/* Depth background bar */}
              <div
                className="absolute right-0 top-0 bottom-0 bg-rose-500/10 pointer-events-none transition-all duration-300"
                style={{ width: `${ask.depthPercent}%` }}
              />

              <div className="col-span-5 text-rose-400 font-semibold tabular-numbers relative z-10">
                {formatPrice(ask.price)}
              </div>
              <div className="col-span-3 text-right text-slate-300 tabular-numbers relative z-10">
                {ask.quantity}
              </div>
              <div className="col-span-4 text-right text-slate-400 tabular-numbers relative z-10">
                ₹{(ask.total / 1000).toFixed(1)}k
              </div>
            </div>
          ))}
        </div>

        {/* SPREAD & BEST BID / ASK BANNER */}
        <div className="px-3 py-2 bg-apex-card border-y border-apex-border my-1 flex items-center justify-between text-[11px] font-mono shrink-0 shadow-inner">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Spread:</span>
            <span className="text-white font-semibold tabular-numbers">
              {formatPrice(spread)}
            </span>
            <span className="text-[10px] text-slate-500">
              {spreadPercent != null && `(${spreadPercent.toFixed(2)}%)`}
            </span>
          </div>

          <div className="flex items-center gap-3 text-[10px] text-slate-400">
            <span>
              Bid: <strong className="text-emerald-400">{formatPrice(bestBid)}</strong>
            </span>
            <span>
              Ask: <strong className="text-rose-400">{formatPrice(bestAsk)}</strong>
            </span>
          </div>
        </div>

        {/* BIDS (BUYERS) - GREEN */}
        <div className="flex flex-col space-y-0.5 pb-1">
          {filterMode !== "asks" && bids.length === 0 && (
            <div className="px-3 py-1 text-slate-500">No buy orders</div>
          )}
          {visibleBids.map((bid, idx) => (
            <div
              key={`bid-${bid.price}-${idx}`}
              onClick={() => onSelectPrice && onSelectPrice(bid.price)}
              className="grid grid-cols-12 px-3 py-0.5 hover:bg-emerald-500/10 cursor-pointer relative items-center transition-colors group"
            >
              {/* Depth background bar */}
              <div
                className="absolute right-0 top-0 bottom-0 bg-emerald-500/10 pointer-events-none transition-all duration-300"
                style={{ width: `${bid.depthPercent}%` }}
              />

              <div className="col-span-5 text-emerald-400 font-semibold tabular-numbers relative z-10">
                {formatPrice(bid.price)}
              </div>
              <div className="col-span-3 text-right text-slate-300 tabular-numbers relative z-10">
                {bid.quantity}
              </div>
              <div className="col-span-4 text-right text-slate-400 tabular-numbers relative z-10">
                ₹{(bid.total / 1000).toFixed(1)}k
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer tip */}
      <div className="px-3 py-1.5 border-t border-apex-border bg-apex-panel text-[10px] text-slate-500 font-mono flex items-center justify-between shrink-0">
        <span>Click price to fill limit order</span>
        <span role="status">{status}</span>
      </div>
    </div>
  );
}
