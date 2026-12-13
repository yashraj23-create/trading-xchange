import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { request } from "../services/apiClient";

const price = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 4,
});
const canCancel = order => order.status === "OPEN" || order.status === "PARTIALLY_FILLED";
const errorMessage = error => error.message || "Unable to complete the request.";

export default function OrdersModal({ isOpen, onClose, onCancel }) {
  const { authToken } = useAuth();
  return isOpen && authToken
    ? <OrderHistory key={authToken} token={authToken} onClose={onClose} onCancel={onCancel} />
    : null;
}

function OrderHistory({ token, onClose, onCancel }) {
  const dialog = useRef(null);
  const [openOnly, setOpenOnly] = useState(true);
  const [page, setPage] = useState(0);
  const [history, setHistory] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [cancelling, setCancelling] = useState(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  useEffect(() => {
    if (cancelling) return;
    const controller = new AbortController();
    let timer;
    async function refresh() {
      try {
        const data = await request(`/api/orders?openOnly=${openOnly}&page=${page}`, {
          signal: controller.signal,
          headers: { Authorization: `Bearer ${token}`, "ngrok-skip-browser-warning": "true" },
        });
        if (!Array.isArray(data?.orders)) throw new Error("Invalid order history response.");
        if (!controller.signal.aborted) {
          if (page > 0 && data.orders.length === 0) setPage(page - 1);
          else setHistory(data);
          setLoadError("");
        }
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(errorMessage(error));
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(refresh, 5000);
      }
    }
    refresh();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [token, openOnly, page, revision, cancelling]);

  async function cancel(order) {
    setCancelling(order.id);
    setCancelError("");
    try {
      const updated = await request(`/order/${encodeURIComponent(order.id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}`, "ngrok-skip-browser-warning": "true" },
      });
      if (updated?.id !== order.id || updated.status !== "CANCELLED") {
        throw new Error("The server did not confirm cancellation.");
      }
      setHistory(current => current && ({
        ...current,
        orders: openOnly ? current.orders.filter(row => row.id !== updated.id)
          : current.orders.map(row => row.id === updated.id ? updated : row),
      }));
      onCancel?.(updated);
    } catch (error) {
      setCancelError(errorMessage(error));
    } finally {
      setCancelling(null);
    }
  }

  function changeView(nextPage, nextOpenOnly = openOnly) {
    setHistory(null);
    setLoadError("");
    setCancelError("");
    setPage(nextPage);
    setOpenOnly(nextOpenOnly);
  }

  const buttonStyle = "rounded border border-apex-border px-3 py-1.5 hover:bg-apex-hover disabled:opacity-50";

  return (
    <dialog ref={dialog} aria-labelledby="orders-title" onCancel={event => {
      event.preventDefault();
      onClose();
    }} className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-4xl max-h-[85vh] rounded-xl border border-apex-border bg-apex-card text-slate-200 shadow-2xl backdrop:bg-black/75">
      <header className="flex items-center justify-between border-b border-apex-border px-4 py-3">
        <h2 id="orders-title" className="font-semibold text-white">Your orders</h2>
        <button type="button" className={buttonStyle} onClick={onClose} aria-label="Close orders"><X size={16} /></button>
      </header>
      <div className="flex flex-wrap gap-2 px-4 py-3 text-xs">
        <button type="button" className={buttonStyle} aria-pressed={openOnly} disabled={openOnly || Boolean(cancelling)}
          onClick={() => changeView(0, true)}>Open orders</button>
        <button type="button" className={buttonStyle} aria-pressed={!openOnly} disabled={!openOnly || Boolean(cancelling)}
          onClick={() => changeView(0, false)}>All orders</button>
        <button type="button" className={buttonStyle} disabled={Boolean(cancelling)}
          onClick={() => setRevision(value => value + 1)}>Refresh</button>
      </div>
      {(cancelError || loadError) && <p role="alert" className="px-4 py-2 text-sm text-rose-400">{cancelError || loadError}</p>}
      {!history && !loadError && <p role="status" className="p-4 text-sm">Loading orders…</p>}
      {history?.orders.length === 0 && <p className="p-4 text-sm text-slate-400">{openOnly ? "No open orders." : "No orders yet."}</p>}
      {history?.orders.length > 0 && <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap text-left text-xs">
          <thead className="bg-apex-panel text-slate-400"><tr>
            {["Instrument", "Side", "Type", "Shares", "Filled", "Limit / protection", "Status", "Submitted", "Action"].map(label =>
              <th key={label} scope="col" className="px-3 py-2">{label}</th>)}
          </tr></thead>
          <tbody className="divide-y divide-apex-border">
            {history.orders.map(order => <tr key={order.id} title={order.id}>
              <td className="px-3 py-3 font-semibold">{order.symbol || order.stockId}</td>
              <td className={`px-3 py-3 ${order.side === "BUY" ? "text-emerald-400" : "text-rose-400"}`}>{order.side}</td>
              <td className="px-3 py-3">{order.orderType}</td>
              <td className="px-3 py-3">{order.quantity}</td>
              <td className="px-3 py-3">{order.quantity - order.remainingQty}</td>
              <td className="px-3 py-3">{price.format(order.price)}</td>
              <td className="px-3 py-3">{order.status.replaceAll("_", " ")}</td>
              <td className="px-3 py-3">{new Date(order.createdAt).toLocaleString()}</td>
              <td className="px-3 py-3">{canCancel(order)
                ? <button type="button" className={`${buttonStyle} text-rose-400`}
                    disabled={Boolean(cancelling)} onClick={() => cancel(order)}>
                    {cancelling === order.id ? "Cancelling…" : "Cancel"}
                  </button>
                : "—"}</td>
            </tr>)}
          </tbody>
        </table>
      </div>}
      <footer className="flex justify-end items-center gap-3 border-t border-apex-border p-3 text-xs">
        <button type="button" className={buttonStyle} disabled={page === 0 || Boolean(cancelling)}
          onClick={() => changeView(page - 1)}>Previous</button>
        <span>Page {page + 1}</span>
        <button type="button" className={buttonStyle} disabled={!history?.hasNext || Boolean(cancelling)}
          onClick={() => changeView(page + 1)}>Next</button>
      </footer>
    </dialog>
  );
}
