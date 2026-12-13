import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, AudioLines, ChartCandlestick, ChevronDown, CircleHelp, GitBranch, Layers3, LockKeyhole, Radar, Workflow } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { sampleIndices, useLandingMarket } from "../components/landing/landingMarket";
import "./LandingPage.css";

const Globe = lazy(() => import("../components/landing/MarketGlobe"));
const repository = "https://github.com/yashraj23-create/trading-xchange";
const formats = {
  USD: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }),
  INR: new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }),
  count: new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }),
};
const heroQuotes = [
  { symbol: "AAPL", change: 2.43 }, { symbol: "TSLA", change: -1.21 },
  { symbol: "NVDA", change: 3.18 }, { symbol: "NIFTY 50", change: .92 },
];

function rememberIntro() {
  sessionStorage.setItem("apex_intro_completed", "true");
}

function Brand() {
  return <a href="#top" className="ax-brand"><span className="ax-logo" aria-hidden="true">A</span><span>APEX<span className="ax-brand-sub"> EXCHANGE</span></span></a>;
}

function Change({ value }) {
  if (!Number.isFinite(value)) return <span className="ax-muted">—</span>;
  const Icon = value < 0 ? ArrowDownRight : ArrowUpRight;
  return <span className={value === 0 ? "ax-muted" : value < 0 ? "ax-negative" : "ax-positive"}>
    {value !== 0 && <Icon size={13} aria-hidden="true" />}{value > 0 ? "+" : ""}{value.toFixed(2)}%
  </span>;
}

function Price({ row }) {
  return row.price == null || !Number.isFinite(Number(row.price)) ? "—" :
    row.symbol === "NIKKEI 225" ? `¥${row.price.toLocaleString("en-US")}` : formats[row.currency || "USD"].format(row.price);
}

function Ticker({ rows, source }) {
  const [paused, setPaused] = useState(false);
  if (!rows.length) return null;
  const items = Array.from({ length: Math.max(8, rows.length) }, (_, i) => rows[i % rows.length]);
  const label = { sample: "Sample quotes", exchange: "Exchange quotes", cached: "Last retrieved quotes" }[source];
  return <section className="ax-ticker" aria-label={label}>
    <button type="button" onClick={() => setPaused(value => !value)} aria-pressed={paused} className="ax-ticker-label">
      <Activity size={15} /> {label}<span className="ax-ticker-control" aria-hidden="true">{paused ? "▶" : "Ⅱ"}</span>
    </button>
    <div className="ax-ticker-window">
      <div className={`ax-ticker-track${paused ? " is-paused" : ""}`}>
        {[0, 1].map(copy => <div className="ax-ticker-group" key={copy} aria-hidden={copy === 1}>
          {items.map((row, i) => <div className="ax-tick" key={i} aria-hidden={i >= rows.length}>
            <strong>{row.symbol}</strong><span><Price row={row} /></span><Change value={row.change} />
          </div>)}
        </div>)}
      </div>
    </div>
  </section>;
}

function Sparkline({ series, negative }) {
  if (!series || series.length < 2 || series.some(value => !Number.isFinite(value))) return null;
  const min = Math.min(...series), span = Math.max(...series) - min || 1;
  const points = series.map((value, i) => `${i * 68 / (series.length - 1)},${19 - (value - min) * 16 / span}`).join(" ");
  return <svg viewBox="0 0 68 22" className={`ax-spark ${negative ? "ax-negative" : "ax-positive"}`} aria-hidden="true">
    <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.4" />
  </svg>;
}

function MarketPanel({ title, icon: Icon, rows, metric = "change", detail }) {
  return <article className="ax-market-panel">
    <h3><Icon size={16} />{title}</h3>
    {detail && <p className="ax-panel-detail">{detail}</p>}
    {rows.length ? <ul>{rows.slice(0, 3).map(row => <li key={row.symbol}>
      <span><strong>{row.symbol}</strong><small><Price row={row} /></small></span>
      <Sparkline series={row.series} negative={row.change < 0} />
      {metric === "volume" ? <span>{formats.count.format(row.volume)}</span> : <Change value={row.change} />}
    </li>)}</ul> : <p className="ax-empty">No qualifying trades in this window.</p>}
  </article>;
}

function Reveal({ children, className, ...props }) {
  const reduced = useReducedMotion();
  return <motion.section className={className}
    initial={reduced ? false : { opacity: 0, y: 16 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: .12 }}
    transition={{ duration: .55 }} {...props}>{children}</motion.section>;
}

const features = [
  { title: "High-performance matching engine", icon: Workflow, type: "matching", copy: "See how buy and sell orders meet and become executions in the simulator." },
  { title: "Real-time order book", icon: Layers3, type: "depth", copy: "Follow resting bids and offers across price levels and see how available liquidity changes." },
  { title: "Market intelligence", icon: ChartCandlestick, type: "candles", copy: "Read candlesticks and recent executions to understand how prices and trading activity evolve." },
  { title: "Secure trading infrastructure", icon: LockKeyhole, type: "security", copy: "Authentication gates access to the terminal, and the exchange checks orders against available cash and shares." },
];

function FeatureGraphic({ type }) {
  if (type === "matching") return <div aria-hidden="true" className="ax-feature-graphic ax-match"><span>BUY</span><i /><strong>MATCH</strong><i /><span>SELL</span></div>;
  if (type === "depth") return <div aria-hidden="true" className="ax-feature-graphic ax-depth">{[81,63,46,31].map((n, i) => <div key={n}><i style={{ width: `${n}%`, "--i": i }} /><i style={{ width: `${100-n/1.2}%`, "--i": i }} /></div>)}</div>;
  if (type === "candles") return <div aria-hidden="true" className="ax-feature-graphic ax-candles">{[14,23,18,38,45,35,55,67,58,76,82,73].map((n, i, all) => <i key={n} className={n < all[i-1] ? "down" : ""} style={{ "--y": `${n * .72}%`, "--i": i, "--size": `${13 + i * 7 % 16}px` }} />)}</div>;
  return <div aria-hidden="true" className="ax-feature-graphic ax-security"><i /><i /><i /><LockKeyhole size={23} /></div>;
}

export default function LandingPage() {
  const { authToken, isAuthenticated } = useAuth();
  const { rows, source } = useLandingMarket(authToken);
  const gainers = rows.filter(row => row.change > 0).sort((a, b) => b.change - a.change);
  const losers = rows.filter(row => row.change < 0).sort((a, b) => a.change - b.change);
  const active = rows.filter(row => Number.isFinite(row.volume) && row.volume > 0).sort((a, b) => b.volume - a.volume);
  const changes = rows.filter(row => Number.isFinite(row.change));

  return <div className="ax" id="top">
    <a href="#main" className="ax-skip">Skip to content</a>
    <header className="ax-header">
      <div className="ax-wrap ax-nav">
        <Brand />
        <nav aria-label="Main navigation"><a href="#markets">Markets</a><a href="#technology">Technology</a></nav>
        <div className="ax-nav-actions">
          <Link to={isAuthenticated ? "/trading" : "/login"} onClick={rememberIntro}>{isAuthenticated ? "Terminal" : "Log in"}</Link>
          {!isAuthenticated && <Link to="/signup" onClick={rememberIntro} className="ax-nav-cta">Create account <ArrowUpRight size={14} /></Link>}
        </div>
      </div>
    </header>

    <main id="main">
      <section className="ax-hero ax-wrap" aria-labelledby="ax-hero-title">
        <div className="ax-hero-copy">
          <span className="ax-kicker"><i /> GLOBAL MARKETS SIMULATOR</span>
          <h1 id="ax-hero-title">The world<br />never stops<br /><em>trading.</em></h1>
          <p>Experience the next generation of financial markets. Execute trades, explore market movements, and experience a high-performance trading exchange built for precision.</p>
          <div className="ax-actions">
            <a className="ax-btn ax-btn-primary" href="#markets">Explore Markets <ArrowRight size={17} /></a>
            <Link className="ax-btn" to="/trading" onClick={rememberIntro}>Start Trading <ArrowUpRight size={17} /></Link>
          </div>
          <span className="ax-status"><i /> {source === "exchange" ? "EXCHANGE SYSTEM ONLINE" : "EXCHANGE SIMULATOR"} </span>
        </div>
        <div className="ax-hero-visual" role="img" aria-label="Illustration of Earth's financial hubs with sample market movements">
          <div className="ax-orbit ax-orbit-a" /><div className="ax-orbit ax-orbit-b" />
          <div className="ax-globe-fallback" />
          <Suspense fallback={null}><Globe /></Suspense>
          <div className="ax-globe-label"><Radar size={14} /> GLOBAL MARKET NETWORK</div>
          {heroQuotes.map((row, index) => <div key={row.symbol} className={`ax-globe-quote ax-globe-quote-${index}`} style={{ "--i": index }}>
            <strong>{row.symbol}</strong><Change value={row.change} />
          </div>)}
          <span className="ax-globe-caption">ILLUSTRATIVE MARKET MOVES</span>
        </div>
        <a className="ax-hero-scroll" href="#markets" aria-label="Scroll to markets"><ChevronDown size={18} /></a>
      </section>

      <Ticker rows={rows} source={source} />

      <Reveal className="ax-wrap ax-section" id="markets" aria-labelledby="ax-market-title">
        <div className="ax-section-head">
          <div><span className="ax-kicker">MARKET OVERVIEW</span><h2 id="ax-market-title">Markets at a glance.</h2></div>
          <p>{source === "sample" ? "Illustrative quotes and volumes." : source === "cached" ? "Last retrieved exchange data. Activity reflects the preceding 24 hours." : "Simulated exchange quotes. Activity reflects the preceding 24 hours."}</p>
        </div>
        <div className="ax-market-grid">
          <MarketPanel title="Market indices" icon={AudioLines} rows={sampleIndices} detail="Illustrative benchmarks" />
          <MarketPanel title="Top gainers" icon={ArrowUpRight} rows={gainers} />
          <MarketPanel title="Top losers" icon={ArrowDownRight} rows={losers} />
          <MarketPanel title="Most active" icon={Activity} rows={active} metric="volume" />
        </div>
        <div className="ax-breadth">
          <span><Activity size={16} /> Market activity</span>
          {changes.length ? <>
            <div className="ax-breadth-bar" aria-hidden="true"><i style={{ flexGrow: gainers.length }} /><i style={{ flexGrow: changes.length - gainers.length - losers.length }} /><i style={{ flexGrow: losers.length }} /></div>
            <span><b className="ax-positive">{gainers.length} advancing</b><span className="ax-muted">{changes.length - gainers.length - losers.length} flat</span><b className="ax-negative">{losers.length} declining</b></span>
          </> : <span className="ax-muted">No trade history in this window.</span>}
        </div>
      </Reveal>

      <Reveal className="ax-wrap ax-section ax-infra" id="technology" aria-labelledby="ax-tech-title">
        <div className="ax-section-head">
          <div><span className="ax-kicker">EXCHANGE INFRASTRUCTURE</span><h2 id="ax-tech-title">Engineered for the<br />speed of markets.</h2></div>
          <p>Explore the systems that connect orders, executions, and market data.</p>
        </div>
        <div className="ax-feature-grid">{features.map(({ title, icon: Icon, type, copy }) =>
          <article className="ax-feature" key={type}>
            <FeatureGraphic type={type} />
            <h3><Icon size={18} />{title}</h3><p>{copy}</p>
          </article>
        )}</div>
      </Reveal>
    </main>

    <footer className="ax-footer">
      <div className="ax-wrap">
        <div className="ax-footer-main">
          <div><Brand /><p>A simulated exchange for exploring markets, orders, and executions.</p></div>
          <nav aria-label="Footer navigation">
            <a href="#top">Platform</a><a href="#markets">Markets</a><a href="#technology">Technology</a>
            <a href="#documentation" onClick={() => { document.getElementById("documentation").open = true; }}><CircleHelp size={15} /> Documentation</a>
            <a href={repository}><GitBranch size={15} /> GitHub</a>
          </nav>
        </div>
        <details className="ax-docs" id="documentation">
          <summary>Platform documentation</summary>
          <p>Open the trading terminal and select an instrument. Use the order book to see resting bids and asks, and use the chart and recent trades to review executions. The order ticket shows the available order types. Open Orders lists working orders, and Portfolio shows holdings and available cash.</p>
        </details>
        <div className="ax-footer-bottom">© {new Date().getFullYear()} Apex Exchange <span>SIMULATION ENVIRONMENT</span></div>
      </div>
    </footer>
  </div>;
}
