import React, { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import MarketHeader from "../components/MarketHeader";
import MarketWatch from "../components/MarketWatch";
import PriceChart from "../components/PriceChart";
import OrderBook from "../components/OrderBook";
import OrderEntry from "../components/OrderEntry";
import RecentTrades from "../components/RecentTrades";
import OrdersModal from "../components/OrdersModal";

import { useAuth } from "../context/AuthContext";
import { request } from "../services/apiClient";
import useLivePortfolio from "../hooks/useLivePortfolio";
import useMarketDepth from "../hooks/useMarketDepth";

export default function TradingTerminal() {
  const { authToken } = useAuth();
  const { dashboard, error: portfolioError, refresh: refreshPortfolio } = useLivePortfolio(authToken);
  const [walletBalance, setWalletBalance] = useState(null);
  const [walletRefresh, setWalletRefresh] = useState(0);
  const [instruments, setInstruments] = useState([]);
  const [selectedStockId, setSelectedStockId] = useState(null);
  const [selectedBookPrice, setSelectedBookPrice] = useState(null);
  const { orderBook, status: depthStatus } = useMarketDepth(selectedStockId, authToken);
  const [loadingStocks, setLoadingStocks] = useState(true);
  const [stockError, setStockError] = useState("");
  const [isOrdersModalOpen, setIsOrdersModalOpen] = useState(false);
  const [bottomTab, setBottomTab] = useState("orderbook"); // 'orderbook' | 'trades'
  const [showMobileMarketWatch, setShowMobileMarketWatch] = useState(false);

  const activeInstrument =
    instruments.find((instrument) => instrument.id === selectedStockId);

  const holding = dashboard?.holdings.find((item) => item.symbol === activeInstrument?.symbol && item.quantity > 0);
  const pnl = holding?.pnl;

  const handleOrderSuccess = () => {
    setWalletRefresh((count) => count + 1);
    refreshPortfolio();
  };

  useEffect(() => {
    const controller = new AbortController();
    let timer;

    async function loadStocks() {
      try {
        const stocks = await request("/api/stocks/quotes", {
          signal: controller.signal,
          headers: {
            Authorization: `Bearer ${authToken}`,
            "ngrok-skip-browser-warning": "true"
          }
        });
        if (!Array.isArray(stocks)) throw new Error("Unexpected stock list response.");
        if (controller.signal.aborted) return;
        setInstruments(stocks);
        setStockError("");
        setSelectedStockId(id => stocks.some(stock => stock.id === id) ? id : stocks[0]?.id ?? null);
      } catch (error) {
        if (!controller.signal.aborted) {
          setStockError(error.details?.errorMessage || error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingStocks(false);
          timer = setTimeout(loadStocks, 5000);
        }
      }
    }

    loadStocks();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [authToken, walletRefresh]);

  const handleSelectInstrument = (stockId) => {
    setSelectedBookPrice(null);
    setSelectedStockId(stockId);
    setShowMobileMarketWatch(false);
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-apex-bg text-apex-text overflow-hidden">
      {/* 1. Global Navbar */}
      <Navbar
        walletRefresh={walletRefresh}
        onWalletBalanceChange={setWalletBalance}
        onOpenOrders={() => setIsOrdersModalOpen(true)}
        onSelectMarketTab={() => setShowMobileMarketWatch((prev) => !prev)}
        activeNavTab="trading"
      />

      {/* 2. Market Header (Active Instrument Summary) */}
      <MarketHeader instrument={activeInstrument} />

      {/* 3. Terminal Workspace Grid */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Panel: Market Watch */}
        <aside
          className={`w-72 lg:w-80 shrink-0 h-full z-20 transition-transform md:translate-x-0 ${
            showMobileMarketWatch
              ? "absolute inset-y-0 left-0 translate-x-0 shadow-2xl"
              : "hidden md:block"
          }`}
        >
          <MarketWatch
            instruments={instruments}
            selectedStockId={selectedStockId}
            loading={loadingStocks}
            error={stockError}
            onSelectInstrument={handleSelectInstrument}
          />
        </aside>

        {/* Center Panel: Chart & Data Panels */}
        <main className="flex-1 flex flex-col min-w-0 h-full border-r border-apex-border">
          {/* Top Half: Interactive Lightweight Chart */}
          <div className="flex-1 min-h-[340px] border-b border-apex-border overflow-hidden">
            <PriceChart instrument={activeInstrument} />
          </div>

          {/* Bottom Half: Order Book and Recent Trades (Split View on larger screens, Tabs on medium) */}
          <div className="h-64 shrink-0 flex flex-col">
            {/* Tab header on smaller screens */}
            <div className="flex lg:hidden bg-apex-panel border-b border-apex-border px-3 shrink-0">
              <button
                type="button"
                onClick={() => setBottomTab("orderbook")}
                className={`px-3 py-2 text-xs font-mono font-medium border-b-2 transition-colors ${
                  bottomTab === "orderbook"
                    ? "border-blue-500 text-blue-400"
                    : "border-transparent text-slate-400 hover:text-white"
                }`}
              >
                Order Book
              </button>
              <button
                type="button"
                onClick={() => setBottomTab("trades")}
                className={`px-3 py-2 text-xs font-mono font-medium border-b-2 transition-colors ${
                  bottomTab === "trades"
                    ? "border-blue-500 text-blue-400"
                    : "border-transparent text-slate-400 hover:text-white"
                }`}
              >
                Recent Trades
              </button>
            </div>

            {/* Content areas */}
            <div className="flex-1 flex overflow-hidden">
              {/* Order Book: Visible always on lg+, controlled by tab on mobile/md */}
              <div
                className={`flex-1 h-full min-w-0 ${
                  bottomTab === "orderbook" ? "block" : "hidden lg:block"
                }`}
              >
                <OrderBook
                  orderBook={orderBook}
                  status={selectedStockId ? depthStatus : "Select a stock"}
                  onSelectPrice={(price) => setSelectedBookPrice({ stockId: selectedStockId, price })}
                />
              </div>

              {/* Recent Trades: Visible always on lg+, controlled by tab on mobile/md */}
              <div
                className={`w-full lg:w-72 shrink-0 h-full min-w-0 ${
                  bottomTab === "trades" ? "block" : "hidden lg:block"
                }`}
              >
                <RecentTrades />
              </div>
            </div>
          </div>
        </main>

        {/* Right Panel: Order Entry Form */}
        <aside className="w-80 lg:w-88 shrink-0 h-full border-l border-apex-border bg-apex-panel hidden sm:flex sm:flex-col">
          {activeInstrument ? (
            <>
              {(dashboard || portfolioError) && (
                <div className="shrink-0 border-b border-apex-border px-3.5 py-3 text-xs">
                  {holding && !portfolioError && (
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-300">Unrealized P&amp;L · {holding.quantity} shares</span>
                      <span className={pnl == null || pnl === 0 ? "text-slate-300" : pnl > 0 ? "text-emerald-400" : "text-rose-400"}>
                        {pnl == null ? "—" : Number(pnl).toLocaleString("en-IN", {
                          style: "currency", currency: "INR", signDisplay: "exceptZero"
                        })}
                      </span>
                    </div>
                  )}
                  {dashboard && !holding && !portfolioError && (
                    <p className="text-slate-400">No open position in {activeInstrument.symbol}.</p>
                  )}
                  {portfolioError && <p className="mt-1 text-amber-300">Live P&amp;L refresh unavailable.</p>}
                </div>
              )}
              <div className="min-h-0 flex-1">
                <OrderEntry
                  key={activeInstrument.id}
                  instrument={activeInstrument}
                  selectedBookPrice={selectedBookPrice?.stockId === activeInstrument.id ? selectedBookPrice : null}
                  walletBalance={walletBalance}
                  onOrderSuccess={handleOrderSuccess}
                />
              </div>
            </>
          ) : (
            <div className="p-4 text-center text-xs text-slate-500">Select a stock to enter an order.</div>
          )}
        </aside>
      </div>

      {/* Orders Manager Modal */}
      <OrdersModal
        isOpen={isOrdersModalOpen}
        onCancel={handleOrderSuccess}
        onClose={() => setIsOrdersModalOpen(false)}
      />
    </div>
  );
}
