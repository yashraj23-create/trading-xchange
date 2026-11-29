import React from "react";
import { useAuth } from "../context/AuthContext";
import { X, Layers, Ban, CheckCircle, Clock, ShieldAlert } from "lucide-react";

export default function OrdersModal({ isOpen, onClose }) {
  const { simulatedOrders, cancelSimulatedOrder, demoBalance } = useAuth();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-3xl bg-apex-card border border-apex-border rounded-xl shadow-2xl flex flex-col max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-apex-border flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Simulated Orders & Positions</h2>
              <p className="text-xs text-slate-400">All demo orders executed during this frontend prototype session</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-apex-hover transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Info Banner */}
        <div className="px-5 py-2.5 bg-amber-500/10 border-b border-amber-500/20 flex items-center justify-between text-xs text-amber-300 shrink-0">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Prototype Session Memory — Orders will reset if application is refreshed.</span>
          </div>
          <div className="font-mono text-white">
            Available Cash: <strong className="text-emerald-400">₹{demoBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}</strong>
          </div>
        </div>

        {/* Orders Table */}
        <div className="flex-1 overflow-y-auto">
          {simulatedOrders.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              No simulated orders placed yet. Use the Order Entry panel to buy or sell equities.
            </div>
          ) : (
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-apex-bg/80 text-slate-400 uppercase tracking-wider text-[10px] border-b border-apex-border sticky top-0">
                <tr>
                  <th className="py-2.5 px-4">Order ID</th>
                  <th className="py-2.5 px-4">Side</th>
                  <th className="py-2.5 px-4">Instrument</th>
                  <th className="py-2.5 px-4">Type</th>
                  <th className="py-2.5 px-4 text-right">Qty</th>
                  <th className="py-2.5 px-4 text-right">Price</th>
                  <th className="py-2.5 px-4 text-right">Total</th>
                  <th className="py-2.5 px-4 text-center">Status</th>
                  <th className="py-2.5 px-4 text-right">Time</th>
                  <th className="py-2.5 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-apex-border/40">
                {simulatedOrders.map((ord) => {
                  const isBuy = ord.side === "BUY";
                  return (
                    <tr key={ord.id} className="hover:bg-apex-hover/40 transition-colors">
                      <td className="py-3 px-4 text-slate-400 font-semibold">{ord.id}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isBuy ? "bg-emerald-500/15 text-emerald-400" : "bg-rose-500/15 text-rose-400"
                          }`}
                        >
                          {ord.side}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-white">{ord.symbol}</td>
                      <td className="py-3 px-4 text-slate-300">{ord.type}</td>
                      <td className="py-3 px-4 text-right text-slate-200 tabular-numbers">{ord.quantity}</td>
                      <td className="py-3 px-4 text-right text-slate-200 tabular-numbers">₹{ord.price.toFixed(2)}</td>
                      <td className="py-3 px-4 text-right font-medium text-white tabular-numbers">
                        ₹{ord.total.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium ${
                            ord.status === "Filled"
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              : ord.status === "Cancelled"
                              ? "bg-slate-500/10 text-slate-400 border border-slate-500/20"
                              : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                          }`}
                        >
                          {ord.status === "Filled" && <CheckCircle className="w-3 h-3" />}
                          {ord.status === "Open" && <Clock className="w-3 h-3" />}
                          {ord.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right text-slate-400 text-[11px]">{ord.time}</td>
                      <td className="py-3 px-4 text-center">
                        {ord.status === "Open" ? (
                          <button
                            type="button"
                            onClick={() => cancelSimulatedOrder(ord.id)}
                            className="text-xs text-rose-400 hover:text-rose-300 hover:underline inline-flex items-center gap-1"
                          >
                            <Ban className="w-3 h-3" />
                            Cancel
                          </button>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-apex-border bg-apex-panel flex justify-between items-center text-xs text-slate-400 shrink-0">
          <span>Total Records: {simulatedOrders.length}</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-apex-card border border-apex-border text-white hover:bg-apex-hover transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
