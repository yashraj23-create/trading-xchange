import React, { useEffect, useRef, useState } from "react";
import { CandlestickSeries, ColorType, HistogramSeries, createChart } from "lightweight-charts";
import { useAuth } from "../context/AuthContext";
import { request } from "../services/apiClient";

const intervals = { "1m": 60, "5m": 300, "15m": 900, "1h": 3600, "1d": 86400 };

export default function PriceChart({ instrument }) {
  const { authToken } = useAuth();
  const stockId = instrument?.id;
  const [interval, setIntervalName] = useState("1m");
  const [message, setMessage] = useState("");
  const container = useRef(null);

  useEffect(() => {
    if (!stockId || !authToken) return;
    const chart = createChart(container.current, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: "#94a3b8" },
      grid: { vertLines: { color: "#1e293b66" }, horzLines: { color: "#1e293b66" } },
      timeScale: { timeVisible: interval !== "1d", secondsVisible: false },
      rightPriceScale: { scaleMargins: { top: 0.08, bottom: 0.24 } }
    });
    const up = "#10b981";
    const down = "#f43f5e";
    const prices = chart.addSeries(CandlestickSeries, {
      upColor: up, downColor: down, wickUpColor: up, wickDownColor: down,
      borderVisible: false, priceFormat: { type: "price", precision: 4, minMove: 0.0001 }
    });
    const volumes = chart.addSeries(HistogramSeries, {
      priceScaleId: "volume", priceFormat: { type: "volume" },
      lastValueVisible: false, priceLineVisible: false
    });
    volumes.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });

    const controller = new AbortController();
    const width = intervals[interval] * 1000;
    let timer;
    let lastBucket;
    let bars = [];
    setMessage("Loading trades…");

    async function refresh() {
      try {
        const now = Date.now();
        const bucket = Math.floor(now / width) * width;
        const start = bucket - 179 * width;
        // Re-read the previous bucket too, so a fill committed across a boundary is included.
        const from = lastBucket === undefined ? start : Math.max(start, lastBucket - width);
        const params = new URLSearchParams({
          interval, from: new Date(from).toISOString(), to: new Date(now).toISOString()
        });
        const rows = await request(`/api/stocks/${stockId}/candles?${params}`, {
          signal: controller.signal,
          headers: { Authorization: `Bearer ${authToken}`, "ngrok-skip-browser-warning": "true" }
        });
        if (controller.signal.aborted) return;
        const wasEmpty = bars.length === 0;
        bars = bars.filter(bar => bar.time * 1000 >= start && bar.time * 1000 < from)
          .concat(rows.map(row => ({ ...row, time: Date.parse(row.timestamp) / 1000 })));
        prices.setData(bars);
        volumes.setData(bars.map(bar => ({
          time: bar.time, value: bar.volume, color: (bar.close >= bar.open ? up : down) + "80"
        })));
        if (wasEmpty && bars.length) chart.timeScale().fitContent();
        lastBucket = bucket;
        setMessage(bars.length ? "" : "No trades in the last 180 intervals");
      } catch {
        if (!controller.signal.aborted) setMessage("Chart update failed. Retrying…");
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(refresh, 10000);
      }
    }

    refresh();
    return () => {
      controller.abort();
      clearTimeout(timer);
      chart.remove();
    };
  }, [stockId, interval, authToken]);

  return (
    <div className="flex flex-col h-full bg-apex-panel select-none relative">
      <div className="h-10 px-3 bg-apex-panel border-b border-apex-border flex items-center justify-between shrink-0 font-mono text-xs text-slate-400">
        <span>Price History · UTC</span>
        {instrument && <strong className="text-white">{instrument.symbol}</strong>}
        <select aria-label="Candle interval" className="bg-apex-panel text-white cursor-pointer"
          value={interval} onChange={event => setIntervalName(event.target.value)}>
          {Object.keys(intervals).map(value => <option key={value}>{value}</option>)}
        </select>
      </div>
      <div className="relative flex-1 min-h-[300px] bg-apex-bg/70">
        <div ref={container} className="absolute inset-0" />
        {(!stockId || !authToken || message) && (
          <div role="status" className="absolute inset-0 grid place-items-center text-xs text-slate-400 pointer-events-none z-10">
            {!stockId ? "Select a stock to view its details" : !authToken ? "Sign in to view trades" : message}
          </div>
        )}
      </div>
    </div>
  );
}
