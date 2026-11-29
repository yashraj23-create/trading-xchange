import React, { useEffect, useRef, useState } from "react";
import { createChart, ColorType, CrosshairMode, CandlestickSeries, HistogramSeries } from "lightweight-charts";
import { generateCandleData } from "../data/mockMarketData";
import { RefreshCw } from "lucide-react";

const INTERVALS = [
  { label: "1m", value: "1m" },
  { label: "5m", value: "5m" },
  { label: "15m", value: "15m" },
  { label: "1h", value: "1h" },
  { label: "1D", value: "1D" }
];

export default function PriceChart({ instrument }) {
  const chartContainerRef = useRef(null);
  const chartInstanceRef = useRef(null);
  const candleSeriesRef = useRef(null);
  const volumeSeriesRef = useRef(null);

  const [activeInterval, setActiveInterval] = useState("15m");
  const [crosshairData, setCrosshairData] = useState(null);

  // Initialize and maintain Lightweight Chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    // Create TradingView Lightweight Chart instance
    const chart = createChart(chartContainerRef.current, {
      width: chartContainerRef.current.clientWidth,
      height: chartContainerRef.current.clientHeight || 420,
      layout: {
        background: { type: ColorType.Solid, color: "#0d111a" },
        textColor: "#94a3b8",
        fontSize: 11,
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
      },
      grid: {
        vertLines: { color: "#161d2b" },
        horzLines: { color: "#161d2b" }
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: "#3b82f6",
          width: 1,
          style: 2, // Dashed
          labelBackgroundColor: "#1e293b"
        },
        horzLine: {
          color: "#3b82f6",
          width: 1,
          style: 2,
          labelBackgroundColor: "#1e293b"
        }
      },
      rightPriceScale: {
        borderColor: "#1f293d",
        scaleMargins: {
          top: 0.1,
          bottom: 0.22
        }
      },
      timeScale: {
        borderColor: "#1f293d",
        timeVisible: true,
        secondsVisible: false
      }
    });

    // Add Candlestick Series (v5 API)
    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: "#10b981",
      downColor: "#ef4444",
      borderVisible: false,
      wickUpColor: "#10b981",
      wickDownColor: "#ef4444"
    });

    // Add Volume Histogram Series (v5 API)
    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: {
        type: "volume"
      },
      priceScaleId: "" // overlay mode
    });

    volumeSeries.priceScale().applyOptions({
      scaleMargins: {
        top: 0.8,
        bottom: 0
      }
    });

    chartInstanceRef.current = chart;
    candleSeriesRef.current = candleSeries;
    volumeSeriesRef.current = volumeSeries;

    // Crosshair move subscription for live price readout
    const handleCrosshairMove = (param) => {
      if (
        param.point === undefined ||
        !param.time ||
        param.point.x < 0 ||
        param.point.x > chartContainerRef.current.clientWidth ||
        param.point.y < 0 ||
        param.point.y > chartContainerRef.current.clientHeight
      ) {
        setCrosshairData(null);
      } else {
        const candle = param.seriesData.get(candleSeries);
        if (candle) {
          setCrosshairData({
            open: candle.open,
            high: candle.high,
            low: candle.low,
            close: candle.close
          });
        }
      }
    };

    chart.subscribeCrosshairMove(handleCrosshairMove);

    // Responsive resize handler
    const handleResize = () => {
      if (chartContainerRef.current && chartInstanceRef.current) {
        chartInstanceRef.current.applyOptions({
          width: chartContainerRef.current.clientWidth,
          height: chartContainerRef.current.clientHeight
        });
      }
    };

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(chartContainerRef.current);

    return () => {
      chart.unsubscribeCrosshairMove(handleCrosshairMove);
      resizeObserver.disconnect();
      chart.remove();
      chartInstanceRef.current = null;
    };
  }, []);

  // Update candlestick data when instrument or interval changes
  useEffect(() => {
    if (!candleSeriesRef.current || !volumeSeriesRef.current || !instrument) return;

    const { candles, volumeData } = generateCandleData(
      instrument.price,
      activeInterval,
      90
    );

    candleSeriesRef.current.setData(candles);
    volumeSeriesRef.current.setData(volumeData);

    if (chartInstanceRef.current) {
      chartInstanceRef.current.timeScale().fitContent();
    }
  }, [instrument?.symbol, instrument?.price, activeInterval]);

  const handleResetView = () => {
    if (chartInstanceRef.current) {
      chartInstanceRef.current.timeScale().fitContent();
    }
  };

  return (
    <div className="flex flex-col h-full bg-apex-panel select-none relative">
      {/* Chart Toolbar */}
      <div className="h-10 px-3 bg-apex-panel border-b border-apex-border flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          {/* Interval Switcher */}
          <div className="flex items-center space-x-1">
            {INTERVALS.map((intv) => (
              <button
                key={intv.value}
                type="button"
                onClick={() => setActiveInterval(intv.value)}
                className={`px-2 py-0.5 rounded text-xs font-mono font-medium transition-colors ${
                  activeInterval === intv.value
                    ? "bg-blue-600/20 text-blue-400 border border-blue-500/40"
                    : "text-slate-400 hover:text-white hover:bg-apex-hover"
                }`}
              >
                {intv.label}
              </button>
            ))}
          </div>

          <div className="h-4 w-px bg-apex-border hidden sm:block" />

          {/* Indicator tag */}
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-mono text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            Candles (Lightweight Charts)
          </span>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleResetView}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-apex-hover transition-colors"
            title="Reset chart scale"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Crosshair live OHLC strip */}
      <div className="px-3 py-1 bg-apex-bg/70 border-b border-apex-border/40 text-[10px] font-mono flex flex-wrap gap-4 text-slate-400 shrink-0">
        <span>
          Sym: <strong className="text-white">{instrument?.symbol}</strong>
        </span>
        {crosshairData ? (
          <>
            <span>
              O: <strong className="text-slate-200">₹{crosshairData.open.toFixed(2)}</strong>
            </span>
            <span>
              H: <strong className="text-emerald-400">₹{crosshairData.high.toFixed(2)}</strong>
            </span>
            <span>
              L: <strong className="text-rose-400">₹{crosshairData.low.toFixed(2)}</strong>
            </span>
            <span>
              C: <strong className="text-slate-200">₹{crosshairData.close.toFixed(2)}</strong>
            </span>
          </>
        ) : (
          <>
            <span>
              O: <strong className="text-slate-200">₹{instrument?.open.toFixed(2)}</strong>
            </span>
            <span>
              H: <strong className="text-emerald-400">₹{instrument?.high.toFixed(2)}</strong>
            </span>
            <span>
              L: <strong className="text-rose-400">₹{instrument?.low.toFixed(2)}</strong>
            </span>
            <span>
              C: <strong className="text-slate-200">₹{instrument?.price.toFixed(2)}</strong>
            </span>
            <span className="text-slate-500 hidden md:inline">
              (Hover over chart for inspection)
            </span>
          </>
        )}
      </div>

      {/* Chart Canvas Container */}
      <div
        ref={chartContainerRef}
        className="flex-1 w-full h-full min-h-[300px] relative overflow-hidden"
      />
    </div>
  );
}
