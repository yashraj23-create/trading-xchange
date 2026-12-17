export function marketDepthView(snapshot, stockId) {
  if (snapshot?.stockId !== stockId || !Array.isArray(snapshot.bids) || !Array.isArray(snapshot.asks)) {
    return null;
  }

  const toLevels = (levels) => {
    let total = 0;
    return levels.map(({ price, quantity }) => {
      const numericPrice = Number(price);
      total += numericPrice * Number(quantity);
      return { price: numericPrice, quantity, total };
    });
  };
  const bids = toLevels(snapshot.bids);
  const asks = toLevels(snapshot.asks);
  const maxTotal = Math.max(1, bids.at(-1)?.total ?? 0, asks.at(-1)?.total ?? 0);
  for (const level of [...bids, ...asks]) {
    level.depthPercent = 100 * level.total / maxTotal;
  }

  const bestBid = snapshot.bestBid == null ? null : Number(snapshot.bestBid);
  const bestAsk = snapshot.bestAsk == null ? null : Number(snapshot.bestAsk);
  const spread = snapshot.spread == null ? null : Number(snapshot.spread);
  return {
    bids,
    asks: asks.reverse(),
    bestBid,
    bestAsk,
    spread,
    spreadPercent: spread != null && bestBid > 0 ? 100 * spread / bestBid : null,
  };
}
