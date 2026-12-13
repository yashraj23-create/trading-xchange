import { useEffect, useState } from "react";
import { INITIAL_INSTRUMENTS } from "../../data/mockMarketData";
import { request } from "../../services/apiClient";

export const sampleIndices = [
  { symbol: "NIFTY 50", price: 24481.60, currency: "INR", change: .92, series: [12,14,13,16,15,19,17,21,22,25] },
  { symbol: "S&P 500", price: 5790.20, change: .64, series: [12,11,14,18,16,20,19,21,24,23] },
  { symbol: "NIKKEI 225", price: 38490.17, change: -.38, series: [26,28,25,27,21,23,21,19,20,17] },
];

const sample = INITIAL_INSTRUMENTS.map((row, index) => ({
  ...row,
  change: row.changePercent,
  volume: Number.parseFloat(row.volume) * 1e6,
  series: [0, .15, .09, .45, .29, .63, .49, .7, .73, 1].map((progress, i) =>
    row.prevClose + (row.price - row.prevClose) * (progress + Math.sin(i * (index + 1)) * .11)),
}));

const initial = { rows: sample, source: "sample" };

export function useLandingMarket(token) {
  const [snapshot, setSnapshot] = useState(initial);
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    const { signal } = controller;
    const options = { signal, headers: { Authorization: `Bearer ${token}`, "ngrok-skip-browser-warning": "true" } };
    let timer;

    async function refresh() {
      try {
        const quotes = await request("/api/stocks/quotes", options);
        if (!Array.isArray(quotes) || !quotes.length) throw new Error("No exchange quotes");
        const to = new Date();
        const from = new Date(to.getTime() - 86_400_000);
        const params = new URLSearchParams({ interval: "1h", from: from.toISOString(), to: to.toISOString() });
        const rows = await Promise.all(quotes.slice(0, 12).map(async quote => {
          const row = { symbol: quote.symbol, price: quote.currentPrice, currency: "INR" };
          try {
            const candles = await request(`/api/stocks/${encodeURIComponent(quote.id)}/candles?${params}`, options);
            if (!Array.isArray(candles) || !candles.length) return row;
            const openingPrice = Number(candles[0].open);
            const last = Number(candles.at(-1).close);
            return {
              ...row,
              change: openingPrice > 0 ? (last / openingPrice - 1) * 100 : null,
              volume: candles.reduce((sum, candle) => sum + Number(candle.volume), 0),
              series: candles.map(candle => Number(candle.close)),
            };
          } catch {
            return row;
          }
        }));
        if (!signal.aborted) setSnapshot({ rows, source: "exchange" });
      } catch {
        if (!signal.aborted) {
          setSnapshot(previous => previous.source === "sample" ? previous : { ...previous, source: "cached" });
        }
      } finally {
        if (!signal.aborted) timer = setTimeout(refresh, 30000);
      }
    }

    refresh();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [token]);
  return token ? snapshot : initial;
}
