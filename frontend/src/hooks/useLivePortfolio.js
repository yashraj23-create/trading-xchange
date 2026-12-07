import { useCallback, useEffect, useRef, useState } from "react";
import { request } from "../services/apiClient";

const POLL_INTERVAL_MS = 5000;

export default function useLivePortfolio(authToken) {
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const pending = useRef(null);

  const load = useCallback(async (background = false) => {
    if (!authToken || (background && pending.current)) return;
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    if (!background) setLoading(true);
    try {
      const data = await request("/portfolio", {
        cache: "no-store",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${authToken}`,
          "ngrok-skip-browser-warning": "true"
        }
      });
      if (!Array.isArray(data?.holdings) || !Array.isArray(data?.recentTrades)) {
        throw new Error("The server did not return portfolio data.");
      }
      if (pending.current === controller) {
        setSnapshot({ token: authToken, data });
        setError(null);
      }
    } catch (err) {
      if (pending.current === controller) setError({ token: authToken, message: err.message || "Unable to load portfolio." });
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        if (!background) setLoading(false);
      }
    }
  }, [authToken]);

  const refresh = useCallback(() => load(), [load]);

  useEffect(() => {
    if (!authToken) return;
    load();
    const poll = () => {
      if (!document.hidden) load(true);
    };
    const interval = setInterval(poll, POLL_INTERVAL_MS);
    document.addEventListener("visibilitychange", poll);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", poll);
      pending.current?.abort();
      pending.current = null;
    };
  }, [authToken, load]);

  return {
    dashboard: snapshot?.token === authToken ? snapshot.data : null,
    loading: Boolean(authToken && loading),
    error: authToken ? error?.token === authToken ? error.message : "" : "Sign in to view your portfolio.",
    refresh
  };
}
