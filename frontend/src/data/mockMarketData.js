/** Mock market instruments and simulated candlestick data for Apex Exchange. */

export const INITIAL_INSTRUMENTS = [
  {
    symbol: "AURV",
    name: "Aurivale Energy",
    price: 124.50,
    change: 1.67,
    changePercent: 1.36,
    high: 125.65,
    low: 123.43,
    volume: "58.42M",
    open: 123.53,
    prevClose: 122.83,
    marketCap: "2.81T",
    peRatio: "31.4",
    volatility: 0.012
  },
  {
    symbol: "BRIX",
    name: "Brixhaven Industries",
    price: 87.25,
    change: 1.04,
    changePercent: 1.21,
    high: 87.71,
    low: 86.62,
    volume: "24.18M",
    open: 86.66,
    prevClose: 86.21,
    marketCap: "3.18T",
    peRatio: "36.8",
    volatility: 0.011
  },
  {
    symbol: "CORA",
    name: "Coral Arc Systems",
    price: 218.75,
    change: -1.49,
    changePercent: -0.68,
    high: 221.42,
    low: 217.82,
    volume: "21.65M",
    open: 220.55,
    prevClose: 220.24,
    marketCap: "2.19T",
    peRatio: "25.2",
    volatility: 0.014
  },
  {
    symbol: "DRFT",
    name: "Driftwood Logistics",
    price: 63.40,
    change: 1.07,
    changePercent: 1.72,
    high: 63.91,
    low: 62.62,
    volume: "37.89M",
    open: 62.75,
    prevClose: 62.33,
    marketCap: "1.94T",
    peRatio: "42.1",
    volatility: 0.015
  },
  {
    symbol: "ELMR",
    name: "Elmridge Foods",
    price: 96.80,
    change: -2.39,
    changePercent: -2.41,
    high: 99.34,
    low: 95.94,
    volume: "68.30M",
    open: 98.72,
    prevClose: 99.19,
    marketCap: "695.8B",
    peRatio: "58.7",
    volatility: 0.025
  },
  {
    symbol: "FLNV",
    name: "Fennel Valley Robotics",
    price: 345.20,
    change: 6.02,
    changePercent: 1.77,
    high: 347.66,
    low: 340.96,
    volume: "18.90M",
    open: 341.37,
    prevClose: 339.18,
    marketCap: "1.28T",
    peRatio: "27.5",
    volatility: 0.016
  },
  {
    symbol: "GRNF",
    name: "Greenford Materials",
    price: 112.60,
    change: 3.74,
    changePercent: 3.44,
    high: 114.13,
    low: 109.44,
    volume: "89.12M",
    open: 110.07,
    prevClose: 108.86,
    marketCap: "3.06T",
    peRatio: "52.3",
    volatility: 0.022
  },
  {
    symbol: "HLVX",
    name: "Heliovex Solar",
    price: 189.30,
    change: -1.09,
    changePercent: -0.57,
    high: 191.79,
    low: 188.13,
    volume: "4.75M",
    open: 190.93,
    prevClose: 190.39,
    marketCap: "285.4B",
    peRatio: "38.9",
    volatility: 0.017
  },
  {
    symbol: "IRWL",
    name: "Ironwell Manufacturing",
    price: 157.90,
    change: 1.03,
    changePercent: 0.66,
    high: 159.16,
    low: 156.94,
    volume: "9.84M",
    open: 157.17,
    prevClose: 156.87,
    marketCap: "589.6B",
    peRatio: "12.1",
    volatility: 0.009
  },
  {
    symbol: "JSPR",
    name: "Jasper Peak Telecom",
    price: 75.15,
    change: 0.23,
    changePercent: 0.31,
    high: 75.56,
    low: 74.82,
    volume: "6.12M",
    open: 74.96,
    prevClose: 74.92,
    marketCap: "558.2B",
    peRatio: "29.4",
    volatility: 0.008
  },
  {
    symbol: "KSTR",
    name: "Kestrel River Motors",
    price: 264.00,
    change: 3.54,
    changePercent: 1.36,
    high: 266.43,
    low: 261.73,
    volume: "58.42M",
    open: 261.95,
    prevClose: 260.46,
    marketCap: "2.81T",
    peRatio: "31.4",
    volatility: 0.012
  },
  {
    symbol: "LUMF",
    name: "Lumenfield Electronics",
    price: 132.45,
    change: 1.58,
    changePercent: 1.21,
    high: 133.14,
    low: 131.49,
    volume: "24.18M",
    open: 131.55,
    prevClose: 130.87,
    marketCap: "3.18T",
    peRatio: "36.8",
    volatility: 0.011
  },
  {
    symbol: "MRDN",
    name: "Meridian Grove Pharma",
    price: 412.70,
    change: -2.81,
    changePercent: -0.68,
    high: 417.73,
    low: 410.94,
    volume: "21.65M",
    open: 416.09,
    prevClose: 415.51,
    marketCap: "2.19T",
    peRatio: "25.2",
    volatility: 0.014
  },
  {
    symbol: "NVCR",
    name: "Novacrest Networks",
    price: 178.05,
    change: 3.01,
    changePercent: 1.72,
    high: 179.48,
    low: 175.85,
    volume: "37.89M",
    open: 176.24,
    prevClose: 175.04,
    marketCap: "1.94T",
    peRatio: "42.1",
    volatility: 0.015
  },
  {
    symbol: "OAKS",
    name: "Oakstrand Retail",
    price: 54.90,
    change: -1.36,
    changePercent: -2.42,
    high: 56.34,
    low: 54.41,
    volume: "68.30M",
    open: 55.99,
    prevClose: 56.26,
    marketCap: "695.8B",
    peRatio: "58.7",
    volatility: 0.025
  },
  {
    symbol: "PNCL",
    name: "Pinecliff Textiles",
    price: 39.75,
    change: 0.69,
    changePercent: 1.77,
    high: 40.03,
    low: 39.26,
    volume: "18.90M",
    open: 39.31,
    prevClose: 39.06,
    marketCap: "1.28T",
    peRatio: "27.5",
    volatility: 0.016
  },
  {
    symbol: "QRTZ",
    name: "Quartz Harbor Mining",
    price: 205.50,
    change: 6.83,
    changePercent: 3.44,
    high: 208.30,
    low: 199.74,
    volume: "89.12M",
    open: 200.89,
    prevClose: 198.67,
    marketCap: "3.06T",
    peRatio: "52.3",
    volatility: 0.022
  },
  {
    symbol: "RVNT",
    name: "Riven Trail Software",
    price: 291.35,
    change: -1.67,
    changePercent: -0.57,
    high: 295.18,
    low: 289.55,
    volume: "4.75M",
    open: 293.86,
    prevClose: 293.02,
    marketCap: "285.4B",
    peRatio: "38.9",
    volatility: 0.017
  },
  {
    symbol: "SLMR",
    name: "Silvermere Utilities",
    price: 116.20,
    change: 0.76,
    changePercent: 0.66,
    high: 117.13,
    low: 115.50,
    volume: "9.84M",
    open: 115.66,
    prevClose: 115.44,
    marketCap: "589.6B",
    peRatio: "12.1",
    volatility: 0.009
  },
  {
    symbol: "TRNV",
    name: "Terranova BioSystems",
    price: 327.80,
    change: 1.01,
    changePercent: 0.31,
    high: 329.59,
    low: 326.37,
    volume: "6.12M",
    open: 326.96,
    prevClose: 326.79,
    marketCap: "558.2B",
    peRatio: "29.4",
    volatility: 0.008
  }
];

/**
 * Generate simulated candlestick data for a given instrument and interval.
 * Returns { candles, volume } in lightweight-charts compatible format.
 */
export function generateCandleData(basePrice, interval = "15m", count = 80) {
  const candles = [];
  const volumeData = [];

  // Interval step in seconds
  const stepSecondsMap = {
    "1m": 60,
    "5m": 300,
    "15m": 900,
    "1h": 3600,
    "1D": 86400
  };

  const stepSeconds = stepSecondsMap[interval] || 900;
  const now = Math.floor(Date.now() / 1000);
  const startTime = now - count * stepSeconds;

  let currentPrice = basePrice * 0.95; // start slightly lower for realistic trajectory

  for (let i = 0; i < count; i++) {
    const candleTime = startTime + i * stepSeconds;
    
    // Pseudo-random walk with mean reversion toward basePrice
    const reversion = (basePrice - currentPrice) * 0.05;
    const randomDelta = (Math.random() - 0.48) * (basePrice * 0.007);
    const priceChange = reversion + randomDelta;

    const open = currentPrice;
    const close = Math.max(1, +(open + priceChange).toFixed(2));
    const highOffset = Math.random() * (basePrice * 0.004);
    const lowOffset = Math.random() * (basePrice * 0.004);
    const high = +(Math.max(open, close) + highOffset).toFixed(2);
    const low = +(Math.min(open, close) - lowOffset).toFixed(2);

    candles.push({
      time: candleTime,
      open,
      high,
      low,
      close
    });

    const isUp = close >= open;
    const volBase = Math.floor(basePrice * 80 + Math.random() * 5000);
    volumeData.push({
      time: candleTime,
      value: volBase,
      color: isUp ? "rgba(16, 185, 129, 0.4)" : "rgba(239, 68, 68, 0.4)"
    });

    currentPrice = close;
  }

  // Ensure last candle close is very close to current basePrice
  const last = candles[candles.length - 1];
  if (last) {
    last.close = basePrice;
    last.high = Math.max(last.high, basePrice);
    last.low = Math.min(last.low, basePrice);
  }

  return { candles, volumeData };
}
