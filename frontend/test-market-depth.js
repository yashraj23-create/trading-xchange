import assert from "node:assert/strict";
import { test } from "node:test";
import { marketDepthView } from "./src/services/marketDepth.js";

test("market depth sorts the view and represents one-sided books", () => {
  const depth = marketDepthView({
    stockId: "TCS",
    bids: [{ price: 99, quantity: 2 }],
    asks: [{ price: 100, quantity: 3 }, { price: 101, quantity: 4 }],
    bestBid: 99,
    bestAsk: 100,
    spread: 1,
  }, "TCS");
  assert.deepStrictEqual(depth.asks.map(level => level.price), [101, 100]);
  assert.strictEqual(depth.asks[0].total, 704);
  assert.strictEqual(depth.asks[0].depthPercent, 100);
  assert.strictEqual(depth.bids[0].total, 198);
  assert.strictEqual(depth.spreadPercent, 100 / 99);

  const oneSided = marketDepthView({
    stockId: "TCS", bids: [{ price: 99, quantity: 2 }], asks: [], bestBid: 99, bestAsk: null, spread: null,
  }, "TCS");
  assert.strictEqual(oneSided.spreadPercent, null);
  assert.strictEqual(oneSided.bestAsk, null);
  assert.deepStrictEqual(oneSided.asks, []);
  assert.strictEqual(marketDepthView({ stockId: "OTHER", bids: [], asks: [] }, "TCS"), null);
});
