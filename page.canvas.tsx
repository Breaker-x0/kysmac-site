import { Page, Input, Button, useGrokTheme, useState } from "grok/canvas";
import type { CSSProperties, ReactNode, KeyboardEvent } from "grok/canvas";

const CURVE: { n: number; v: number; t: string }[] = [
  { n: 1, v: -53.12, t: "01 Dec 18:01" }, { n: 21, v: -68.3, t: "" }, { n: 41, v: 9.91, t: "" }, { n: 61, v: -7.67, t: "" },
  { n: 81, v: -62.6, t: "" }, { n: 101, v: -55.62, t: "" }, { n: 121, v: 1.58, t: "" }, { n: 141, v: -12.2, t: "" },
  { n: 161, v: 228.28, t: "" }, { n: 181, v: 197.57, t: "" }, { n: 201, v: 285.6, t: "11 Dec" }, { n: 221, v: 736.18, t: "" },
  { n: 241, v: 325.22, t: "" }, { n: 261, v: 655.98, t: "" }, { n: 281, v: 771.26, t: "" }, { n: 301, v: 500.78, t: "" },
  { n: 321, v: 483.17, t: "" }, { n: 341, v: 406.34, t: "" }, { n: 361, v: 100.42, t: "" }, { n: 381, v: 307.13, t: "" },
  { n: 401, v: 190.5, t: "15 Dec" }, { n: 421, v: -40.06, t: "" }, { n: 441, v: 435.86, t: "" }, { n: 461, v: 313.95, t: "" },
  { n: 481, v: 968.38, t: "" }, { n: 501, v: 779.78, t: "" }, { n: 521, v: 1014.08, t: "" }, { n: 541, v: 1072.23, t: "" },
  { n: 561, v: 1623.59, t: "" }, { n: 581, v: 1522.92, t: "" }, { n: 601, v: 1357.04, t: "17 Dec" }, { n: 621, v: 1069.0, t: "" },
  { n: 641, v: 1013.04, t: "" }, { n: 661, v: 818.15, t: "" }, { n: 681, v: 803.5, t: "" }, { n: 701, v: 1742.18, t: "" },
  { n: 721, v: 1848.0, t: "" }, { n: 739, v: 2225.12, t: "" }, { n: 741, v: 2135.9, t: "" }, { n: 761, v: 1631.46, t: "" },
  { n: 781, v: 1558.52, t: "" }, { n: 801, v: 1697.48, t: "17 Dec night" }, { n: 821, v: 1764.32, t: "" }, { n: 841, v: 1318.13, t: "" },
  { n: 861, v: 813.57, t: "" }, { n: 881, v: 600.89, t: "" }, { n: 901, v: 585.69, t: "" }, { n: 921, v: 649.07, t: "" },
  { n: 941, v: 718.21, t: "" }, { n: 961, v: 778.69, t: "" }, { n: 981, v: 873.6, t: "" }, { n: 1001, v: 795.61, t: "18 Dec" },
  { n: 1021, v: 721.66, t: "" }, { n: 1041, v: 682.2, t: "" }, { n: 1061, v: 519.83, t: "" }, { n: 1081, v: 482.96, t: "" },
  { n: 1101, v: 304.84, t: "" }, { n: 1121, v: 117.22, t: "" }, { n: 1141, v: 131.15, t: "" }, { n: 1161, v: 427.31, t: "" },
  { n: 1181, v: 350.79, t: "" }, { n: 1198, v: -258.14, t: "19 Dec" },
];

const LEAKS = [
  { name: "Trading after the day's peak", detail: "459 trades, none with a stop", value: 2483.26, display: "−$2,483.26" },
  { name: "Margin stop-outs", detail: "81 positions closed by the broker", value: 2392.2, display: "−$2,392.20" },
  { name: "Commission and swap", detail: "Cost drag on every trade", value: 1534.24, display: "−$1,534.24" },
  { name: "Rapid stacking", detail: "474 trades opened within 5 s of the last", value: 752.65, display: "−$752.65" },
];

const STEPS = [
  { n: "01", t: "Share your history", d: "Export your trade history from your broker and upload the file. We never ask for your password." },
  { n: "02", t: "Read your Leak Report", d: "Each habit is priced from your own trades: what it cost, how often it happened, and where your rules held." },
  { n: "03", t: "Let Guard hold your rules", d: "You write your rules once, while calm. Guard checks each order against them through your own broker API." },
];

const GUARD = [
  { t: "Auto-stop", d: "An order placed without a stop gets the stop you defined, before it can run." },
  { t: "Lot caps", d: "An order above the size you set is stopped at your limit." },
  { t: "Cooldown after a loss", d: "After a loss, new orders pause for the time you chose, so one loss does not become three." },
  { t: "No-trade hours", d: "Orders placed in the hours you marked as off-limits are held back." },
];

const FAQ = [
  { q: "What do I need to share?", a: "Your broker's trade-history export, plus a name and an email or phone number for the waitlist. We never ask for your broker password, PIN or OTP." },
  { q: "Is the Leak Report really free?", a: "Yes. The Leak Report is free. Kysmac Guard, which enforces the rules you set, is about ₹499 a month." },
  { q: "How does the monthly guarantee work?", a: "Each month you receive a proof statement listing the trades Guard stopped under your rules and what trades like them cost you before. If that amount does not beat the fee, your next month is free." },
  { q: "Does Guard place trades for me?", a: "No. Guard only checks your orders against the rules you wrote. It does not choose trades, and it works through your own broker API." },
  { q: "Is this investment advice?", a: "No. Kysmac Technologies is not registered with SEBI. We describe your own past behaviour and enforce rules you set yourself. We do not recommend buying or selling anything." },
  { q: "Will Kysmac cover investing too?", a: "Later. The next phase reads your consolidated account statement and flags behaviour such as stopped SIPs, panic redemptions, concentration and fund overlap. It will not pick funds or stocks." },
];

type Pal = {
  paper: string; ink: string; inkSoft: string; muted: string; line: string; accent: string; accentInk: string;
  panel: string; panelLine: string; panelText: string; panelMuted: string; loss: string; dark: boolean;
};

function scrollTo(id: string) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

export default function App() {
  const theme = useGrokTheme();
  const dark = theme.bg.base.toLowerCase() !== "#ffffff" && !/^#f/i.test(theme.bg.base);
  const p: Pal = dark
    ? { paper: "#0E1116", ink: "#F2F1EC", inkSoft: "#C9C8C1", muted: "#8E9099", line: "#242933", accent: "#D2A85A", accentInk: "#0E1116", panel: "#151A22", panelLine: "#2A303B", panelText: "#F2F1EC", panelMuted: "#9A9CA5", loss: "#E38B7B", dark: true }
    : { paper: "#FAF9F6", ink: "#0F1419", inkSoft: "#3B414B", muted: "#6B7079", line: "#E4E2DB", accent: "#9A6B1F", accentInk: "#FFFFFF", panel: "#0F1419", panelLine: "#262D37", panelText: "#F4F3EF", panelMuted: "#9BA0A8", loss: "#B4463A", dark: false };

  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [checked, setChecked] = useState(false);
  const [open, setOpen] = useState<number>(0);

  const contactOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.trim()) || /^\+?[0-9][0-9\s-]{8,14}$/.test(contact.trim());
  const ready = name.trim().length > 0 && contactOk;

  const wrap: CSSProperties = { maxWidth: 1080, margin: "0 auto", padding: "0 20px", boxSizing: "border-box" };
  const eyebrow: CSSProperties = { fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase", color: p.accent, fontWeight: 600, margin: 0 };
  const h2: CSSProperties = { fontSize: "clamp(26px, 6vw, 38px)", lineHeight: 1.12, letterSpacing: "-0.02em", fontWeight: 600, color: p.ink, margin: "12px 0 0" };
  const body: CSSProperties = { fontSize: 16, lineHeight: 1.6, color: p.inkSoft, margin: "14px 0 0" };
  const section: CSSProperties = { padding: "64px 0", borderTop: "1px solid " + p.line };
  const cta: CSSProperties = { appearance: "none", border: "none", cursor: "pointer", background: p.ink, color: p.paper, fontSize: 16, fontWeight: 600, padding: "15px 24px", borderRadius: 8, width: "100%", maxWidth: 340, letterSpacing: "-0.005em" };

  const Eyebrow = (props: { children: ReactNode }) => <p style={eyebrow}>{props.children}</p>;

  // Equity curve
  const W = 640, H = 250, PL = 8, PR = 8, PT = 26, PB = 26;
  const vmin = -500, vmax = 2500;
  const nMax = 1198;
  const x = (n: number) => PL + ((n - 1) / (nMax - 1)) * (W - PL - PR);
  const y = (v: number) => PT + ((vmax - v) / (vmax - vmin)) * (H - PT - PB);
  const peakIdx = CURVE.findIndex((pt) => pt.n === 739);
  const line = CURVE.map((pt, i) => (i === 0 ? "M" : "L") + x(pt.n).toFixed(1) + " " + y(pt.v).toFixed(1)).join(" ");
  const after = CURVE.slice(peakIdx).map((pt, i) => (i === 0 ? "M" : "L") + x(pt.n).toFixed(1) + " " + y(pt.v).toFixed(1)).join(" ");
  const peak = CURVE[peakIdx];
  const maxLeak = Math.max(...LEAKS.map((l) => l.value));

  return (
    <Page title="Kysmac" summary="Kysmac finds the money your trading habits cost you, and helps you keep the rules you set for yourself." width="full">
      <div style={{ background: p.paper, color: p.ink, margin: "-24px -16px", padding: "0 0 0", overflowX: "hidden" }}>
        {/* Nav */}
        <div style={{ borderBottom: "1px solid " + p.line }}>
          <div style={{ ...wrap, display: "flex", alignItems: "center", justifyContent: "space-between", height: 60 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span style={{ fontSize: 18, fontWeight: 700, letterSpacing: "0.08em" }}>KYSMAC</span>
              <span style={{ width: 6, height: 6, borderRadius: 6, background: p.accent, display: "inline-block" }} />
            </div>
            <button onClick={() => scrollTo("waitlist")} style={{ appearance: "none", background: "transparent", border: "1px solid " + p.ink, color: p.ink, borderRadius: 8, padding: "8px 14px", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
              Join waitlist
            </button>
          </div>
        </div>

        {/* Hero */}
        <div style={{ ...wrap, paddingTop: 56, paddingBottom: 56 }}>
          <Eyebrow>Discipline infrastructure for traders</Eyebrow>
          <h1 style={{ fontSize: "clamp(36px, 9.5vw, 68px)", lineHeight: 1.04, letterSpacing: "-0.035em", fontWeight: 600, margin: "18px 0 0", color: p.ink }}>
            Keep the rules you set for your money.
          </h1>
          <p style={{ ...body, fontSize: "clamp(17px, 4.4vw, 20px)", maxWidth: 620 }}>
            Kysmac shows, in money, what each of your trading habits cost you. Then Guard holds the rules you chose, on every order, through your own broker.
          </p>
          <div style={{ marginTop: 28, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
            <button onClick={() => scrollTo("waitlist")} style={cta}>Get your free Leak Report</button>
          </div>
          <p style={{ fontSize: 13, color: p.muted, margin: "14px 0 0" }}>Free. No broker password. Not investment advice.</p>

          {/* Product visual */}
          <div id="demo" style={{ marginTop: 44, background: p.panel, border: "1px solid " + p.panelLine, borderRadius: 16, overflow: "hidden", color: p.panelText }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", padding: "16px 20px", borderBottom: "1px solid " + p.panelLine }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: "0.08em" }}>KYSMAC</span>
                <span style={{ color: p.panelMuted, fontSize: 13 }}>Leak Report</span>
              </div>
              <span style={{ fontSize: 12, color: p.panelMuted, border: "1px solid " + p.panelLine, borderRadius: 999, padding: "4px 10px" }}>A real trader, Dec 2026</span>
            </div>

            <div style={{ padding: "22px 20px 8px" }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
                <div style={{ flex: "1 1 140px" }}>
                  <div style={{ fontSize: 12, color: p.panelMuted, letterSpacing: "0.06em", textTransform: "uppercase" }}>Peak cumulative profit</div>
                  <div style={{ fontSize: 30, fontWeight: 600, letterSpacing: "-0.02em", marginTop: 6, fontVariantNumeric: "tabular-nums" }}>+$2,225.12</div>
                </div>
                <div style={{ flex: "1 1 140px" }}>
                  <div style={{ fontSize: 12, color: p.panelMuted, letterSpacing: "0.06em", textTransform: "uppercase" }}>459 trades after the peak</div>
                  <div style={{ fontSize: 30, fontWeight: 600, letterSpacing: "-0.02em", marginTop: 6, color: "#E38B7B", fontVariantNumeric: "tabular-nums" }}>−$2,483.26</div>
                  <div style={{ fontSize: 12, color: p.panelMuted, marginTop: 4 }}>None of them had a stop</div>
                </div>
              </div>

              <svg viewBox={"0 0 " + W + " " + H} width="100%" style={{ display: "block", marginTop: 18 }} role="img" aria-label="Cumulative profit rising to a peak of +$2,225.12, then falling across the 459 trades after the peak">
                <line x1={PL} x2={W - PR} y1={y(0)} y2={y(0)} stroke="#2C333E" strokeDasharray="3 5" />
                <text x={PL} y={y(0) - 8} textAnchor="start" fontSize="15" fill="#9BA0A8">Zero</text>
                <line x1={x(peak.n)} x2={x(peak.n)} y1={PT - 8} y2={H - PB} stroke="#3A424F" strokeDasharray="2 4" />
                <path d={line} fill="none" stroke="#C9CCD2" strokeWidth="2" strokeLinejoin="round" />
                <path d={after} fill="none" stroke="#E38B7B" strokeWidth="2.2" strokeLinejoin="round" />
                <circle cx={x(peak.n)} cy={y(peak.v)} r="5" fill="#D2A85A" stroke={p.panel} strokeWidth="2" />
                <text x={x(peak.n) - 14} y={y(peak.v) - 16} textAnchor="end" fontSize="18" fontWeight="600" fill="#D2A85A">Peak +$2,225.12</text>
                <text x={PL} y={H - 4} fontSize="15" fill="#9BA0A8">1 Dec</text>
                <text x={W - PR} y={H - 4} textAnchor="end" fontSize="15" fill="#9BA0A8">19 Dec</text>
              </svg>
            </div>

            <div style={{ padding: "8px 20px 22px" }}>
              <div style={{ fontSize: 12, color: p.panelMuted, letterSpacing: "0.06em", textTransform: "uppercase", margin: "10px 0 6px" }}>Where the money went</div>
              {LEAKS.map((l) => (
                <div key={l.name} style={{ padding: "12px 0", borderTop: "1px solid " + p.panelLine }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline" }}>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 500 }}>{l.name}</div>
                      <div style={{ fontSize: 12.5, color: p.panelMuted, marginTop: 2 }}>{l.detail}</div>
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 600, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{l.display}</div>
                  </div>
                  <div style={{ height: 6, background: "#222933", borderRadius: 3, marginTop: 10 }}>
                    <div style={{ height: 6, width: ((l.value / maxLeak) * 100).toFixed(1) + "%", background: "#D2A85A", borderRadius: 3 }} />
                  </div>
                </div>
              ))}
              <div style={{ fontSize: 12, color: p.panelMuted, marginTop: 12, lineHeight: 1.5 }}>Habits overlap, so these amounts cannot be added together. Behaviour data from the trader's own history, not a performance claim.</div>
            </div>
          </div>
        </div>

        {/* Problem */}
        <div style={section}>
          <div style={wrap}>
            <Eyebrow>The gap</Eyebrow>
            <h2 style={{ ...h2, maxWidth: 720 }}>Most traders know their rules. The losses come when the rules break in the moment.</h2>
            <p style={{ ...body, maxWidth: 640 }}>Use a stop. Keep the size fixed. Stop after a bad loss. The plan is rarely the problem. Kysmac measures the distance between the plan and what actually happened, in money, from your own history.</p>
          </div>
        </div>

        {/* How it works */}
        <div id="how" style={section}>
          <div style={wrap}>
            <Eyebrow>How it works</Eyebrow>
            <h2 style={h2}>Three steps, from history to habit.</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 28, marginTop: 36 }}>
              {STEPS.map((s) => (
                <div key={s.n} style={{ borderTop: "2px solid " + p.ink, paddingTop: 16 }}>
                  <div style={{ fontSize: 13, color: p.accent, fontWeight: 600, letterSpacing: "0.08em" }}>{s.n}</div>
                  <div style={{ fontSize: 20, fontWeight: 600, marginTop: 10, letterSpacing: "-0.01em" }}>{s.t}</div>
                  <p style={{ ...body, fontSize: 15, marginTop: 8 }}>{s.d}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Guard */}
        <div id="guard" style={section}>
          <div style={wrap}>
            <Eyebrow>Kysmac Guard</Eyebrow>
            <h2 style={{ ...h2, maxWidth: 680 }}>Rules written when you are calm, enforced when you are not.</h2>
            <p style={{ ...body, maxWidth: 620 }}>You set the limits. Guard checks each order against them through your own broker API and acts only on what you decided in advance.</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 1, marginTop: 36, background: p.line, border: "1px solid " + p.line, borderRadius: 14, overflow: "hidden" }}>
              {GUARD.map((g) => (
                <div key={g.t} style={{ background: p.paper, padding: "24px 22px" }}>
                  <div style={{ width: 28, height: 2, background: p.accent, marginBottom: 18 }} />
                  <div style={{ fontSize: 18, fontWeight: 600, letterSpacing: "-0.01em" }}>{g.t}</div>
                  <p style={{ ...body, fontSize: 15, marginTop: 8 }}>{g.d}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Pricing */}
        <div id="pricing" style={section}>
          <div style={wrap}>
            <Eyebrow>Pricing</Eyebrow>
            <h2 style={h2}>Clear prices. A guarantee tied to proof.</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16, marginTop: 36 }}>
              <div style={{ border: "1px solid " + p.line, borderRadius: 14, padding: "28px 24px" }}>
                <div style={{ fontSize: 14, color: p.muted, fontWeight: 600, letterSpacing: "0.04em" }}>Leak Report</div>
                <div style={{ fontSize: 40, fontWeight: 600, letterSpacing: "-0.03em", marginTop: 10 }}>Free</div>
                <div style={{ height: 1, background: p.line, margin: "22px 0" }} />
                {["The money lost to each habit", "Profit given back after your peak", "Rules you could set for yourself"].map((t) => (
                  <div key={t} style={{ display: "flex", gap: 10, fontSize: 15, color: p.inkSoft, padding: "6px 0" }}><span style={{ color: p.accent }}>—</span>{t}</div>
                ))}
              </div>
              <div style={{ border: "1px solid " + p.ink, borderRadius: 14, padding: "28px 24px", background: p.panel, color: p.panelText }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <div style={{ fontSize: 14, color: p.panelMuted, fontWeight: 600, letterSpacing: "0.04em" }}>Kysmac Guard</div>
                  <div style={{ fontSize: 12, color: "#D2A85A", border: "1px solid #3A424F", borderRadius: 999, padding: "3px 10px" }}>Includes monthly proof</div>
                </div>
                <div style={{ fontSize: 40, fontWeight: 600, letterSpacing: "-0.03em", marginTop: 10 }}>₹499<span style={{ fontSize: 16, fontWeight: 500, color: p.panelMuted, letterSpacing: 0 }}> / month, approx.</span></div>
                <div style={{ height: 1, background: p.panelLine, margin: "22px 0" }} />
                {["Auto-stop, lot caps, cooldown, no-trade hours", "Works through your own broker API", "Monthly proof statement of what Guard stopped"].map((t) => (
                  <div key={t} style={{ display: "flex", gap: 10, fontSize: 15, color: "#D5D6D2", padding: "6px 0" }}><span style={{ color: "#D2A85A" }}>—</span>{t}</div>
                ))}
                <div style={{ marginTop: 18, padding: "14px 16px", borderRadius: 10, border: "1px solid #3A424F" }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#D2A85A" }}>The proof guarantee</div>
                  <div style={{ fontSize: 14, lineHeight: 1.55, color: "#D5D6D2", marginTop: 4 }}>If what Guard saved you does not beat the fee, your next month is free.</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Phase 2 */}
        <div style={section}>
          <div style={wrap}>
            <Eyebrow>Next: investing</Eyebrow>
            <h2 style={{ ...h2, maxWidth: 700 }}>The same discipline, applied to long-term money.</h2>
            <p style={{ ...body, maxWidth: 640 }}>Coming later: read-only checks on your consolidated account statement for stopped SIPs, panic redemptions, concentration and fund overlap, measured against the plan you wrote. Kysmac never picks funds or stocks.</p>
          </div>
        </div>

        {/* What we don't do */}
        <div id="compliance" style={section}>
          <div style={wrap}>
            <Eyebrow>What we don't do</Eyebrow>
            <h2 style={{ ...h2, maxWidth: 700 }}>We hold your rules. We never tell you what to trade.</h2>
            <div style={{ marginTop: 32, borderTop: "1px solid " + p.line }}>
              {[
                ["No recommendations", "We do not give buy or sell calls, signals or tips, directly or indirectly."],
                ["No return claims", "We make no promise or projection of profit. We report what your own behaviour cost."],
                ["No predictions", "We do not forecast prices or markets."],
                ["No fund or stock picks", "Kysmac never selects investments for you."],
                ["No custody", "Guard works through your own broker API. Your money stays with your broker."],
              ].map(([t, d]) => (
                <div key={t} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 6, padding: "18px 0", borderBottom: "1px solid " + p.line }}>
                  <div style={{ fontSize: 17, fontWeight: 600 }}>{t}</div>
                  <div style={{ fontSize: 15, lineHeight: 1.55, color: p.inkSoft }}>{d}</div>
                </div>
              ))}
            </div>
            <p style={{ fontSize: 13.5, lineHeight: 1.6, color: p.muted, marginTop: 18, maxWidth: 680 }}>Kysmac Technologies is not registered with SEBI as an investment adviser, research analyst or in any other capacity. Any example we publish uses data at least three months old and makes no claim about returns.</p>
          </div>
        </div>

        {/* FAQ */}
        <div id="faq" style={section}>
          <div style={wrap}>
            <Eyebrow>FAQ</Eyebrow>
            <h2 style={h2}>Questions, answered plainly.</h2>
            <div style={{ marginTop: 28, borderTop: "1px solid " + p.line }}>
              {FAQ.map((f, i) => (
                <div key={f.q} style={{ borderBottom: "1px solid " + p.line }}>
                  <button
                    onClick={() => setOpen(open === i ? -1 : i)}
                    aria-expanded={open === i}
                    style={{ appearance: "none", background: "transparent", border: "none", width: "100%", textAlign: "left", padding: "18px 0", display: "flex", justifyContent: "space-between", gap: 16, cursor: "pointer", color: p.ink, fontSize: 17, fontWeight: 500 }}
                  >
                    <span>{f.q}</span>
                    <span style={{ color: p.accent, fontSize: 20, lineHeight: 1 }}>{open === i ? "−" : "+"}</span>
                  </button>
                  {open === i ? <p style={{ ...body, fontSize: 15, margin: "0 0 20px", maxWidth: 680 }}>{f.a}</p> : null}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Waitlist */}
        <div id="waitlist" style={{ ...section, scrollMarginTop: 12 }}>
          <div style={wrap}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 36 }}>
              <div>
                <Eyebrow>Waitlist</Eyebrow>
                <h2 style={h2}>Get your free Leak Report.</h2>
                <p style={body}>Join the first pilot group. We ask only for your name and an email or phone number. Never a password.</p>
              </div>
              <div style={{ border: "1px solid " + p.line, borderRadius: 14, padding: "8px 20px 22px", background: p.dark ? "#151A22" : "#FFFFFF" }}>
                <div style={{ marginTop: 12 }}>
                  <Input label="Name" value={name} onChange={(v: string) => { setName(v); setChecked(false); }} placeholder="Your name" />
                </div>
                <div style={{ marginTop: 12 }}>
                  <Input
                    label="Email or phone"
                    value={contact}
                    onChange={(v: string) => { setContact(v); setChecked(false); }}
                    placeholder="you@example.com or 98xxxxxxxx"
                  />
                </div>
                <div style={{ marginTop: 16 }} onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => { if (e.key === "Enter" && ready) setChecked(true); }}>
                  <Button label="Join the waitlist" variant="primary" disabled={!ready} onClick={() => setChecked(true)} />
                </div>
                {checked ? (
                  <p style={{ fontSize: 14, lineHeight: 1.5, color: p.inkSoft, margin: "14px 0 0" }}>Your details look right. This preview checks them but does not store or send them yet.</p>
                ) : null}
                {!ready && (name.length > 0 || contact.length > 0) ? (
                  <p style={{ fontSize: 14, color: p.muted, margin: "14px 0 0" }}>Add your name and a valid email or phone number.</p>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ borderTop: "1px solid " + p.line, padding: "40px 0 48px" }}>
          <div style={wrap}>
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 20 }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: "0.08em" }}>KYSMAC</div>
                <div style={{ fontSize: 14, color: p.inkSoft, marginTop: 8 }}>Kysmac Technologies</div>
                <div style={{ fontSize: 14, color: p.muted, marginTop: 4 }}>Udyam UDYAM-TN-13-0045431</div>
                <div style={{ fontSize: 14, color: p.muted, marginTop: 4 }}>kysmac.com</div>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 18, alignItems: "flex-start" }}>
                {[["How it works", "how"], ["Guard", "guard"], ["Pricing", "pricing"], ["FAQ", "faq"]].map(([t, id]) => (
                  <button key={id} onClick={() => scrollTo(id)} style={{ appearance: "none", background: "transparent", border: "none", padding: 0, color: p.inkSoft, fontSize: 14, cursor: "pointer" }}>{t}</button>
                ))}
              </div>
            </div>
            <p style={{ fontSize: 12.5, lineHeight: 1.6, color: p.muted, marginTop: 28, maxWidth: 760 }}>
              Kysmac Technologies is not registered with SEBI. Kysmac provides education and data about your own trading behaviour and enforces rules you set yourself. It does not provide investment advice, recommendations, signals or tips, and makes no claim about returns. Trading in securities and derivatives involves risk of loss. Demo figures are anonymised behaviour data from a real trader, December 2026.
            </p>
          </div>
        </div>
      </div>
    </Page>
  );
}
