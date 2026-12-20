import React, { useState, useEffect, useId, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { AlertCircle, CheckCircle } from "lucide-react";
import { request } from "../services/apiClient";

export default function OrderEntry({
  instrument,
  selectedBookPrice,
  walletBalance,
  onOrderSuccess
}) {
  const { authToken } = useAuth();
  const pendingOrder = useRef(null);
  const marketClosedDialog = useRef(null);
  const marketClosedTitleId = useId();
  const marketClosedMessageId = useId();
  const [submitting, setSubmitting] = useState(false);

  const [side, setSide] = useState("BUY"); // 'BUY' | 'SELL'
  const [orderType, setOrderType] = useState("Limit"); // 'Limit' | 'Market'
  const [quantity, setQuantity] = useState("10");
  const [limitPrice, setLimitPrice] = useState("");
  const [errors, setErrors] = useState({});
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [notification, setNotification] = useState(null);
  const [marketClosedMessage, setMarketClosedMessage] = useState(null);

  useEffect(() => {
    if (!marketClosedMessage) return;
    const dialog = marketClosedDialog.current;
    dialog.showModal();
    return () => dialog.close();
  }, [marketClosedMessage]);

  // Sync selected price from order book click or default to current instrument price
  useEffect(() => {
    if (selectedBookPrice) {
      setLimitPrice(String(selectedBookPrice.price));
      setOrderType("Limit");
    } else if (instrument) {
      setLimitPrice(instrument.currentPrice == null ? "" : String(instrument.currentPrice));
    }
  }, [selectedBookPrice, instrument?.id]);

  // Effective execution price for estimation
  const effectivePrice =
    orderType === "Market"
      ? instrument?.currentPrice || 0
      : parseFloat(limitPrice) || instrument?.currentPrice || 0;

  const numQuantity = Number(quantity);
  const estimatedValue = +(effectivePrice * numQuantity).toFixed(2);

  const handleQuickPercent = (percent) => {
    if (!effectivePrice || walletBalance == null) return;
    const price = orderType === "Market" ? Math.ceil(effectivePrice * 10500) / 10000 : effectivePrice;
    const calculatedQty = Math.floor((walletBalance * percent / 100) / price);
    setQuantity(String(calculatedQty));
    if (errors.quantity) setErrors((prev) => ({ ...prev, quantity: null }));
  };

  const validate = () => {
    const errs = {};
    if (!Number.isSafeInteger(numQuantity) || numQuantity <= 0) {
      errs.quantity = "Enter a positive whole number of shares";
    }

    if (orderType === "Limit") {
      const parsedPrice = parseFloat(limitPrice);
      if (!limitPrice || isNaN(parsedPrice) || parsedPrice <= 0) {
        errs.limitPrice = "Enter a valid limit price";
      }
    } else if (effectivePrice <= 0) {
      errs.balance = "A current price is required for a market order.";
    }

    if (!authToken) {
      errs.balance = "Sign in to submit an order.";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleOrderInitiation = (e) => {
    e.preventDefault();
    if (validate()) {
      setShowConfirmModal(true);
    }
  };

  const handleConfirmOrder = async () => {
    if (submitting) return;
    const order = {
      stockId: instrument.id,
      side,
      orderType: orderType.toUpperCase(),
      quantity: numQuantity,
      ...(orderType === "Limit" ? { price: Number(limitPrice) } : {})
    };
    const payload = JSON.stringify(order);
    if (pendingOrder.current?.payload !== payload) {
      pendingOrder.current = { payload, key: crypto.randomUUID() };
    }
    setSubmitting(true);
    setNotification(null);
    try {
      const savedOrder = await request("/api/orders", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Idempotency-Key": pendingOrder.current.key,
          "ngrok-skip-browser-warning": "true"
        },
        body: order
      });
      if (!savedOrder?.id || !savedOrder?.status) throw new Error("Unexpected order response.");
      pendingOrder.current = null;
      const closed = savedOrder.status === "CANCELLED";
      const filled = numQuantity - savedOrder.remainingQty;
      const outcome = closed && filled > 0
        ? `${filled} filled, ${savedOrder.remainingQty} cancelled`
        : savedOrder.status.replaceAll("_", " ");
      setNotification({
        title: closed ? "Order closed" : "Order accepted",
        message: `${side} ${numQuantity} ${instrument.symbol} · ${outcome}`
      });
      onOrderSuccess?.(savedOrder);
      setTimeout(() => setNotification(null), 4500);
    } catch (error) {
      const message = error.details?.errorMessage || error.details?.message || error.message;
      if (error.status === 409 && message?.startsWith("Market is closed.")) {
        setMarketClosedMessage(message);
      } else {
        setErrors({ balance: message });
      }
    } finally {
      setSubmitting(false);
      setShowConfirmModal(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-apex-panel select-none relative">
      {/* Header */}
      <div className="p-3 border-b border-apex-border flex items-center justify-between shrink-0">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          Order Entry
        </span>
        <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
          Exchange Order
        </span>
      </div>

      {/* Floating Success Notification Toast */}
      {notification && (
        <div className="absolute top-14 left-3 right-3 z-30 p-3 rounded-lg bg-emerald-950/90 border border-emerald-500/50 text-emerald-200 shadow-xl backdrop-blur-sm animate-in fade-in slide-in-from-top-2">
          <div className="flex items-start gap-2.5">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <div className="font-semibold text-white">{notification.title}</div>
              <div className="font-mono text-emerald-300 mt-0.5">{notification.message}</div>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleOrderInitiation} className="p-3.5 space-y-4 flex-1 overflow-y-auto">
        {/* Buy / Sell Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-apex-bg rounded-lg border border-apex-border">
          <button
            type="button"
            onClick={() => {
              setSide("BUY");
              if (errors.balance) setErrors((prev) => ({ ...prev, balance: null }));
            }}
            className={`py-2 rounded text-xs font-semibold font-mono tracking-wide transition-all ${
              side === "BUY"
                ? "bg-emerald-600 text-white shadow-lg shadow-emerald-600/30"
                : "text-slate-400 hover:text-white"
            }`}
          >
            BUY {instrument?.symbol}
          </button>
          <button
            type="button"
            onClick={() => {
              setSide("SELL");
              if (errors.balance) setErrors((prev) => ({ ...prev, balance: null }));
            }}
            className={`py-2 rounded text-xs font-semibold font-mono tracking-wide transition-all ${
              side === "SELL"
                ? "bg-rose-600 text-white shadow-lg shadow-rose-600/30"
                : "text-slate-400 hover:text-white"
            }`}
          >
            SELL {instrument?.symbol}
          </button>
        </div>

        {/* Order Type: Market vs Limit */}
        <div className="flex items-center gap-2 border-b border-apex-border/60 pb-2">
          <span className="text-[11px] text-slate-400 font-medium">Type:</span>
          <div className="flex space-x-1">
            {["Market", "Limit"].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setOrderType(type)}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                  orderType === type
                    ? "bg-apex-card text-blue-400 border border-apex-border"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Limit Price Input (Only for Limit Orders) */}
        {orderType === "Limit" && (
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-[11px] font-medium text-slate-300">
                Limit Price (INR)
              </label>
              {instrument.currentPrice != null && <button
                type="button"
                onClick={() => setLimitPrice(String(instrument.currentPrice))}
                className="text-[10px] text-blue-400 hover:text-blue-300 font-mono"
              >
                Last: ₹{instrument.currentPrice.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
              </button>}
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-mono text-xs">
                ₹
              </span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={limitPrice}
                onChange={(e) => {
                  setLimitPrice(e.target.value);
                  if (errors.limitPrice) setErrors((prev) => ({ ...prev, limitPrice: null }));
                }}
                className={`w-full pl-7 pr-3 py-2 bg-apex-bg text-sm font-mono rounded border ${
                  errors.limitPrice ? "border-red-500" : "border-apex-border focus:border-blue-500"
                } text-white placeholder-slate-500 focus:outline-none`}
              />
            </div>
            {errors.limitPrice && (
              <p className="mt-1 text-xs text-red-400">{errors.limitPrice}</p>
            )}
          </div>
        )}

        {/* Quantity Input */}
        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="text-[11px] font-medium text-slate-300">
              Quantity (Shares)
            </label>
            <span className="text-[10px] text-slate-500 font-mono">Lot: 1</span>
          </div>
          <input
            type="number"
            min="1"
            step="1"
            value={quantity}
            onChange={(e) => {
              setQuantity(e.target.value);
              if (errors.quantity) setErrors((prev) => ({ ...prev, quantity: null }));
              if (errors.balance) setErrors((prev) => ({ ...prev, balance: null }));
            }}
            placeholder="0"
            className={`w-full px-3 py-2 bg-apex-bg text-sm font-mono rounded border ${
              errors.quantity ? "border-red-500" : "border-apex-border focus:border-blue-500"
            } text-white placeholder-slate-500 focus:outline-none`}
          />
          {errors.quantity && (
            <p className="mt-1 text-xs text-red-400">{errors.quantity}</p>
          )}

          {/* Quick Percent Buttons */}
          <div className="grid grid-cols-4 gap-1.5 mt-2">
            {[25, 50, 75, 100].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => handleQuickPercent(pct)}
                disabled={side !== "BUY" || walletBalance == null}
                className="py-1 rounded bg-apex-bg border border-apex-border hover:border-slate-600 text-[10px] font-mono text-slate-300 hover:text-white transition-colors"
              >
                {pct}%
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Order Calculation Breakdown */}
        <div className="p-3 bg-apex-card rounded-lg border border-apex-border space-y-1.5 text-xs font-mono">
          <div className="flex justify-between text-slate-400">
            <span>{orderType === "Market" ? "Reference Price:" : "Limit Price:"}</span>
            <span className="text-white tabular-numbers">
              {orderType === "Market" ? `Market (~₹${effectivePrice.toFixed(2)})` : `₹${effectivePrice.toFixed(2)}`}
            </span>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Estimated Value:</span>
            <span className="text-white tabular-numbers">₹{estimatedValue.toLocaleString("en-US", { minimumFractionDigits: 2 })}</span>
          </div>
        </div>

        {errors.balance && (
          <div className="p-2.5 rounded bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errors.balance}</span>
          </div>
        )}

        {/* Primary Submit Button */}
        <button
          type="submit"
          className={`w-full py-2.5 px-4 rounded font-mono font-semibold text-sm text-white transition-all shadow-lg ${
            side === "BUY"
              ? "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/25 active:bg-emerald-700"
              : "bg-rose-600 hover:bg-rose-500 shadow-rose-600/25 active:bg-rose-700"
          }`}
        >
          {side} {instrument?.symbol}
        </button>

        <div className="text-[10px] text-center text-slate-500 font-mono">
          Buy orders reserve available wallet funds
        </div>
      </form>

      {marketClosedMessage && (
        <dialog
          ref={marketClosedDialog}
          aria-labelledby={marketClosedTitleId}
          aria-describedby={marketClosedMessageId}
          onClose={() => setMarketClosedMessage(null)}
          className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border border-apex-border bg-apex-card p-5 text-slate-200 shadow-2xl backdrop:bg-black/75"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-amber-400" aria-hidden="true" />
            <h3 id={marketClosedTitleId} className="text-sm font-semibold text-white">Market closed</h3>
          </div>
          <p id={marketClosedMessageId} className="mt-3 text-sm text-slate-300">
            {marketClosedMessage}
          </p>
          <form method="dialog" className="mt-5 flex justify-end">
            <button
              type="submit"
              autoFocus
              className="rounded border border-apex-border bg-apex-bg px-4 py-2 text-xs font-medium text-white hover:bg-apex-hover"
            >
              OK
            </button>
          </form>
        </dialog>
      )}

      {/* CONFIRMATION DIALOG MODAL */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-sm bg-apex-card border border-apex-border rounded-xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-apex-border">
              <h3 className="font-semibold text-white text-sm">
                Confirm Order
              </h3>
              <span
                className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                  side === "BUY" ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"
                }`}
              >
                {side}
              </span>
            </div>

            {orderType === "Market" && (
              <p className="text-xs text-amber-300">Market orders fill at available prices within the protection range. Any unfilled shares are cancelled.</p>
            )}

            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between py-1 border-b border-apex-border/40">
                <span className="text-slate-400">Instrument:</span>
                <span className="font-bold text-white">{instrument.symbol} ({instrument.companyName})</span>
              </div>
              <div className="flex justify-between py-1 border-b border-apex-border/40">
                <span className="text-slate-400">Order Type:</span>
                <span className="text-white">{orderType}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-apex-border/40">
                <span className="text-slate-400">Quantity:</span>
                <span className="text-white">{numQuantity} Shares</span>
              </div>
              <div className="flex justify-between py-1 border-b border-apex-border/40">
                <span className="text-slate-400">Unit Price:</span>
                <span className="text-white">₹{effectivePrice.toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-1 text-sm font-semibold pt-2">
                <span className="text-slate-300">Estimated Value:</span>
                <span className="text-blue-400">₹{estimatedValue.toLocaleString("en-US", { minimumFractionDigits: 2 })}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowConfirmModal(false)}
                className="py-2 px-3 rounded bg-apex-bg border border-apex-border hover:bg-apex-hover text-xs font-medium text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmOrder}
                className={`py-2 px-3 rounded text-xs font-medium font-mono text-white ${
                  side === "BUY" ? "bg-emerald-600 hover:bg-emerald-500" : "bg-rose-600 hover:bg-rose-500"
                }`}
              >
                {submitting ? "Submitting…" : `Confirm ${side}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
