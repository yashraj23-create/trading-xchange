import { useEffect, useState } from "react";
import { apiUrl, request } from "../services/apiClient";
import { marketDepthView } from "../services/marketDepth";

export default function useMarketDepth(stockId, token) {
  const [view, setView] = useState(null);

  useEffect(() => {
    if (!stockId || !token) return;
    const abort = new AbortController();
    const encodedStockId = encodeURIComponent(stockId);
    let socket;
    let retryTimer;
    let pollTimer;
    let connectionTimer;
    let live = false;
    let socketSnapshots = 0;
    let retryDelay = 1000;

    function show(orderBook, status) {
      setView({ stockId, token, orderBook, status });
    }

    function reconnecting() {
      setView(previous => previous?.stockId === stockId && previous?.token === token
        ? { ...previous, status: "Reconnecting" }
        : { stockId, token, orderBook: null, status: "Reconnecting" });
    }

    async function poll() {
      if (!live) {
        const previousSnapshots = socketSnapshots;
        try {
          const data = await request(`/api/stocks/${encodedStockId}/order-book`, {
            signal: abort.signal,
            headers: { Authorization: `Bearer ${token}`, "ngrok-skip-browser-warning": "true" },
          });
          if (!abort.signal.aborted && !live && socketSnapshots === previousSnapshots) {
            const snapshot = marketDepthView(data, stockId);
            if (snapshot) show(snapshot, "Polling");
          }
        } catch {
          if (!abort.signal.aborted && !live && socketSnapshots === previousSnapshots) reconnecting();
        }
      }
      if (!abort.signal.aborted) pollTimer = setTimeout(poll, 3000);
    }

    function retry() {
      retryTimer = setTimeout(connect, retryDelay);
      retryDelay = Math.min(retryDelay * 2, 15000);
    }

    function connect() {
      if (abort.signal.aborted) return;
      const url = new URL(apiUrl(`/api/market-depth?stockId=${encodedStockId}`), window.location.href);
      url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
      try {
        socket = new WebSocket(url, ["apex.depth.v1", `bearer.${token}`]);
      } catch {
        reconnecting();
        retry();
        return;
      }
      connectionTimer = setTimeout(() => socket.close(), 7000);
      socket.onmessage = ({ data }) => {
        if (abort.signal.aborted) return;
        let snapshot;
        try {
          snapshot = marketDepthView(JSON.parse(data), stockId);
        } catch {
          return;
        }
        if (snapshot) {
          clearTimeout(connectionTimer);
          live = true;
          socketSnapshots += 1;
          retryDelay = 1000;
          show(snapshot, "Live");
        }
      };
      socket.onclose = () => {
        clearTimeout(connectionTimer);
        live = false;
        if (abort.signal.aborted) return;
        reconnecting();
        retry();
      };
    }

    connect();
    poll();
    return () => {
      abort.abort();
      clearTimeout(connectionTimer);
      clearTimeout(retryTimer);
      clearTimeout(pollTimer);
      socket?.close();
    };
  }, [stockId, token]);

  return view?.stockId === stockId && view?.token === token ? view : { orderBook: null, status: "Connecting" };
}
