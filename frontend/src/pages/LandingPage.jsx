
import React, { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Stars, Sparkles } from "@react-three/drei";
import { motion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
    ArrowUpRight,
    ArrowRight,
    Activity,
    Zap,
    ShieldCheck,
    TrendingUp,
    Cpu,
    Layers3,
    ChevronUp,
    CircleDot,
    Radio,
    Crosshair
} from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

// ==========================================
// 3D HERO OBJECT
// ==========================================

function Reactor() {
    const core = useRef();
    const rings = useRef();
    const outer = useRef();

    useFrame((state, delta) => {
        if (core.current) {
            core.current.rotation.y += delta * 0.22;
            core.current.rotation.x += delta * 0.12;
        }

        if (rings.current) {
            rings.current.rotation.x += delta * 0.12;
            rings.current.rotation.z += delta * 0.2;
        }

        if (outer.current) {
            outer.current.rotation.y -= delta * 0.08;
        }
    });

    return (
        <group>
            <Float speed={1.4} rotationIntensity={0.25} floatIntensity={0.5}>

                {/* Central metallic object */}
                <mesh ref={core}>
                    <icosahedronGeometry args={[1.05, 2]} />
                    <meshPhysicalMaterial
                        color="#087e9c"
                        metalness={0.85}
                        roughness={0.19}
                        emissive="#003b55"
                        emissiveIntensity={0.8}
                        wireframe
                    />
                </mesh>

                {/* Inner glowing sphere */}
                <mesh scale={0.65}>
                    <icosahedronGeometry args={[1, 2]} />
                    <meshStandardMaterial
                        color="#11b9d5"
                        metalness={0.8}
                        roughness={0.2}
                        emissive="#00b8e6"
                        emissiveIntensity={0.6}
                        wireframe
                    />
                </mesh>

                {/* Orbital rings */}
                <group ref={rings}>
                    <mesh rotation={[Math.PI / 2.4, 0.3, 0]}>
                        <torusGeometry args={[1.65, 0.009, 8, 160]} />
                        <meshBasicMaterial color="#22d3ee" />
                    </mesh>

                    <mesh rotation={[0.8, 1.2, 0.4]}>
                        <torusGeometry args={[1.9, 0.006, 8, 160]} />
                        <meshBasicMaterial color="#f97316" />
                    </mesh>

                    <mesh rotation={[1.1, 0.2, 1.4]}>
                        <torusGeometry args={[2.15, 0.005, 8, 160]} />
                        <meshBasicMaterial color="#38bdf8" />
                    </mesh>
                </group>

                {/* Outer wireframe */}
                <mesh ref={outer}>
                    <icosahedronGeometry args={[2.25, 1]} />
                    <meshBasicMaterial
                        color="#164e63"
                        wireframe
                        transparent
                        opacity={0.25}
                    />
                </mesh>

                {/* Orbiting accent */}
                <mesh position={[1.9, 0.7, 0]}>
                    <sphereGeometry args={[0.075, 16, 16]} />
                    <meshBasicMaterial color="#fb923c" />
                </mesh>

            </Float>

            <Sparkles
                count={100}
                scale={5.5}
                size={2}
                speed={0.4}
                opacity={0.7}
                color="#67e8f9"
            />

            <Stars
                radius={30}
                depth={40}
                count={700}
                factor={2}
                saturation={0}
                fade
                speed={0.5}
            />

            <ambientLight intensity={0.6} />
            <pointLight position={[4, 3, 4]} intensity={30} color="#22d3ee" />
            <pointLight position={[-4, -2, 2]} intensity={18} color="#f97316" />
        </group>
    );
}

// ==========================================
// MARKET TICKER
// ==========================================

const tickerData = [
    ["APEX", "EXCHANGE ENGINE"],
    ["MATCH", "ORDER EXECUTION"],
    ["MARKET", "SIMULATION"],
    ["SYSTEM", "OPERATIONAL"],
    ["TRADING", "ENVIRONMENT"],
];

function MarketTicker() {
    return (
        <div className="ticker overflow-hidden border-y border-white/10 bg-[#0d1520] py-4">
            <div className="ticker-track flex w-max gap-12">
                {[...tickerData, ...tickerData, ...tickerData, ...tickerData].map(
                    ([name, label], i) => (
                        <div key={i} className="flex items-center gap-4 whitespace-nowrap">
                            <span className="text-cyan-400">
                                <Activity size={15} />
                            </span>
                            <span className="font-black text-sm tracking-widest text-white">
                                {name}
                            </span>
                            <span className="text-[10px] tracking-[3px] text-slate-500">
                                {label}
                            </span>
                            <span className="text-orange-500">✳</span>
                        </div>
                    )
                )}
            </div>
        </div>
    );
}

// ==========================================
// MARKET PREVIEW
// ==========================================

const candles = [
    [30, 15, true], [48, 22, false], [42, 14, true],
    [65, 20, false], [53, 15, true], [75, 25, false],
    [60, 19, true], [86, 22, false], [70, 18, true],
    [94, 26, false], [79, 15, true], [100, 25, false],
    [88, 20, true], [96, 17, false]
];

const asks = [
    ["₹1,250.80", "0.82", 42],
    ["₹1,250.50", "1.24", 65],
    ["₹1,250.20", "0.74", 35],
    ["₹1,249.90", "1.62", 80],
];

const bids = [
    ["₹1,249.60", "1.82", 75],
    ["₹1,249.30", "2.14", 90],
    ["₹1,249.00", "1.24", 52],
    ["₹1,248.70", "0.95", 40],
];

function MarketTerminal() {
    return (
        <div className="terminal relative z-10 w-full max-w-[540px] mx-auto">

            <div className="terminal-frame rounded-2xl border border-white/10 bg-[#0c1420]/95 backdrop-blur-xl overflow-hidden shadow-[0_30px_100px_rgba(0,0,0,0.55)]">

                {/* Terminal header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
                    <div className="flex gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                        <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    </div>

                    <span className="text-[10px] text-slate-500 tracking-[3px]">
                        APEX TERMINAL / 001
                    </span>

                    <Radio size={15} className="text-cyan-400 animate-pulse" />
                </div>

                <div className="p-5">

                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-[10px] tracking-[3px] text-slate-500">
                                MARKET SIMULATION
                            </p>
                            <h3 className="text-2xl font-black mt-2">
                                APEX <span className="text-cyan-400">/ EX</span>
                            </h3>
                        </div>

                        <div className="flex items-center gap-2 text-emerald-400 text-[10px] font-bold tracking-widest">
                            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                            ONLINE
                        </div>
                    </div>

                    {/* Chart */}
                    <div className="mt-8">
                        <div className="flex justify-between items-end mb-4">
                            <div>
                                <p className="text-[10px] text-slate-500">PRICE MOVEMENT</p>
                                <h3 className="text-xl font-bold mt-1">MARKET FEED</h3>
                            </div>
                            <span className="text-cyan-400 text-xs font-bold">DEMO DATA</span>
                        </div>

                        <div className="relative h-40 flex items-end gap-2 border-b border-white/10 pb-1">
                            {[25, 50, 75].map((v) => (
                                <div
                                    key={v}
                                    className="absolute w-full border-t border-dashed border-white/10"
                                    style={{ bottom: `${v}%` }}
                                />
                            ))}

                            {candles.map(([height, wick, up], i) => (
                                <div
                                    key={i}
                                    className="candle flex-1 relative flex justify-center items-end"
                                    style={{ height: `${height}%`, animationDelay: `${i * 0.07}s` }}
                                >
                                    <div
                                        className={`absolute w-[2px] ${up ? "bg-red-400" : "bg-emerald-400"}`}
                                        style={{ height: `${wick}%`, top: "-10%" }}
                                    />
                                    <div
                                        className={`w-full max-w-4 rounded-sm ${up ? "bg-red-400" : "bg-emerald-400"}`}
                                        style={{ height: "65%" }}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Order book */}
                    <div className="grid grid-cols-2 gap-5 mt-7">
                        <div>
                            <p className="text-[10px] tracking-widest text-red-400 mb-3">
                                ASK / SELL
                            </p>
                            {asks.map(([price, qty, width]) => (
                                <div key={price} className="relative flex justify-between text-[10px] py-2 border-b border-white/5 overflow-hidden">
                                    <div
                                        className="absolute right-0 top-0 bottom-0 bg-red-500/10"
                                        style={{ width: `${width}%` }}
                                    />
                                    <span className="relative text-red-300">{price}</span>
                                    <span className="relative text-slate-400">{qty}</span>
                                </div>
                            ))}
                        </div>

                        <div>
                            <p className="text-[10px] tracking-widest text-emerald-400 mb-3">
                                BID / BUY
                            </p>
                            {bids.map(([price, qty, width]) => (
                                <div key={price} className="relative flex justify-between text-[10px] py-2 border-b border-white/5 overflow-hidden">
                                    <div
                                        className="absolute right-0 top-0 bottom-0 bg-emerald-500/10"
                                        style={{ width: `${width}%` }}
                                    />
                                    <span className="relative text-emerald-300">{price}</span>
                                    <span className="relative text-slate-400">{qty}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="mt-6 grid grid-cols-3 border-t border-white/10 pt-5 text-center">
                        <div>
                            <p className="text-[9px] text-slate-500 tracking-widest">ENGINE</p>
                            <p className="text-xs font-bold mt-2 text-cyan-400">ACTIVE</p>
                        </div>
                        <div className="border-x border-white/10">
                            <p className="text-[9px] text-slate-500 tracking-widest">ORDERS</p>
                            <p className="text-xs font-bold mt-2">MATCHING</p>
                        </div>
                        <div>
                            <p className="text-[9px] text-slate-500 tracking-widest">MODE</p>
                            <p className="text-xs font-bold mt-2 text-orange-400">DEMO</p>
                        </div>
                    </div>

                </div>
            </div>

            {/* Floating HUD labels */}
            <div className="absolute -left-7 top-20 hidden md:block hud-label">
                <span className="text-cyan-400 text-[9px] tracking-widest">SYSTEM_01</span>
                <p className="text-white text-xs font-bold mt-1">CORE ACTIVE</p>
            </div>

            <div className="absolute -right-6 bottom-16 hidden md:block hud-label">
                <span className="text-orange-400 text-[9px] tracking-widest">PROTOCOL</span>
                <p className="text-white text-xs font-bold mt-1">EXECUTION READY</p>
            </div>
        </div>
    );
}

// ==========================================
// MAIN LANDING PAGE
// ==========================================

export default function LandingPage() {
    const navigate = useNavigate();
    const pageRef = useRef(null);

    const goToLogin = () => {
        sessionStorage.setItem("apex_intro_completed", "true");
        navigate("/Login");
    };

    const goToSignup = () => {
        sessionStorage.setItem("apex_intro_completed", "true");
        navigate("/signup");
    };

    useEffect(() => {
        const ctx = gsap.context(() => {

            gsap.utils.toArray(".section-reveal").forEach((element) => {
                gsap.fromTo(
                    element,
                    { y: 65, opacity: 0 },
                    {
                        y: 0,
                        opacity: 1,
                        duration: 1,
                        ease: "power3.out",
                        scrollTrigger: {
                            trigger: element,
                            start: "top 88%",
                            once: true
                        }
                    }
                );
            });

            gsap.fromTo(
                ".race-line",
                { scaleX: 0 },
                {
                    scaleX: 1,
                    duration: 1.5,
                    ease: "power3.inOut",
                    scrollTrigger: {
                        trigger: ".race-line",
                        start: "top 90%",
                        once: true
                    }
                }
            );

        }, pageRef);

        return () => ctx.revert();
    }, []);

    const features = [
        {
            icon: Activity,
            number: "01",
            title: "Market Simulation",
            description: "Experience dynamic price movements driven by simulated trading activity.",
            tag: "MARKET ENGINE"
        },
        {
            icon: Zap,
            number: "02",
            title: "Matching Engine",
            description: "Understand how buy and sell orders are matched.",
            tag: "EXECUTION CORE"
        },
        {
            icon: Layers3,
            number: "03",
            title: "Order Book",
            description: "Explore bids, asks and real-time market depth.",
            tag: "ORDER FLOW"
        },
        {
            icon: TrendingUp,
            number: "04",
            title: "Trading Charts",
            description: "Visualize market movements through interactive charts.",
            tag: "ANALYTICS"
        },
        {
            icon: Crosshair,
            number: "05",
            title: "Portfolio",
            description: "Track simulated holdings and trading performance.",
            tag: "ASSET TRACKING"
        },
        {
            icon: ShieldCheck,
            number: "06",
            title: "Demo Wallet",
            description: "Manage virtual funds without risking real money.",
            tag: "VIRTUAL CAPITAL"
        }
    ];

    const steps = [
        ["01", "CREATE ACCOUNT", "Register and enter the exchange."],
        ["02", "FUND YOUR WALLET", "Access your simulated trading balance."],
        ["03", "ENTER THE MARKET", "Place orders and explore market behaviour."]
    ];

    return (
        <main ref={pageRef} className="apex-root min-h-screen bg-[#080d14] text-white overflow-hidden">

            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700;800;900&family=Space+Grotesk:wght@400;500;600;700&display=swap');

                .apex-root {
                    --cyan: #22d3ee;
                    --orange: #fb923c;
                    font-family: 'Space Grotesk', sans-serif;
                    background-image:
                        linear-gradient(rgba(34,211,238,.025) 1px, transparent 1px),
                        linear-gradient(90deg, rgba(34,211,238,.025) 1px, transparent 1px);
                    background-size: 48px 48px;
                }

                .display-font {
                    font-family: 'Barlow Condensed', sans-serif;
                }

                .hero-bg {
                    background:
                        radial-gradient(ellipse at 75% 40%, rgba(8,145,178,.14), transparent 45%),
                        radial-gradient(ellipse at 10% 80%, rgba(249,115,22,.06), transparent 35%);
                }

                .hero-title {
                    font-size: clamp(4rem, 8vw, 7.8rem);
                    line-height: .83;
                    letter-spacing: -0.045em;
                    font-weight: 900;
                }

                .outline-text {
                    color: transparent;
                    -webkit-text-stroke: 1px rgba(255,255,255,.75);
                }

                .ticker-track {
                    animation: tickerMove 34s linear infinite;
                }

                @keyframes tickerMove {
                    to { transform: translateX(-50%); }
                }

                .ticker:hover .ticker-track {
                    animation-play-state: paused;
                }

                .hero-3d {
                    height: 520px;
                    position: relative;
                }

                .hero-3d::before {
                    content: "";
                    position: absolute;
                    width: 360px;
                    height: 360px;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%,-50%);
                    border-radius: 50%;
                    background: #0891b2;
                    filter: blur(120px);
                    opacity: .17;
                }

                .terminal {
                    animation: terminalFloat 6s ease-in-out infinite;
                }

                @keyframes terminalFloat {
                    0%,100% { transform: translateY(0) rotateX(0deg); }
                    50% { transform: translateY(-13px) rotateX(1deg); }
                }

                .candle {
                    transform-origin: bottom;
                    animation: candleGrow .9s cubic-bezier(.2,.8,.2,1) both;
                }

                @keyframes candleGrow {
                    from { transform: scaleY(0); opacity: 0; }
                    to { transform: scaleY(1); opacity: 1; }
                }

                .hud-label {
                    z-index: 20;
                    background: rgba(7,18,29,.85);
                    border: 1px solid rgba(34,211,238,.25);
                    padding: 12px 16px;
                    backdrop-filter: blur(10px);
                }

                .accent-line {
                    height: 2px;
                    background: linear-gradient(90deg, #22d3ee, #fb923c, transparent);
                    transform-origin: left;
                }

                .feature-card {
                    position: relative;
                    background: linear-gradient(145deg, #111c2a, #0b121c);
                    border: 1px solid rgba(255,255,255,.08);
                    transition: transform .4s ease, border-color .4s ease, box-shadow .4s ease;
                    overflow: hidden;
                }

                .feature-card::before {
                    content: "";
                    position: absolute;
                    top: 0;
                    left: -120%;
                    width: 80%;
                    height: 100%;
                    background: linear-gradient(90deg, transparent, rgba(34,211,238,.08), transparent);
                    transform: skewX(-20deg);
                    transition: left .7s ease;
                }

                .feature-card:hover::before {
                    left: 150%;
                }

                .feature-card:hover {
                    transform: translateY(-9px);
                    border-color: rgba(34,211,238,.45);
                    box-shadow: 0 20px 60px rgba(0,0,0,.35), 0 0 25px rgba(34,211,238,.07);
                }

                .feature-icon {
                    transition: transform .4s ease, color .4s ease;
                }

                .feature-card:hover .feature-icon {
                    transform: scale(1.15) rotate(-8deg);
                    color: #fb923c;
                }

                .primary-btn {
                    position: relative;
                    isolation: isolate;
                    overflow: hidden;
                    background: #06b6d4;
                    transition: transform .3s ease, box-shadow .3s ease;
                }

                .primary-btn::after {
                    content: "";
                    position: absolute;
                    inset: 0;
                    left: -120%;
                    width: 70%;
                    background: linear-gradient(90deg, transparent, rgba(255,255,255,.35), transparent);
                    transform: skewX(-25deg);
                    transition: left .6s ease;
                    z-index: -1;
                }

                .primary-btn:hover::after {
                    left: 150%;
                }

                .primary-btn:hover {
                    transform: translateY(-3px);
                    box-shadow: 0 12px 35px rgba(6,182,212,.3);
                }

                .secondary-btn {
                    transition: border-color .3s ease, color .3s ease, background .3s ease;
                }

                .secondary-btn:hover {
                    border-color: #fb923c;
                    color: #fb923c;
                    background: rgba(249,115,22,.05);
                }

                .section-label {
                    color: #22d3ee;
                    font-size: 10px;
                    font-weight: 700;
                    letter-spacing: 4px;
                }

                .step-card {
                    border-left: 1px solid rgba(34,211,238,.25);
                    padding-left: 25px;
                    text-align: left;
                    transition: border-color .3s ease;
                }

                .step-card:hover {
                    border-color: #fb923c;
                }

                .step-card:hover .step-num {
                    color: #fb923c;
                }

                .step-num {
                    font-family: 'Barlow Condensed', sans-serif;
                    font-size: 64px;
                    line-height: 1;
                    font-weight: 900;
                    color: #22d3ee;
                    transition: color .3s ease;
                }

                .footer-link {
                    color: #8492a5;
                    transition: color .25s ease, transform .25s ease;
                }

                .footer-link:hover {
                    color: #22d3ee;
                    transform: translateX(4px);
                }

                .section-title {
                    font-size: clamp(2.6rem, 5vw, 4.5rem);
                    line-height: .95;
                }

                .race-stripe {
                    background: repeating-linear-gradient(
                        135deg,
                        #fb923c 0px,
                        #fb923c 8px,
                        transparent 8px,
                        transparent 16px
                    );
                }

                .footer-glow {
                    background: radial-gradient(ellipse, rgba(8,145,178,.12), transparent 70%);
                }

                @media(max-width: 768px) {
                    .hero-title {
                        font-size: clamp(4rem, 17vw, 6rem);
                    }
                    .hero-3d {
                        height: 390px;
                    }
                    .step-card {
                        margin-left: 10px;
                    }
                }

                @media(prefers-reduced-motion: reduce) {
                    *, *::before, *::after {
                        animation-duration: .01ms !important;
                        animation-iteration-count: 1 !important;
                        scroll-behavior: auto !important;
                        transition-duration: .01ms !important;
                    }
                }
            `}</style>

            {/* BACKGROUND */}
            <div className="hero-bg absolute inset-0 pointer-events-none" />

            {/* NAVBAR */}
            <nav className="relative z-50 sticky top-0 flex justify-between items-center px-6 md:px-16 py-5 border-b border-white/10 bg-[#080d14]/90 backdrop-blur-xl">

                <a href="#" className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-cyan-500 flex items-center justify-center skew-x-[-10deg]">
                        <Zap size={21} className="text-black" />
                    </div>
                    <span className="display-font text-2xl font-black tracking-wide">
                        APEX<span className="text-cyan-400">/EX</span>
                    </span>
                </a>

                <div className="hidden md:flex gap-9 text-xs tracking-widest text-slate-400">
                    <a href="#features" className="hover:text-cyan-400 transition">PLATFORM</a>
                    <a href="#how-it-works" className="hover:text-cyan-400 transition">HOW IT WORKS</a>
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={goToLogin}
                        className="text-xs font-bold tracking-widest border border-white/15 px-5 py-3 hover:border-cyan-400 transition"
                    >
                        LOGIN
                    </button>

                    <button
                        onClick={goToSignup}
                        className="primary-btn text-xs font-bold tracking-widest px-5 py-3"
                    >
                        GET STARTED <ArrowUpRight size={14} className="inline ml-1" />
                    </button>
                </div>
            </nav>

            {/* HERO */}
            <section className="relative z-10 hero-bg grid lg:grid-cols-2 items-center gap-6 px-6 md:px-16 pt-14 pb-16 min-h-[680px]">

                <div className="relative z-10">

                    <motion.div
                        initial={{ opacity: 0, x: -35 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: .8 }}
                        className="flex items-center gap-3 mb-9"
                    >
                        <span className="w-8 h-[2px] bg-orange-500" />
                        <span className="section-label">NEXT GENERATION EXCHANGE</span>
                    </motion.div>

                    <motion.h1
                        initial={{ opacity: 0, y: 45 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: .9, delay: .15 }}
                        className="display-font hero-title"
                    >
                        TRADE
                        <span className="block text-cyan-400">WITHOUT</span>
                        <span className="block outline-text">LIMITS.</span>
                    </motion.h1>

                    <motion.p
                        initial={{ opacity: 0, y: 25 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: .8, delay: .4 }}
                        className="text-slate-400 max-w-lg mt-9 leading-8 text-sm"
                    >
                        Step into a simulated trading ecosystem. Explore market
                        dynamics, order execution and exchange mechanics through
                        technology built for learning.
                    </motion.p>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: .8, delay: .55 }}
                        className="flex flex-wrap gap-4 mt-9"
                    >
                        <button
                            onClick={goToSignup}
                            className="primary-btn px-8 py-4 text-xs font-bold tracking-widest"
                        >
                            ENTER THE EXCHANGE <ArrowUpRight className="inline ml-2" size={16} />
                        </button>

                        <a
                            href="#features"
                            className="secondary-btn border border-white/20 px-8 py-4 text-xs font-bold tracking-widest"
                        >
                            EXPLORE PLATFORM
                        </a>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 1 }}
                        className="flex gap-10 mt-16 border-t border-white/10 pt-7"
                    >
                        <div>
                            <h3 className="display-font text-3xl font-black">01<span className="text-cyan-400">/</span></h3>
                            <p className="text-[9px] text-slate-500 tracking-widest mt-1">MATCHING ENGINE</p>
                        </div>
                        <div>
                            <h3 className="display-font text-3xl font-black">02<span className="text-orange-400">/</span></h3>
                            <p className="text-[9px] text-slate-500 tracking-widest mt-1">MARKET DEPTH</p>
                        </div>
                        <div>
                            <h3 className="display-font text-3xl font-black">03<span className="text-cyan-400">/</span></h3>
                            <p className="text-[9px] text-slate-500 tracking-widest mt-1">PORTFOLIO</p>
                        </div>
                    </motion.div>
                </div>

                {/* REAL 3D OBJECT */}
                <div className="hero-3d relative">
                    <div className="absolute inset-0">
                        <Canvas
                            camera={{ position: [0, 0, 5.7], fov: 43 }}
                            dpr={[1, 1.5]}
                            gl={{ antialias: true, alpha: true }}
                        >
                            <Reactor />
                        </Canvas>
                    </div>

                    <div className="absolute top-4 left-2 text-[9px] tracking-[3px] text-cyan-400">
                        APEX / CORE SYSTEM
                    </div>

                    <div className="absolute bottom-6 right-0 text-right text-[9px] tracking-widest text-slate-500">
                        <p>REACTOR MODULE</p>
                        <p className="text-orange-400 mt-2">SYSTEM ONLINE ●</p>
                    </div>

                    <div className="absolute top-1/2 left-0 w-12 h-[1px] bg-cyan-400/60" />
                    <div className="absolute top-1/2 right-0 w-12 h-[1px] bg-orange-400/60" />
                </div>

            </section>

            {/* RACING TICKER */}
            <MarketTicker />

            {/* TERMINAL */}
            <section className="relative z-10 px-6 md:px-16 py-28">

                <div className="grid lg:grid-cols-2 gap-16 items-center">

                    <div className="section-reveal">
                        <p className="section-label">01 / THE EXCHANGE</p>

                        <h2 className="display-font section-title font-black mt-6">
                            ENGINEERED
                            <span className="block text-cyan-400">FOR THE</span>
                            <span className="outline-text">MARKETS.</span>
                        </h2>

                        <p className="text-slate-400 text-sm leading-8 mt-8 max-w-md">
                            Go beyond traditional trading interfaces. Understand
                            the architecture behind an exchange, from incoming
                            orders to matching and execution.
                        </p>

                        <div className="mt-9 space-y-5">
                            {[
                                ["ORDER PROCESSING", "Structured order handling"],
                                ["PRICE DISCOVERY", "Simulated market behaviour"],
                                ["EXECUTION ENGINE", "Buy and sell matching"]
                            ].map(([title, desc]) => (
                                <div key={title} className="flex gap-4 items-center">
                                    <div className="w-10 h-10 flex items-center justify-center border border-cyan-400/30 text-cyan-400">
                                        <Cpu size={18} />
                                    </div>
                                    <div>
                                        <h4 className="text-xs font-bold tracking-widest">{title}</h4>
                                        <p className="text-xs text-slate-500 mt-1">{desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="section-reveal">
                        <MarketTerminal />
                    </div>

                </div>
            </section>

            {/* FEATURES */}
            <section id="features" className="relative z-10 px-6 md:px-16 py-28 border-t border-white/10">

                <div className="section-reveal mb-16">
                    <p className="section-label">02 / PLATFORM CAPABILITIES</p>
                    <div className="flex flex-col md:flex-row justify-between md:items-end gap-5 mt-5">
                        <h2 className="display-font section-title font-black">
                            BUILT FOR
                            <span className="text-cyan-400"> THE CURIOUS.</span>
                        </h2>
                        <p className="text-slate-500 text-sm max-w-sm leading-7">
                            Six core components. One simulated exchange.
                            Explore the mechanics behind financial markets.
                        </p>
                    </div>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {features.map((feature, i) => {
                        const Icon = feature.icon;

                        return (
                            <motion.div
                                key={feature.number}
                                initial={{ opacity: 0, y: 45 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, amount: .2 }}
                                transition={{ duration: .6, delay: i * .08 }}
                                className="feature-card p-8 min-h-[260px]"
                            >
                                <div className="flex justify-between items-center">
                                    <Icon size={27} className="feature-icon text-cyan-400" />
                                    <span className="display-font text-4xl text-white/10 font-black">
                                        {feature.number}
                                    </span>
                                </div>

                                <h3 className="text-xl font-bold mt-9">{feature.title}</h3>

                                <p className="text-slate-500 text-sm leading-7 mt-3">
                                    {feature.description}
                                </p>

                                <div className="flex justify-between items-center mt-7">
                                    <span className="text-[9px] tracking-[2px] text-cyan-400">
                                        {feature.tag}
                                    </span>
                                    <ArrowUpRight size={17} className="text-slate-500" />
                                </div>
                            </motion.div>
                        );
                    })}
                </div>
            </section>

            {/* PROCESS */}
            <section id="how-it-works" className="relative z-10 px-6 md:px-16 py-28 border-t border-white/10">

                <div className="section-reveal text-center mb-20">
                    <p className="section-label">03 / INITIATE SEQUENCE</p>
                    <h2 className="display-font section-title font-black mt-5">
                        THREE STEPS.
                        <span className="text-cyan-400"> ONE EXCHANGE.</span>
                    </h2>
                </div>

                <div className="race-line accent-line w-full mb-16" />

                <div className="grid md:grid-cols-3 gap-12">
                    {steps.map(([number, title, description], i) => (
                        <motion.div
                            key={number}
                            initial={{ opacity: 0, x: -30 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: .7, delay: i * .15 }}
                            className="step-card"
                        >
                            <div className="step-num">{number}</div>
                            <h3 className="text-sm font-bold tracking-widest mt-5">{title}</h3>
                            <p className="text-slate-500 text-sm mt-3 leading-7">{description}</p>
                        </motion.div>
                    ))}
                </div>

            </section>

            {/* CTA */}
            <section className="relative z-10 px-6 md:px-16 py-20">
                <div className="section-reveal relative overflow-hidden border border-cyan-500/20 bg-[#0d1926] p-10 md:p-20">

                    <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 blur-[100px]" />

                    <div className="relative z-10 max-w-3xl">
                        <p className="section-label">04 / YOUR MOVE</p>

                        <h2 className="display-font text-6xl md:text-8xl font-black leading-[.9] mt-6">
                            READY TO
                            <span className="block text-cyan-400">EXECUTE?</span>
                        </h2>

                        <p className="text-slate-400 text-sm leading-7 max-w-lg mt-7">
                            Experience market mechanics, experiment with
                            orders and explore the exchange in a virtual
                            environment.
                        </p>

                        <button
                            onClick={goToSignup}
                            className="primary-btn px-9 py-4 mt-9 text-xs font-bold tracking-widest"
                        >
                            LAUNCH APEX <ArrowRight className="inline ml-2" size={16} />
                        </button>
                    </div>

                    <div className="absolute bottom-0 right-0 hidden lg:block display-font text-[260px] font-black text-white/[.025] leading-none">
                        A
                    </div>
                </div>
            </section>

            {/* FOOTER */}
            <footer className="relative z-10 overflow-hidden border-t border-white/10 bg-[#060b11] px-6 md:px-16 pt-20 pb-8">

                <div className="footer-glow absolute w-[500px] h-[300px] -top-40 left-1/3 pointer-events-none" />

                <div className="relative grid sm:grid-cols-2 lg:grid-cols-4 gap-14">

                    <div>
                        <a href="#" className="display-font text-3xl font-black">
                            APEX<span className="text-cyan-400">/EX</span>
                        </a>

                        <p className="text-slate-500 text-sm leading-7 mt-6 max-w-xs">
                            A simulated trading ecosystem designed to
                            explore market mechanics and exchange technology.
                        </p>

                        <div className="mt-7 flex items-center gap-3 text-cyan-400 text-xs tracking-widest">
                            <CircleDot size={14} />
                            SYSTEM OPERATIONAL
                        </div>
                    </div>

                    <div>
                        <h4 className="text-xs font-bold tracking-[3px] mb-7">PLATFORM</h4>
                        <div className="flex flex-col gap-4 text-sm">
                            <a href="#features" className="footer-link">Market Simulation</a>
                            <a href="#features" className="footer-link">Matching Engine</a>
                            <a href="#features" className="footer-link">Order Book</a>
                            <a href="#features" className="footer-link">Portfolio</a>
                        </div>
                    </div>

                    <div>
                        <h4 className="text-xs font-bold tracking-[3px] mb-7">GET STARTED</h4>
                        <div className="flex flex-col gap-4 text-sm">
                            <button onClick={goToLogin} className="footer-link text-left">Login</button>
                            <button onClick={goToSignup} className="footer-link text-left">Create Account</button>
                            <a href="#how-it-works" className="footer-link">How It Works</a>
                            <a href="#features" className="footer-link">Explore Features</a>
                        </div>
                    </div>

                    <div>
                        <h4 className="text-xs font-bold tracking-[3px] mb-7">TECHNOLOGY</h4>
                        <div className="flex flex-col gap-4 text-sm text-slate-500">
                            <span>Exchange Architecture</span>
                            <span>Order Execution</span>
                            <span>Market Mechanics</span>
                            <span>Virtual Trading</span>
                        </div>
                    </div>
                </div>

                <div className="mt-16 border-t border-white/10 pt-7">
                    <p className="text-slate-600 text-xs leading-6 max-w-4xl">
                        DISCLAIMER: APEX/EX is an educational trading simulation.
                        No real financial transactions are executed. Market prices,
                        orders and account balances are simulated and do not
                        represent actual financial market data or investment advice.
                    </p>
                </div>

                <div className="mt-8 border-t border-white/10 pt-7 flex flex-col md:flex-row justify-between items-center gap-5">

                    <p className="text-slate-600 text-xs">
                        © {new Date().getFullYear()} APEX EXCHANGE. ALL RIGHTS RESERVED.
                    </p>

                    <p className="text-slate-600 text-xs tracking-widest">
                        ENGINEERED FOR THE MARKET.
                    </p>

                    <a
                        href="#"
                        className="flex items-center gap-2 text-xs text-slate-400 hover:text-cyan-400 transition"
                    >
                        BACK TO TOP <ChevronUp size={15} />
                    </a>
                </div>

                <div className="race-stripe h-1 w-32 mt-10" />
            </footer>
        </main>
    );
}
