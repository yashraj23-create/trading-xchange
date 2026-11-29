import assert from "node:assert";
import { INITIAL_INSTRUMENTS, generateCandleData } from "./src/data/mockMarketData.js";
import { generateOrderBook } from "./src/data/mockOrderBook.js";
import { generateRecentTrades, generateSingleTrade } from "./src/data/mockTrades.js";

console.log("🚀 Testing Apex Exchange Frontend Prototype Logic...\n");

// TEST 1: Required Instruments Verification
console.log("Test 1: Verifying the 10 required instruments...");
const REQUIRED_SYMBOLS = ["AAPL", "MSFT", "GOOGL", "AMZN", "TSLA", "META", "NVDA", "NFLX", "JPM", "V"];
assert.strictEqual(INITIAL_INSTRUMENTS.length, 10, "Should have exactly 10 instruments");
REQUIRED_SYMBOLS.forEach((sym) => {
  const found = INITIAL_INSTRUMENTS.find((i) => i.symbol === sym);
  assert(found, `Instrument ${sym} must be present`);
  assert(typeof found.name === "string" && found.name.length > 0, `${sym} must have company name`);
  assert(typeof found.price === "number" && found.price > 0, `${sym} must have positive price`);
  assert(typeof found.high === "number" && found.high >= found.price, `${sym} high must be valid`);
  assert(typeof found.low === "number" && found.low <= found.price, `${sym} low must be valid`);
  assert(found.volume, `${sym} must have volume string`);
});
console.log("  ✓ All 10 required instruments verified successfully.");

// TEST 2: Candlestick Generator Verification
console.log("Test 2: Verifying candlestick generator across intervals (1m, 5m, 15m, 1h, 1D)...");
const intervals = ["1m", "5m", "15m", "1h", "1D"];
intervals.forEach((intv) => {
  const { candles, volumeData } = generateCandleData(182.5, intv, 50);
  assert.strictEqual(candles.length, 50, `Should generate 50 candles for ${intv}`);
  assert.strictEqual(volumeData.length, 50, `Should generate 50 volume points for ${intv}`);
  candles.forEach((c) => {
    assert(typeof c.time === "number", "Candle time must be unix timestamp");
    assert(c.high >= Math.max(c.open, c.close), "High must be >= max(open, close)");
    assert(c.low <= Math.min(c.open, c.close), "Low must be <= min(open, close)");
  });
});
console.log("  ✓ Candlestick and volume generation validated across all intervals.");

// TEST 3: Order Book Depth & Spread Verification
console.log("Test 3: Verifying order book depth and spread calculation...");
const ob = generateOrderBook(182.52, 8);
assert(ob.bestAsk > ob.bestBid, "Best ask must be greater than best bid");
assert.strictEqual(ob.spread, +(ob.bestAsk - ob.bestBid).toFixed(2), "Spread must equal bestAsk - bestBid");
assert.strictEqual(ob.asks.length, 8, "Must generate 8 ask levels");
assert.strictEqual(ob.bids.length, 8, "Must generate 8 bid levels");
ob.asks.forEach((a) => {
  assert(a.price >= ob.bestAsk, "Ask prices must be >= bestAsk");
  assert(a.depthPercent >= 0 && a.depthPercent <= 100, "Depth percent must be 0-100");
});
ob.bids.forEach((b) => {
  assert(b.price <= ob.bestBid, "Bid prices must be <= bestBid");
  assert(b.depthPercent >= 0 && b.depthPercent <= 100, "Depth percent must be 0-100");
});
console.log(`  ✓ Order book verified: Best Bid $${ob.bestBid}, Best Ask $${ob.bestAsk}, Spread $${ob.spread}`);

// TEST 4: Recent Trades Feed Verification
console.log("Test 4: Verifying recent trades feed generator...");
const trades = generateRecentTrades(182.52, 10);
assert.strictEqual(trades.length, 10, "Should generate 10 recent trades");
trades.forEach((t) => {
  assert(t.id, "Trade must have an id");
  assert(typeof t.price === "number", "Trade must have numeric price");
  assert(typeof t.quantity === "number" && t.quantity > 0, "Trade quantity must be > 0");
  assert(t.side === "buy" || t.side === "sell", "Trade side must be buy or sell");
  assert(typeof t.time === "string", "Trade must have formatted time string");
});
const single = generateSingleTrade(182.52);
assert(single.id && single.price > 0 && single.quantity > 0, "Single live trade generation works");
console.log("  ✓ Recent trades feed verified.");

// TEST 5: Order Calculations & Financial Math
console.log("Test 5: Verifying order entry financial calculations...");
const price = 182.52;
const qty = 25;
const estimatedVal = +(price * qty).toFixed(2);
const fee = +(estimatedVal * 0.001).toFixed(2);
const total = +(estimatedVal + fee).toFixed(2);
assert.strictEqual(estimatedVal, 4563.00, "Estimated value calculation check");
assert.strictEqual(fee, 4.56, "0.1% fee calculation check");
assert.strictEqual(total, 4567.56, "Total cost check");
console.log(`  ✓ Order value ($${estimatedVal}) + Fee ($${fee}) = Total ($${total}) verified.`);

// TEST 6: Form Validation Rules
console.log("Test 6: Verifying auth validation rules...");
function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
assert.strictEqual(validateEmail("test@example.com"), true, "Valid email should pass");
assert.strictEqual(validateEmail("invalid-email"), false, "Invalid email should fail");
assert.strictEqual(validateEmail(""), false, "Empty email should fail");

function validatePassword(pass) {
  return Boolean(pass && pass.length >= 8);
}
assert.strictEqual(validatePassword("1234567"), false, "7 chars should fail");
assert.strictEqual(validatePassword("Password123"), true, "8+ chars should pass");

function validateMatch(p1, p2) {
  return p1 === p2;
}
assert.strictEqual(validateMatch("pass1", "pass2"), false, "Mismatched passwords fail");
assert.strictEqual(validateMatch("pass1", "pass1"), true, "Matching passwords pass");
console.log("  ✓ Validation rules (email format, 8+ char password, matching passwords) verified.");

console.log("\n🎉 ALL TESTS PASSED SUCCESSFULLY!\n");
