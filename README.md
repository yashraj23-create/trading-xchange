# Apex Trading Exchange Simulator

Apex is an educational stock exchange simulator. A trader can fund an INR wallet, submit a bid or offer, and follow the resulting executions through cash, share ownership, order history, and a candlestick chart. Prices come from orders meeting inside the simulator. An optional Java order generator supplies counterparties when few people are trading.

The engineering problem is keeping several accounts of the same trade consistent. If two sellers reach the same bid while its owner is cancelling it, the exchange must determine who received the shares, how much cash changed hands, and which reservation to release. Apex makes that problem observable in a React terminal, a Java matching engine, and a PostgreSQL integration suite. It uses simulated funds and has no connection to a broker, bank, clearing house, or production exchange.

[Architecture](#architecture) · [Matching and settlement](#matching-and-settlement) · [Run locally](#run-locally) · [API reference](#api-reference) · [Database design](#database-design) · [Tests](#tests)

## Architecture

```mermaid
flowchart LR
    UI["React trading terminal"] -->|"HTTP with bearer token"| API["Spring MVC and Spring Security"]
    Orders -->|"Committed depth changes"| Socket["MarketDepthSocket"]
    Socket -->|"WebSocket depth snapshots"| UI
    Bot["Java order generator"] -->|"HTTP with simulator key"| API
    API --> Orders["OrderService"]
    API --> Accounts["UserAuthServices and WalletService"]
    API --> Reads["StockService, TradeService and PortfolioService"]
    Orders --> Book["OrderBook per submission"]
    Book -->|"Proposed fills"| Orders
    Orders <-->|"Resting bot orders and retry receipts"| Memory["Process memory"]
    Orders --> Ledger["PositionLedger via JdbcTemplate"]
    Orders -->|"JPA writes and row locks"| PG[("PostgreSQL")]
    Ledger --> PG
    Accounts --> PG
    Reads -->|"JPA and SQL projections"| PG
```

| Component | Responsibility |
| --- | --- |
| Browser | `src/main.jsx` mounts the React app. `App.jsx` routes to the terminal and portfolio behind `ProtectedRoute`. `AuthContext` holds the session and `services/apiClient.js` sends HTTP requests. Order entry, wallet funding, order history, depth, and charting are separate components. |
| Exchange API | A single Spring Boot process accepts trader and generator traffic. Controllers bind request DTOs, Spring Security establishes identity, and services implement transaction boundaries. Matching and settlement run synchronously during submission. |
| Matching engine | `matching.OrderBook` calculates fills against price levels. `OrderService` constructs the book, maps its order IDs back to participants, checks funds or inventory, and persists the outcome. The matching package has no database dependencies. |
| Storage and reads | PostgreSQL holds user orders, executions, balances, holdings, and share postings. Repository queries build trade and quote views. `PortfolioService` combines balances, open bids, holdings and recent executions in a repeatable-read snapshot. |
| Order generator | A separate Java process discovers active instruments over HTTP and rotates through eligible stocks. A semaphore bounds concurrent requests. Retries of transient failures reuse the order key. Its orders enter the same price queues as user orders. |

**Market updates.** The terminal subscribes to depth for the selected stock over WebSocket. After a committed book change, the backend marks the stock for refresh. A scheduled task coalesces changes and sends a fresh snapshot to its subscribers. While waiting for a live snapshot or reconnecting, the browser falls back to the REST depth endpoint about every 3 seconds. Quotes refresh about every 5 seconds, candles every 10 seconds, and the portfolio every 5 seconds while the page is visible. The per-stock trade feed is available by REST. The terminal’s `RecentTrades` panel currently receives an empty default list, while the portfolio displays the user’s own executions.

## Matching and settlement

### Admission and order lifecycle

`OrderController` derives the trader from the authenticated principal. `OrderService.admit()` handles the primary user route, legacy limit route, and simulator route. It validates the request and acquires the instrument locks before checking for a prior submission. A matching user retry returns the **current** persisted order, including fills or cancellation since the first response. A changed payload under the same key produces a conflict. An accepted replay can succeed after market close.

New orders require an `ACTIVE` stock and an open trading session. The default window is **09:15 inclusive to 15:30 exclusive, Asia/Kolkata**, every calendar day. The quantity must be a positive whole multiple of the instrument’s lot size and within its maximum quantity. The order value (quantity × limit or protection price) must fit the stock’s maximum notional.

| Order type | Price and handling of unfilled shares |
| --- | --- |
| Limit | The client supplies a price of at least ₹0.01, representable to four decimal places and divisible by the instrument’s tick size. A buy crosses an ask at or below its limit. A sell crosses a bid at or above its limit. An eligible remainder rests at the limit. |
| Protected market | The client omits the price. The engine sets a buy ceiling at 105% or a sell floor at 95% of the stock’s positive stored reference price, rounded outward to four decimals. It consumes available liquidity within that bound and cancels any remainder immediately. The order response reports the bound in `price`. Executions have their own prices. |

A user order starts `OPEN`. A fill subtracts from `remainingQty` and sets `PARTIALLY_FILLED` or `FILLED`. An order can finish `CANCELLED` with earlier fills intact. Cancellation keeps the unexecuted quantity on the row, so **executed quantity = quantity − remainingQty**, including for cancelled orders. Open limit orders survive the session close. An administrator changing a stock to `HALTED` or `INACTIVE` explicitly cancels its open orders and releases their remaining reservations.

### How a submission executes

```mermaid
sequenceDiagram
    participant C as Trader
    participant S as OrderService
    participant B as OrderBook
    participant D as PostgreSQL
    C->>S: Submit order with bearer token and request key
    S->>S: Acquire matching lock for stock
    S->>D: Lock stock row and look up request key
    alt Previously accepted identical request
        S-->>C: Return existing order
    else New admissible order
        S->>D: Load active user orders for stock
        S->>B: Insert resting limits then submit incoming order
        B-->>S: Fills at resting prices and any cancelled remainder
        S->>D: Lock affected wallets in UUID order and recheck key
        S->>D: Reserve cash or shares and save user order
        S->>D: Apply fills, positions, trades and refunds in one transaction
        D-->>S: Commit
        S->>S: Publish updated bot state if applicable
        S-->>C: Return order with status and remaining quantity
    end
```

1. **Reconstruct the book.** Under the stock lock, `matchOrder()` loads this stock’s `OPEN` and `PARTIALLY_FILLED` user orders, ordered by creation time and ID. It inserts remaining limit quantities into a fresh book. If bot orders are resting, it merges them by timestamp with an order-ID tie breaker. The incoming timestamp has microsecond precision and is advanced past the latest resting timestamp when necessary. Reconstruction can also match crossing legacy resting limits. Historical trades are never inputs to the book.
2. **Select price, then arrival order.** Bids use a descending `TreeMap` and asks an ascending one. Each price maps to a FIFO `LinkedList`. `OrderBook.submit()` repeatedly selects the best opposite price and the first order at that level. The execution price is the **resting order’s price**, and the fill size is the smaller remaining quantity. A partially filled resting order stays at the head of its queue. A fully filled order leaves the queue, and an empty price level is removed.
3. **Handle a self-cross.** When the next eligible resting order belongs to the same user, the engine cancels the incoming remainder. Earlier fills stand and the resting order keeps its place. Anonymous simulator orders have no user ID.
4. **Reserve before applying the fills.** For a user buy, the service debits available cash by the full quantity times the order’s price bound. Reserved cash is derived from active buy remainders. For a user sell, it checks available shares (`owned − reserved`) and appends a `SELL_RESERVED` posting. Ownership stays with the seller until execution.
5. **Settle each fill immediately.** `settle()` credits the seller with execution price × fill quantity and refunds the buyer any difference from the reserved price on those shares. It increases the buyer’s holding and recalculates weighted-average acquisition price, reduces the seller’s holding, updates both remainders and the stock’s current price, inserts a trade, and appends share postings. A simulator side has no wallet, holding, or persisted order. The trade still records its price and quantity.
6. **Commit or roll back.** User order changes, wallet balances, holdings, executions and ledger entries share the submission transaction. `PositionLedger` requires an existing transaction for posting. A failure rolls back those writes. The service replaces its in-memory bot snapshot only in an `afterCommit` callback.

**Worked example.** A seller is already offering two shares at ₹98. A buyer with ₹1,000 bids for five at ₹100. Two shares execute at ₹98, then the buyer cancels the remaining three.

| Buyer’s position | Available cash | Reserved cash | Shares acquired |
| --- | ---: | ---: | ---: |
| Before submission | ₹1,000 | ₹0 | 0 |
| Full bid reserved inside the transaction | ₹500 | ₹500 | 0 |
| After the transaction commits | ₹504 | ₹300 | 2 |
| After cancellation | ₹804 | ₹0 | 2 |

The seller receives ₹196. The buyer receives ₹4 of price improvement at settlement and recovers ₹300 on cancellation. The chart records a two-share execution at ₹98. The unfilled bid contributes to market depth until cancelled.

### Concurrency and cancellation

| Contention point | Mechanism and consequence |
| --- | --- |
| Two submissions for the same stock | The service hashes stock IDs onto 256 JVM `ReentrantLock` instances and holds the selected lock through transaction completion. It also takes a PostgreSQL pessimistic write lock on the stock row before loading the book. Unrelated stocks can occasionally share a JVM lock. The synchronized methods on a temporary `OrderBook` alone could not coordinate independent HTTP requests. |
| One wallet used across stocks | Settlement collects affected user IDs in a sorted set and locks their wallet rows in that order. Deposits and withdrawals use the same wallet row lock. This serializes balance changes and gives competing settlements a consistent wallet lock order. |
| Competing sells | Admission checks the share ledger while holding the instrument lock. A database trigger also locks the stock row and rejects any posting that would violate `0 ≤ reserved ≤ owned`. An open sell consumes availability immediately. |
| Cancel racing a fill | `cancelOrder()` looks up the stock through an order owned by the caller, locks the stock row, then reads the order again. If a fill committed first, cancellation sees its remainder or rejects a fully filled order. If cancellation committed first, the next submission excludes the cancelled order when rebuilding. |
| Reading depth | `marketDepth()` takes both the matching and stock locks to combine user and bot quantities by price. A depth read can therefore contend with matching on a busy instrument. |

```mermaid
sequenceDiagram
    participant C as Trader
    participant S as OrderService
    participant D as PostgreSQL
    C->>S: DELETE owned order
    S->>D: Resolve owned stock, lock stock row, reload order
    alt Already cancelled
        S-->>C: 200 with unchanged order
    else Already filled
        S-->>C: 409 conflict
    else Open remainder
        S->>D: Refund remaining bid cash or append SELL_RELEASED
        S->>D: Mark CANCELLED and commit
        S-->>C: 200 with cancelled order
    end
```

### Wallet funding and portfolio reads

Signup creates a user and a zero-balance wallet in one transaction. A deposit accepts a positive INR amount with at most two decimal places. The defaults permit ₹0.01 to ₹100,000 per deposit. A deposit cannot take **available cash + reserved bid cash** above ₹1,000,000. This cap applies to funding requests.

```mermaid
sequenceDiagram
    participant C as Trader
    participant W as WalletService
    participant D as PostgreSQL
    C->>W: Deposit amount with UUID key
    W->>D: Lock wallet row and look up receipt
    alt Same key and amount
        W-->>C: Original balanceAfter
    else Same key with different amount
        W-->>C: 409 conflict
    else New deposit within limits
        W->>D: Credit available balance and insert deposit receipt
        D-->>W: Commit both changes
        W-->>C: New available balance
    end
```

Withdrawals lock the wallet, require a positive amount and sufficient available cash, and return the new balance. The withdrawal path has no retry key. Only deposits write funding receipts. Withdrawals, order reservations, releases and settlement change the wallet balance without a corresponding cash journal entry.

The portfolio values positive holdings at the stock’s stored current price. **Portfolio value = available cash + reserved cash + holdings value.** Unrealized P&L uses weighted-average acquisition cost. Day P&L uses the stored previous close where available. Missing valuation inputs propagate as `null` in the affected metrics. The positions reconciliation endpoint independently compares ledger ownership with portfolio quantity, and ledger reservations with open sell remainders.

## Run locally

The GitHub repository contains sibling `frontend` and `trading exchange backend` directories. The examples use PowerShell, Git, **JDK 21** with `JAVA_HOME` set, **Node.js 22.12+** with npm, and a running **PostgreSQL 14+** server with `createdb` and `psql` on PATH. The candle query uses PostgreSQL’s `date_bin`. The backend includes the Maven wrapper.

### 1. Clone and configure the backend

```powershell
git clone https://github.com/yashraj23-create/trading-xchange.git
Set-Location 'trading-xchange/trading exchange backend'
```

If you already have the project, start in the directory containing `mvnw.cmd`. Create a fresh database once using a local role with database creation privileges. Enter that role’s password when prompted.

```powershell
$env:SPRING_DATASOURCE_USERNAME = Read-Host 'Local PostgreSQL role'
createdb -h localhost -p 5432 -U $env:SPRING_DATASOURCE_USERNAME -W apex_demo
$env:SPRING_DATASOURCE_URL = 'jdbc:postgresql://localhost:5432/apex_demo'
$env:SPRING_DATASOURCE_PASSWORD = (Get-Credential -UserName $env:SPRING_DATASOURCE_USERNAME -Message 'Local PostgreSQL password').GetNetworkCredential().Password
```

Supply a private signing key to the backend. This block generates one for the current shell if none is set. Reuse the same private value on later launches to keep existing tokens valid.

```powershell
if (-not $env:EXCHANGE_JWT_SIGNING_KEY) {
    $bytes = New-Object byte[] 32
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
    $env:EXCHANGE_JWT_SIGNING_KEY = [Convert]::ToBase64String($bytes)
}
.\mvnw.cmd spring-boot:run
```

The API listens at `http://localhost:8080`. On an empty database, Flyway runs the migrations and Hibernate creates the mapped trading tables using `ddl-auto=update`. The database role needs schema and table creation privileges. On an existing pre-Flyway schema, migration starts from baseline version 0. Older trade tables with mandatory buyer/seller columns require the [simulator schema upgrade](trading%20exchange%20backend/simulator/upgrade-trades.sql) before accepting simulator fills.

### 2. Add a demo instrument

The backend has stock listing and status endpoints. A fresh database needs a stock row before a user can place an order. After the first startup, connect in a second terminal with `psql -h localhost -U <your_role> -d apex_demo` and run this once.

```sql
INSERT INTO stocks (id, symbol, company_name, total_shares, status, current_price)
VALUES (gen_random_uuid(), 'DEMO', 'Demo Industries', 100000, 'ACTIVE', 100.00)
ON CONFLICT (symbol) DO NOTHING;
```

The ₹100 reference allows protected market orders and generator pricing. The **last traded price** in the quote feed stays null until the first execution. Listing the stock also leaves user inventories empty. The generator can supply sell liquidity so a funded user can acquire the first shares.

### 3. Start the frontend

In a second PowerShell window, start from the backend directory.

```powershell
Set-Location ../frontend
npm ci
$env:VITE_API_BASE_URL = 'http://localhost:8080'
$env:VITE_USE_MOCK = 'false'
npm run dev
```

Open the URL printed by Vite, usually `http://localhost:5173`. Use the backend **origin** as the base URL because routes include both `/user/login` and `/api/orders`. Sign up, open the wallet, and deposit demo funds. During the trading session, submit a limit buy on an empty book, inspect the reservation under Portfolio, then cancel it in Orders. With opposing liquidity available, the same workflow shows fills and updated holdings.

### 4. Optional order generator

Set `SIMULATOR_ENABLED=true` and a private `SIMULATOR_API_KEY` **before starting the backend**. In the generator shell, supply the same simulator key and run this from the backend directory. Use a separate key from the JWT signing key.

```powershell
.\mvnw.cmd -f simulator/pom.xml compile exec:java '-Dexec.mainClass=BotOrderGenerator' '-Dsimulator.enabled=true' '-Dsimulator.url=http://localhost:8080'
```

The generator discovers active stocks with a usable reference, then sends limit orders through the simulator API. Run one matching backend when using it. The [generator guide](trading%20exchange%20backend/simulator/README.md) documents rate, concurrency, reference overrides, retry policy, and shutdown.

| Configuration | Purpose |
| --- | --- |
| `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` | Override the JDBC connection and local database login. |
| `EXCHANGE_JWT_SIGNING_KEY` | Use a stable private key across restarts. Without configuration the backend generates an ephemeral key and disables admin access. Keep the key outside the repository and frontend environment. |
| `exchange.trading.opens-at`, `exchange.trading.closes-at` | Spring properties for the daily opening and closing times in Asia/Kolkata. |
| `exchange.wallet.funding.minimum`, `exchange.wallet.funding.maximum`, `exchange.wallet.funding.balance-cap` | Spring properties controlling deposit size and the funding cap. |
| `SIMULATOR_ENABLED`, `SIMULATOR_API_KEY` | Enable and authenticate optional generator traffic. The backend’s code default is disabled. |
| `VITE_API_BASE_URL`, `VITE_USE_MOCK` | Browser build/dev settings. Use the API origin and `false` for the local backend setup. |

## API reference

Paths are relative to the backend origin. Send JSON bodies with `Content-Type: application/json`. **Trader** means `Authorization: Bearer <token>`, **Admin** requires a bearer token for a user with `ROLE_ADMIN`, and **Simulator** means `X-Simulator-Key` with the backend simulator enabled. A **request key** is a UUID in the `Idempotency-Key` header. Reuse it when retrying the same operation. IDs below are UUIDs.

### Authentication and account creation

| Method and endpoint | Access | Request body | Success response |
| --- | --- | --- | --- |
| `POST /user/signup` | Public | `{username, email, password}` | `201 {"token":"…"}`. Creates the account and wallet. |
| `POST /user/login` | Public | `{email, password}` | `200` with the JWT as a raw string. |

Registration requires a unique username (3–30 characters), a unique valid email, and a password of at least 8 characters and at most 72 UTF-8 bytes. Passwords are stored as BCrypt hashes. Tokens have a three-day lifetime. There is no separate profile or password-reset API. The frontend’s reset screen simulates the interaction locally.

### Stocks and administration

| Method and endpoint | Access | Request body | Success response |
| --- | --- | --- | --- |
| `GET /api/stocks` | Trader or Simulator | None | Active stocks by symbol. Each item has `id, symbol, companyName, currentPrice, totalShares, status`. Price is the stored stock price. |
| `GET /stocks/getStocks` | Trader | None | All stocks by symbol. Each item also includes `exchange, sector, previousClose, marketCap, dayHigh, dayLow`. Metadata can be null. |
| `PATCH /api/admin/stocks/{stockId}/status` | Admin | `{"status":"HALTED"}`. Accepts `ACTIVE`, `HALTED`, `INACTIVE`. | `{stockId, status, cancelledOrders, cancelledBotOrders}`. Counts distinguish user and bot orders. |

### Orders

| Method and endpoint | Access | Request body and headers | Success response |
| --- | --- | --- | --- |
| `POST /api/orders` | Trader | Order input below. Request key required. | `201` with the order on acceptance, including immediate fills or cancellation. `200` with the order on an identical replay. |
| `POST /order` | Trader | Same fields, limit only. Request key optional. | Same order and status codes. Without a client key, each call gets a fresh key and a retry can place a second order. |
| `GET /api/orders` | Trader | No body. Query defaults to `openOnly=false&page=0&size=25`, size 1–100. | `{orders: [Order], hasNext}` for the caller, newest first. Open-only includes active partial fills. |
| `DELETE /order/{orderId}` | Trader | None | `200` with the updated or already-cancelled order. Filled returns `409`. Missing or another trader’s order returns `404`. |
| `POST /api/bot/orders` | Simulator | Limit order input and required request key. | `200 {requestId, remainingQuantity, status}`. The ID is the submitted key. A recent retry returns the cached receipt. |

Example limit order body (replace the illustrative UUID with one from the stock listing):

```json
{
  "stockId": "d95fbdf1-0119-4bbb-b1f0-db36c5bb4317",
  "side": "BUY",
  "orderType": "LIMIT",
  "quantity": 5,
  "price": 100.00
}
```

`side` is `BUY` or `SELL`. For a protected market order, set `orderType` to `MARKET` and omit `price`. A user order response contains `id, userId, stockId, symbol, side, orderType, price, quantity, remainingQty, status, createdAt`.

### Wallet and portfolio

| Method and endpoint | Access | Request body and headers | Success response |
| --- | --- | --- | --- |
| `GET /wallet/balance` | Trader | None | JSON number representing available cash. |
| `POST /wallet/deposit` | Trader | `{"amount":1000.00}` and required request key. Extra body fields are rejected. | JSON number representing available cash immediately after this deposit. Identical retries return the stored number even if the wallet has since changed. |
| `POST /wallet/withdraw` | Trader | `{"withdraw":100.00}`. Accepts `amount` as an alias. | JSON number representing available cash after withdrawal. |
| `GET /portfolio` | Trader | None | Dashboard object with totals, holdings, and up to 20 personal executions, newest first. |
| `GET /portfolio/positions/reconciliation` | Trader | None | Array of `{stockId, symbol, ledgerOwned, ledgerReserved, ledgerAvailable, portfolioOwned, orderReserved, consistent}` for this user. |

The dashboard returns `availableBalance, reservedCash, portfolioValue, investedAmount, holdingsValue, totalPnl, totalPnlPercent, todaysPnl, holdings, recentTrades`. Each holding has `symbol, company, quantity, avgBuyPrice, ltp, investedValue, currentValue, pnl, pnlPercent, todayPnl`. Each personal execution has `id, side, symbol, quantity, price, total, time`.

### Market data

| Method and endpoint | Access | Request (all have no body) | Success response |
| --- | --- | --- | --- |
| `GET /api/stocks/quotes` | Trader | No parameters | Active stock listing fields. Here `currentPrice` is the latest **executed** price from `trades`, or null before the first trade. |
| `GET /api/stocks/{stockId}/order-book` | Trader | `depth` defaults to 20, range 1–100 levels per side. | `{stockId, bids, asks, bestBid, bestAsk, spread}`. Each level is `{price, quantity}` with summed remaining quantity. An empty side has a null best price. Spread is null unless both sides exist. |
| `GET /trade/{stockId}` | Trader | No query parameters | Up to 100 newest executions, each `{id, price, quantity, time, buyOrigin, sellOrigin}`. Origin is `USER` or `SIMULATOR`. |
| `GET /api/stocks/{stockId}/candles` | Trader | Required `interval` (`1m`, `5m`, `15m`, `1h`, `1d`) and ISO-8601 instants `from`, `to`. Positive range, at most 1,000 interval lengths. | Ascending array of `{timestamp, open, high, low, close, volume}`. Includes `from` and excludes `to`. |
| `GET /trade/{stockId}/candles` | Trader | `intervalMinutes` defaults to 1 (1–1,440), `limit` to 120 (1–500). Looks back from the current bucket. | Ascending array of `{start, open, high, low, close, volume}`. |

SQL groups executions into UTC-aligned buckets, orders them by trade time and ID to determine open and close, takes the high and low prices, and sums executed shares for volume. Empty buckets are omitted. A resting bid can change displayed depth without changing the chart.

**WebSocket depth feed.** Connect to `/api/market-depth?stockId=<uuid>` using `ws` or `wss`. The browser offers the `apex.depth.v1` subprotocol and supplies its JWT as a second `bearer.<token>` protocol value. Each JSON message uses the REST order-book response shape with up to 20 levels per side. A new subscription receives a full snapshot, then snapshots for committed changes to its instrument.

**Diagnostic.** `GET /check` requires Trader access, takes no body, and returns the text `hey its all right`.

**Errors.** Controller validation and explicit service rejections generally return `{"errorMessage":"…"}`. Common outcomes include `400` for invalid input, `404` for missing resources, and `409` for insufficient order resources, a closed market, or conflicting request keys. A full simulator resting book can return `429`. Missing candle query parameters return plain text. Security filter responses can have an empty body. Unauthenticated primary order submission uses `401`, while most other protected routes use `403`. The withdrawal path maps insufficient funds to `406` via the general exception handler.

## Database design

The tables below use `id` as their primary key. IDs are UUIDs except for the numeric `role.id`. The diagram shows account and instrument relationships. Ledger account and stock references are checked by a trigger at insertion time. Its polymorphic `reference_id` can identify a holding, order, trade, or prior posting and has no conventional foreign key.

```mermaid
erDiagram
    role |o--o{ users : assigned
    users ||--o| wallets : owns
    wallets ||--o{ wallet_transactions : receives
    users ||--o{ orders : submits
    stocks ||--o{ orders : lists
    stocks ||--o{ trades : prices
    orders |o--o{ trades : buy_order
    orders |o--o{ trades : sell_order
    users |o--o{ trades : buyer
    users |o--o{ trades : seller
    users ||--o{ portfolios : holds
    stocks ||--o{ portfolios : identifies
    users ||--o{ position_ledger : account
    stocks ||--o{ position_ledger : instrument
```

| Table | References and important constraints |
| --- | --- |
| `role`, `users` | `users.role_id → role.id` is optional. Email and username are separately unique. Accounts receive standard user authority even on a fresh database without seeded roles. |
| `stocks` | Unique symbol. Constraints enforce status, positive tick and lot sizes, maximum quantity ≥ lot size, and positive maximum notional. Defaults include a 0.0001 tick, lot size 1, maximum quantity 1,000,000 and `INACTIVE` status. |
| `orders` | Required `user_id → users.id` and `stock_id → stocks.id`. Stores side, type, price bound, original and remaining quantity, status, creation time and request key. Unique `(user_id, idempotency_key)` protects keyed submissions. |
| `trades` | Required `stock_id → stocks.id`. `buy_order_id` and `sell_order_id` reference orders, `buyer_id` and `seller_id` reference users. Fields for a simulator side are null. Index on `(stock_id, trade_time, id)` supports market-data reads. |
| `wallets` | Unique required `user_id → users.id`. `balance` stores spendable cash as `numeric(19,4)`. Reserved bid cash is the sum of `price × remaining_qty` on active buys. |
| `wallet_transactions` | Required `wallet_id → wallets.id`. Unique `(wallet_id, idempotency_key)`. A keyed receipt must be a positive deposit with at most two fractional digits and a nonnegative `balance_after`. |
| `portfolios` | Required `user_id` and `stock_id` reference users and stocks. Unique `(user_id, stock_id)` gives one holding per owner and instrument. Settlement maintains quantity and average buy price. |
| `position_ledger` | Append-only share deltas indexed by `(user_id, stock_id)`. Unique `(entry_type, reference_id)` prevents duplicate postings of the same kind for one source. Triggers reject updates, deletes and truncation. A correction must reverse an existing posting on the same account and stock and include a reason. |

**Schema ownership.** Hibernate maintains the JPA mappings. Flyway V1 creates the ledger and its triggers and, on upgrade, seeds opening quantities from existing holdings and reservations from active sell remainders. V2 upgrades instrument admission rules. V3 adds deposit receipt fields and constraints to existing wallet transaction tables. Fresh installations get the V2/V3 table definitions from Hibernate mappings.

**Recovery boundary.** After a restart, committed user remainders can reconstruct the user book, and trades still supply market history. The backend retains at most 1,000 resting bot orders and 4,096 recent bot receipts **per stock** in process memory. A restart drops both. Multiple matching instances would see different bot liquidity even though they share PostgreSQL.

## Technology stack

| Technology | Role in this project |
| --- | --- |
| Java 21, Spring Boot 4.1, Spring MVC, Jakarta Validation | Serve the synchronous REST API and validate typed input. Java `BigDecimal` represents prices and cash. |
| Spring Security, BCrypt, JJWT | Authenticate email/password logins, sign and verify JWTs, and enforce trader, administrator and simulator access rules. |
| Spring Data JPA, Hibernate, Spring JDBC, Flyway, PostgreSQL | Map entities, lock stock and wallet rows, post ledger deltas, migrate schemas, and aggregate trade history in SQL. |
| MapStruct and Lombok | Generate DTO mapping code and entity builders/accessors at compile time. |
| React 19, React Router, Vite, npm | Compose the browser terminal and protected routes, run the development server, and build frontend assets. |
| Tailwind CSS, Lucide React, Lightweight Charts | Style terminal panels, render controls, and display candlesticks and volume. |
| Java HTTP Client and Jackson | Discover instruments and submit JSON orders from the independent simulator. |
| Maven wrapper, JUnit Jupiter, Mockito, Spring Boot Test | Build the Java modules, test matching in isolation, and exercise HTTP transactions against PostgreSQL. |

## Tests

Use a **disposable database** for integration tests. The suite starts a server on a random port, creates accounts and orders, exercises real constraint and lock behavior, and overrides the trading clock. In the backend shell, retain the database credentials and JWT key from setup, then select a test database.

```powershell
createdb -h localhost -p 5432 -U $env:SPRING_DATASOURCE_USERNAME -W apex_test
$env:SPRING_DATASOURCE_URL = 'jdbc:postgresql://localhost:5432/apex_test'
$env:RUN_ORDER_POSTGRES_TEST = 'true'
.\mvnw.cmd test
.\mvnw.cmd -f simulator/pom.xml test
```

| Test source | What to look for |
| --- | --- |
| `OrderBookTest` | FIFO at equal prices, better price first, partial fills retaining queue position, market remainders, cancellation, and concurrent calls against one book. |
| `OrderServiceTest`, `OrderSubmissionTest`, `BotOrderServiceTest` | Insufficient resources, protected execution prices, refunds, and the visibility of bot liquidity when settlement fails. These isolate service behavior. |
| `OrderSubmissionPostgresTest` | HTTP admission, wallet retries, concurrent sell reservations, rollback, ledger reconciliation, stock halts and session boundaries. The WebSocket integration test checks committed depth updates and isolation between instruments. |
| `BotOrderGeneratorTest` | Stock discovery, reuse of the same key on retry, and generated prices and sides. |

To follow signup, login, funding, partial execution and cancellation in one test, run this with the environment above.

```powershell
.\mvnw.cmd '-Dtest=OrderSubmissionPostgresTest#registeredTraderCanSignInListAndCancelPartialLimitWithoutLosingEquity' test
```

Restore the demo datasource URL before restarting the application.

## Project structure

```text
trading-xchange/
├── README.md
├── frontend/
│   ├── package.json, package-lock.json, vite.config.js
│   └── src/
│       ├── main.jsx, App.jsx           Browser entry and active route definitions
│       ├── pages/, components/         Terminal, portfolio, orders, wallet, charts
│       ├── context/, hooks/            Authentication and portfolio refresh
│       └── services/apiClient.js       Shared HTTP transport
└── trading exchange backend/
    ├── pom.xml, mvnw, mvnw.cmd
    ├── src/main/java/com/example/demo/
    │   ├── DemoApplication.java       Spring Boot entry point
    │   ├── controller/, dto/, Mapper/ HTTP routes, wire types and mappers
    │   ├── marketdata/                WebSocket depth subscriptions and snapshots
    │   ├── matching/                  In-memory Order, OrderBook and Trade
    │   ├── service/                   Admission, settlement, wallets and reads
    │   ├── entity/, Repository/       Persistent models, queries and row locks
    │   └── security/, GlobalExeption/ Authentication, access rules and HTTP errors
    ├── src/main/resources/
    │   ├── application.properties     Backend configuration
    │   └── db/migration/              Flyway V1–V3
    ├── src/test/java/com/example/demo/
    └── simulator/                     Independent Java module, tests and upgrade SQL
```

For a source walkthrough, start with the [order orchestrator](trading%20exchange%20backend/src/main/java/com/example/demo/service/OrderService.java), [matching loop](trading%20exchange%20backend/src/main/java/com/example/demo/matching/OrderBook.java), [position postings](trading%20exchange%20backend/src/main/java/com/example/demo/service/PositionLedger.java), and [PostgreSQL integration tests](trading%20exchange%20backend/src/test/java/com/example/demo/OrderSubmissionPostgresTest.java).

## Screenshots

| View | Screenshot placeholder |
| --- | --- |
| Trading terminal | **Pending screenshot** — selected instrument, bid/ask quantities, and a candlestick with executed volume. |
| Order history | **Pending screenshot** — a partially filled limit order showing original and remaining shares, then the cancelled remainder. |
| Portfolio and wallet | **Pending screenshot** — available cash, reserved cash, holdings and recent executions for the same trader. |

## Engineering limits and future improvements

| Current boundary | Possible next step |
| --- | --- |
| Rebuilding the book loads every active user order for the instrument on submission. Depth snapshots also take the stock lock. | Measure concurrent and fill-heavy workloads, lock wait times, and hot-stock skew. Use those results to evaluate a persistent per-stock book with a defined rollback and reconstruction strategy. |
| Depth streams over WebSocket. Quotes and candles are polled, and the terminal tape has no trade data source. | Connect the existing trade feed to the tape, then evaluate streaming executions and incremental candle updates. |
| Bot state and replay receipts belong to one JVM. | Define durable sequencing and ownership per instrument before distributing matching. If external consumers need durable events, consider a transactional outbox and idempotent consumers. |
| Deposit receipts and share postings cover different parts of settlement. Cash history cannot reconstruct every wallet mutation, and a withdrawal retry can debit twice. | Add withdrawal idempotency and auditable cash postings, then reconcile them against balances and active bid reservations. |
| The session checks time of day only. Open limits persist across sessions, and simulator participants have no inventory constraint. | Introduce an explicit time-in-force policy and trading calendar. Model generator inventory if the simulation needs to conserve issued shares. |
| The repository has no exchange-specific performance dashboard or versioned latency benchmark. | Record a baseline for resting and crossing orders at several book depths. Track lock waits, settlement failures and reconciliation mismatches alongside latency. |
