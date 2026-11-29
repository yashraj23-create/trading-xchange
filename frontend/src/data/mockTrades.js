/**
 * Simulated Recent Trades data generator for Apex Exchange.
 * 
 * Shows recent executed market trades with:
 * - price
 * - quantity
 * - time (HH:mm:ss)
 * - side ('buy' | 'sell')
 */

function formatTradeTime(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function generateRecentTrades(currentPrice = 182.52, count = 15) {
  const trades = [];
  const now = Date.now();

  for (let i = 0; i < count; i++) {
    const tradeTime = new Date(now - i * (2000 + Math.random() * 4000));
    const side = Math.random() > 0.48 ? "buy" : "sell";
    const delta = (Math.random() - 0.5) * (currentPrice * 0.002);
    const price = +(currentPrice + delta).toFixed(2);
    const quantity = Math.floor(5 + Math.random() * 150);

    trades.push({
      id: `trd-${now}-${i}-${Math.floor(Math.random() * 1000)}`,
      price,
      quantity,
      time: formatTradeTime(tradeTime),
      side
    });
  }

  return trades;
}

export function generateSingleTrade(currentPrice = 182.52) {
  const side = Math.random() > 0.48 ? "buy" : "sell";
  const delta = (Math.random() - 0.5) * (currentPrice * 0.0015);
  const price = +(currentPrice + delta).toFixed(2);
  const quantity = Math.floor(10 + Math.random() * 120);

  return {
    id: `trd-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    price,
    quantity,
    time: formatTradeTime(new Date()),
    side
  };
}
