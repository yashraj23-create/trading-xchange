# Multi-stock order generator

The generator is a separate Java 21 program. It discovers active stocks through the exchange's existing `GET /api/stocks` endpoint and submits limit orders through `POST /api/bot/orders`. The exchange matches them together with user limit orders.

## Run locally

1. For an existing PostgreSQL schema, apply `upgrade-trades.sql` before enabling the simulator. It allows simulator sides in the existing trade table. Fresh schemas created by Hibernate already allow nullable trade participants.
2. Set `SIMULATOR_ENABLED=true` and a nonempty `SIMULATOR_API_KEY` in the backend environment, then start the backend. Run one matching instance when the simulator is enabled.
3. Set the same `SIMULATOR_API_KEY` in the generator environment. From the repository root, run the following with Java 21 and Maven.

```powershell
mvn -f simulator/pom.xml compile exec:java "-Dexec.mainClass=BotOrderGenerator" "-Dsimulator.enabled=true" "-Dsimulator.url=http://localhost:8080"
```

Press Ctrl+C to stop. The generator stops producing orders and allows up to 15 seconds for in-flight submissions to finish. The backend keeps resting simulator orders and recent retry receipts in memory. They expire on backend restart. Retries reuse the submission key and are deduplicated within the most recent 4,096 accepted submissions per stock. Each stock can hold up to 1,000 resting simulator orders.

## Configuration

Pass settings as Maven or JVM system properties.

| Property | Default | Meaning |
| --- | --- | --- |
| `simulator.enabled` | `false` | Enable the generator process |
| `simulator.url` | `http://localhost:8080` | Exchange base URL |
| `simulator.rate` | `20` | Global target orders per second |
| `simulator.concurrency` | `8` | Maximum concurrent order submissions |
| `simulator.tickMillis` | `50` | Generation interval |
| `simulator.minQuantity` / `simulator.maxQuantity` | `1` / `50` | Inclusive quantity limits |
| `simulator.deviationPercent` | `2` | Maximum price deviation from the reference, before rounding |
| `simulator.buyProbability` | `0.5` | BUY probability, with the remainder used for SELL |
| `simulator.refreshSeconds` | `60` | Stock and price refresh interval |
| `simulator.retries` / `simulator.retryDelayMillis` | `2` / `250` | Retries and delay for transport errors, HTTP 429 and server errors |
| `simulator.maxOrders` | `0` | Submission limit, with zero running continuously |
| `simulator.reference.SYMBOL` | unset | Fallback reference for a missing or invalid LTP |

The generator rotates through all eligible stocks and skips a stock until it has a usable price. The actual rate depends on available workers and exchange response time. It prints generated, accepted, rejected, and failed counts, current generation rate, and per-stock BUY and SELL counts.

## Market data

Authenticated clients can fetch executions from `GET /trade/{stockId}` and OHLCV from `GET /trade/{stockId}/candles?intervalMinutes=1&limit=120`. Candles include only buckets with executions. The exchange updates LTP on execution and identifies simulator participants in the trade feed without storing an account or an order record for those sides.
