import React, { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import MarketHeader from "../components/MarketHeader";
import MarketWatch from "../components/MarketWatch";
import PriceChart from "../components/PriceChart";
import OrderBook from "../components/OrderBook";
import OrderEntry from "../components/OrderEntry";
import RecentTrades from "../components/RecentTrades";
import OrdersModal from "../components/OrdersModal";

import { INITIAL_INSTRUMENTS } from "../data/mockMarketData";
import { generateOrderBook } from "../data/mockOrderBook";
import { generateRecentTrades, generateSingleTrade } from "../data/mockTrades";

export default function TradingTerminal() {
  const [instruments, setInstruments] = useState(INITIAL_INSTRUMENTS);
  const [selectedSymbol, setSelectedSymbol] = useState(INITIAL_INSTRUMENTS[0].symbol);
  const [orderBook, setOrderBook] = useState(null);
  const [recentTrades, setRecentTrades] = useState([]);
  const [selectedLimitPrice, setSelectedLimitPrice] = useState(null);
  const [isOrdersModalOpen, setIsOrdersModalOpen] = useState(false);
  const [bottomTab, setBottomTab] = useState("orderbook"); // 'orderbook' | 'trades'
  const [showMobileMarketWatch, setShowMobileMarketWatch] = useState(false);

  // Active instrument object
  const activeInstrument =
    instruments.find((i) => i.symbol === selectedSymbol) || instruments[0];

  // Refresh OrderBook and RecentTrades when selected instrument changes
  useEffect(() => {
    if (activeInstrument) {
      setOrderBook(generateOrderBook(activeInstrument.price, 8));
      setRecentTrades(generateRecentTrades(activeInstrument.price, 16));
      setSelectedLimitPrice(activeInstrument.price);
    }
  }, [selectedSymbol]);

  // Simulated live market price ticks
  useEffect(() => {
    const timer = setInterval(() => {
      setInstruments((prevInstruments) => {
        return prevInstruments.map((inst) => {
          if (inst.symbol === selectedSymbol) {
            // Subtle random walk tick between -0.15% and +0.15%
            const pctChange = (Math.random() - 0.49) * 0.003;
            const delta = +(inst.price * pctChange).toFixed(2);
            const newPrice = +(inst.price + delta).toFixed(2);
            const newHigh = Math.max(inst.high, newPrice);
            const newLow = Math.min(inst.low, newPrice);
            const newTotalChange = +(newPrice - inst.prevClose).toFixed(2);
            const newTotalPercent = +((newTotalChange / inst.prevClose) * 100).toFixed(2);

            return {
              ...inst,
              price: newPrice,
              change: newTotalChange,
              changePercent: newTotalPercent,
              high: newHigh,
              low: newLow
            };
          }
          return inst;
        });
      });

      // Also occasionally add a simulated trade to RecentTrades
      if (Math.random() > 0.4 && activeInstrument) {
        const newTrade = generateSingleTrade(activeInstrument.price);
        setRecentTrades((prev) => [newTrade, ...prev.slice(0, 24)]);
      }

      // Slightly perturb order book prices around new price
      if (activeInstrument) {
        setOrderBook(generateOrderBook(activeInstrument.price, 8));
      }
    }, 3800);

    return () => clearInterval(timer);
  }, [selectedSymbol, activeInstrument?.price]);

  const handleSelectInstrument = (symbol) => {
    setSelectedSymbol(symbol);
    setShowMobileMarketWatch(false);
  };

  const handleSelectPriceFromBook = (price) => {
    setSelectedLimitPrice(price);
  };

  const handleOrderSubmitted = (order) => {
    // Add trade to recent trades list
    setRecentTrades((prev) => [
      {
        id: `trd-${Date.now()}`,
        price: order.price,
        quantity: order.quantity,
        time: new Date().toLocaleTimeString(),
        side: order.side.toLowerCase()
      },
      ...prev
    ]);
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-apex-bg text-apex-text overflow-hidden">
      {/* 1. Global Navbar */}
      <Navbar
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
            selectedSymbol={selectedSymbol}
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
                  currentPrice={activeInstrument?.price}
                  onSelectPrice={handleSelectPriceFromBook}
                />
              </div>

              {/* Recent Trades: Visible always on lg+, controlled by tab on mobile/md */}
              <div
                className={`w-full lg:w-72 shrink-0 h-full min-w-0 ${
                  bottomTab === "trades" ? "block" : "hidden lg:block"
                }`}
              >
                <RecentTrades trades={recentTrades} />
              </div>
            </div>
          </div>
        </main>

        {/* Right Panel: Order Entry Form */}
        <aside className="w-80 lg:w-88 shrink-0 h-full border-l border-apex-border bg-apex-panel hidden sm:block">
          <OrderEntry
            instrument={activeInstrument}
            selectedLimitPrice={selectedLimitPrice}
            onOrderSuccess={handleOrderSubmitted}
          />
        </aside>
      </div>

      {/* Orders Manager Modal */}
      <OrdersModal
        isOpen={isOrdersModalOpen}
        onClose={() => setIsOrdersModalOpen(false)}
      />
    </div>
  );
}
