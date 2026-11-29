/**
 * Simulated Order Book data generator for Apex Exchange.
 * 
 * Asks: Sellers (highlighted in red)
 * Bids: Buyers (highlighted in green)
 * 
 * Generates depth percentages for depth visualization bars.
 */

export function generateOrderBook(currentPrice = 182.52, depth = 8) {
  const tickSize = currentPrice > 100 ? 0.05 : 0.01;
  const bestAsk = +(currentPrice + tickSize).toFixed(2);
  const bestBid = +(currentPrice - tickSize).toFixed(2);
  const spread = +(bestAsk - bestBid).toFixed(2);
  const spreadPercent = +((spread / currentPrice) * 100).toFixed(3);

  const asks = [];
  let cumAskQty = 0;
  for (let i = depth - 1; i >= 0; i--) {
    const price = +(bestAsk + i * tickSize * (1 + Math.random() * 0.4)).toFixed(2);
    const quantity = Math.floor(40 + Math.random() * 260);
    cumAskQty += quantity;
    asks.push({ price, quantity, total: quantity * price, cumulative: cumAskQty });
  }

  // Sort asks descending so highest is on top and lowest (best ask) is at bottom near the spread
  asks.sort((a, b) => b.price - a.price);

  const bids = [];
  let cumBidQty = 0;
  for (let i = 0; i < depth; i++) {
    const price = +(bestBid - i * tickSize * (1 + Math.random() * 0.4)).toFixed(2);
    const quantity = Math.floor(40 + Math.random() * 260);
    cumBidQty += quantity;
    bids.push({ price, quantity, total: quantity * price, cumulative: cumBidQty });
  }

  // Calculate maximum cumulative volume for visual depth bars
  const maxAskCumulative = Math.max(...asks.map((a) => a.cumulative), 1);
  const maxBidCumulative = Math.max(...bids.map((b) => b.cumulative), 1);

  const asksWithDepth = asks.map((a) => ({
    ...a,
    depthPercent: Math.min(100, Math.round((a.cumulative / maxAskCumulative) * 100))
  }));

  const bidsWithDepth = bids.map((b) => ({
    ...b,
    depthPercent: Math.min(100, Math.round((b.cumulative / maxBidCumulative) * 100))
  }));

  return {
    bestAsk,
    bestBid,
    spread,
    spreadPercent,
    asks: asksWithDepth,
    bids: bidsWithDepth
  };
}
