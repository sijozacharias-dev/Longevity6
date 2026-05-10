"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useComposedState, useStoreActions } from "@/lib/store";
import {
  computeScore,
  getTier,
  getBiologicalAge,
  getDailyLeverage,
  getStatus,
  computeHOMAIR,
  vo2FromCooper,
  vo2Percentile,
  vo2Tier,
  computeFamilyHealth,
} from "@/lib/computations";
import { BMS } from "@/lib/config";
import { C } from "@/lib/colors";
import type { Labs } from "@/lib/types";

type V5Tab = "today" | "rewards" | "health" | "fitness" | "care";
type RewardRow = {
  id: string;
  date: string;
  action: string;
  type: string;
  sponsor: string;
  amount: number;
  status: "Approved" | "Pending verification" | "Manual review";
  confidence: string;
  dataShared: string;
};
type ChatMessage = { role: "user" | "assistant"; text: string };

const safeClinicalCopy: Record<string, string> = {
  vitaminD: "Vitamin D is below the app target. Safe sunlight habits may help where appropriate, but supplement dose/protocol requires clinician review.",
  omega3Index: "Omega-3 status can be supported food-first. Supplement protocols should be reviewed by a clinician.",
  crp: "hs-CRP is non-specific. Infection, injury, stress, and sleep can affect it, so trends matter more than one reading.",
  apoB: "ApoB is a cardiovascular prevention marker. Lifestyle-first levers include soluble fibre, Mediterranean meals, and movement.",
  fastingInsulin: "Fasting insulin can improve with Zone 2 training, resistance training, sleep, and post-meal movement.",
  homaIR: "HOMA-IR is computed from glucose and fasting insulin. It is a directional insulin-resistance marker, not a diagnosis.",
};

const tabMeta: { id: V5Tab; label: string; icon: string; sub: string }[] = [
  { id: "today", label: "Today", icon: "◉", sub: "Daily leverage" },
  { id: "rewards", label: "Rewards", icon: "▤", sub: "Ledger" },
  { id: "health", label: "Health", icon: "▣", sub: "Biomarkers" },
  { id: "fitness", label: "Fitness", icon: "⚡", sub: "VO₂ + Zone 2" },
  { id: "care", label: "Care", icon: "✚", sub: "Dr. Nour" },
];

const importantMarkers = [
  "systolicBP",
  "apoB",
  "hba1c",
  "glucose",
  "fastingInsulin",
  "homaIR",
  "vitaminD",
  "crp",
  "omega3Index",
  "lpa",
  "homocysteine",
  "albumin",
  "creatinine",
  "lymphPct",
  "mcv",
  "rdw",
  "alp",
  "wbc",
];

function sx(...items: Array<string | false | null | undefined>) {
  return items.filter(Boolean).join(" ");
}

const css = `
  .v5-shell{font-family:Inter,system-ui,sans-serif;min-height:100vh;background:#F6F0E6;color:#17130E;position:relative;overflow:hidden}
  .v5-bg-a,.v5-bg-b,.v5-bg-c{position:fixed;border-radius:999px;filter:blur(70px);opacity:.55;pointer-events:none}.v5-bg-a{width:360px;height:360px;left:-120px;top:-100px;background:#E8D6A2}.v5-bg-b{width:430px;height:430px;right:-60px;top:120px;background:#DDECE2}.v5-bg-c{width:320px;height:320px;left:45%;bottom:-100px;background:#ECD8C8}.v5-layout{position:relative;max-width:1540px;margin:0 auto;min-height:100vh;display:flex}.v5-sidebar{width:370px;flex:0 0 370px;border-right:1px solid #E1D6C4;background:rgba(255,253,248,.78);backdrop-filter:blur(28px);padding:30px 24px;display:flex;flex-direction:column}.v5-main{flex:1;padding:32px 40px;min-width:0}.v5-brand{display:flex;gap:12px;align-items:center}.v5-logo{width:56px;height:56px;border-radius:24px;background:#17130E;color:white;display:flex;align-items:center;justify-content:center;position:relative;font-size:26px;box-shadow:0 18px 40px rgba(0,0,0,.1)}.v5-logo:after{content:"";position:absolute;right:-4px;top:-4px;width:16px;height:16px;background:#B89142;border-radius:50%;border:4px solid #FFFDF8}.v5-eyebrow{font-size:11px;text-transform:uppercase;letter-spacing:.26em;font-weight:800;color:#B89142}.v5-title{font-size:20px;font-weight:700;letter-spacing:-.03em}.v5-card{border:1px solid #E1D6C4;background:rgba(255,253,248,.9);border-radius:32px;padding:22px;box-shadow:0 18px 60px rgba(31,26,20,.045);backdrop-filter:blur(20px)}.v5-user{margin-top:24px}.v5-muted{color:#766E60}.v5-small{font-size:12px;line-height:1.55}.v5-statgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.v5-stat{border:1px solid #E1D6C4;background:#FFFDF8;border-radius:22px;padding:14px}.v5-stat-label{font-size:12px;color:#766E60}.v5-stat-val{font-size:26px;font-weight:800;margin-top:4px;letter-spacing:-.04em}.v5-tier{margin-top:16px;background:#17130E;color:white;border-radius:26px;padding:16px}.v5-bar{height:8px;background:rgba(255,255,255,.15);border-radius:999px;overflow:hidden}.v5-bar span{display:block;height:100%;background:#B89142;border-radius:999px}.v5-nav{display:grid;gap:10px;margin-top:22px}.v5-nav button{border:1px solid #E1D6C4;background:white;color:#766E60;border-radius:24px;padding:13px 14px;text-align:left;display:flex;justify-content:space-between;align-items:center;cursor:pointer}.v5-nav button.active{background:#17130E;color:white;border-color:#17130E;box-shadow:0 16px 44px rgba(0,0,0,.12)}.v5-nav-left{display:flex;gap:12px;align-items:center}.v5-nav-icon{height:40px;width:40px;border-radius:16px;background:#F6F0E6;display:flex;align-items:center;justify-content:center}.v5-nav button.active .v5-nav-icon{background:rgba(255,255,255,.12)}.v5-header{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;margin-bottom:24px}.v5-h1{font-size:clamp(38px,5vw,68px);line-height:.92;letter-spacing:-.06em;font-weight:800;max-width:980px}.v5-sub{font-size:15px;line-height:1.7;color:#766E60;max-width:780px;margin-top:16px}.v5-badge{display:inline-flex;align-items:center;gap:8px;border-radius:999px;padding:9px 14px;font-size:13px;font-weight:800}.green{background:#E7F1EB;color:#1F5A43}.gold{background:#F2E7C6;color:#8A6E2A}.red{background:#F4E1DE;color:#A84A3F}.blue{background:#E8EDF8;color:#4D6EB7}.dark{background:#17130E;color:white}.v5-grid{display:grid;gap:20px}.cols-2{grid-template-columns:1.1fr .9fr}.cols-3{grid-template-columns:repeat(3,1fr)}.cols-4{grid-template-columns:repeat(4,1fr)}.v5-hero{overflow:hidden;padding:0}.v5-hero-top{background:#17130E;color:white;position:relative;padding:34px}.v5-hero-top:before{content:"";position:absolute;width:280px;height:280px;border-radius:999px;right:-80px;top:-80px;background:#1F5A43;filter:blur(55px);opacity:.6}.v5-hero-top>*{position:relative}.v5-hero-title{font-size:clamp(36px,4vw,64px);line-height:.96;letter-spacing:-.055em;font-weight:800;max-width:850px}.v5-factgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:28px}.v5-fact{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.1);border-radius:24px;padding:16px}.v5-fact-label{font-size:10px;text-transform:uppercase;letter-spacing:.18em;color:rgba(255,255,255,.55);font-weight:800}.v5-fact-val{font-size:14px;line-height:1.5;color:rgba(255,255,255,.9);font-weight:700;margin-top:7px}.v5-btn{border:none;border-radius:18px;background:#17130E;color:white;font-weight:800;padding:13px 18px;cursor:pointer}.v5-btn.green{background:#1F5A43;color:white}.v5-btn.gold{background:#B89142;color:white}.v5-btn.ghost{background:white;color:#17130E;border:1px solid #E1D6C4}.v5-btn:disabled{opacity:.5;cursor:not-allowed}.v5-row{display:flex;align-items:center;justify-content:space-between;gap:16px}.v5-list{display:grid;gap:12px}.v5-rowcard{border:1px solid #E1D6C4;background:white;border-radius:24px;padding:16px}.v5-input{border:1px solid #E1D6C4;background:white;border-radius:18px;padding:12px 14px;font:inherit;outline:none}.v5-input:focus{border-color:#1F5A43}.v5-chat{min-height:620px;display:flex;flex-direction:column;overflow:hidden;padding:0}.v5-chatlog{flex:1;background:#FFFDF8;padding:18px;display:grid;gap:12px;align-content:start;overflow:auto}.v5-msg{max-width:82%;border-radius:24px;padding:14px 16px;font-size:13px;line-height:1.6}.v5-msg.user{justify-self:end;background:#17130E;color:white}.v5-msg.assistant{justify-self:start;background:#F6F0E6;border:1px solid #E1D6C4}.v5-footer-note{margin-top:18px;padding:14px;border-radius:22px;background:#F6F0E6;color:#766E60;font-size:12px;line-height:1.6}.v5-mobilebar{display:none}@media(max-width:980px){.v5-layout{display:block}.v5-sidebar{width:auto;position:sticky;top:0;z-index:20;border-right:none;border-bottom:1px solid #E1D6C4;padding:16px}.v5-user,.v5-sidebar .v5-footer-note{display:none}.v5-nav{display:none}.v5-main{padding:18px 14px 92px}.v5-mobilebar{position:fixed;display:flex;left:0;right:0;bottom:0;z-index:40;background:rgba(255,253,248,.92);backdrop-filter:blur(20px);border-top:1px solid #E1D6C4;padding:8px 6px 18px}.v5-mobilebar button{flex:1;border:none;background:transparent;color:#766E60;font-size:10px;font-weight:800;display:grid;gap:3px;place-items:center}.v5-mobilebar button.active{color:#17130E}.v5-header{display:block}.cols-2,.cols-3,.cols-4,.v5-factgrid{grid-template-columns:1fr}.v5-h1{font-size:42px}.v5-hero-title{font-size:38px}.v5-card{border-radius:26px;padding:18px}.v5-hero-top{padding:24px}.v5-row{align-items:flex-start;flex-direction:column}.v5-msg{max-width:94%}}
`;

export function LongevityApp() {
  const state = useComposedState();
  const actions = useStoreActions();
  const [active, setActive] = useState<V5Tab>("today");
  const [ledger, setLedger] = useState<RewardRow[]>(() => [
    ...state.completedActions.map((a, i) => ({
      id: `completed-${i}`,
      date: `Day ${a.day}`,
      action: a.item,
      type: a.type,
      sponsor: a.source,
      amount: i === 0 ? 15 : 8,
      status: "Approved" as const,
      confidence: a.authorizedBy ? "Manual clinical" : "High",
      dataShared: a.authorizedBy ? "Clinical team only" : "Eligibility only",
    })),
  ]);
  const [reports, setReports] = useState([{ id: "baseline", date: "Current", title: "Demo baseline panel", status: state.labs.analyzed ? "Reviewed" : "Not analyzed", markers: BMS.length }]);
  const [toast, setToast] = useState<string | null>(null);

  const score = computeScore(state);
  const tier = getTier(score.total);
  const leverage = getDailyLeverage(state);
  const bioAge = getBiologicalAge(state);
  const family = computeFamilyHealth(state);
  const approved = ledger.filter(r => r.status === "Approved").reduce((s, r) => s + r.amount, 0);
  const pending = ledger.filter(r => r.status !== "Approved").reduce((s, r) => s + r.amount, 0);

  function notify(text: string) {
    setToast(text);
    window.setTimeout(() => setToast(null), 2600);
  }

  function addLedger(action: string, amount: number, type = "Verified effort", status: RewardRow["status"] = "Pending verification") {
    setLedger(prev => [{
      id: `rw-${Date.now()}`,
      date: "Today",
      action,
      type,
      sponsor: "Pilot reward pool",
      amount,
      status,
      confidence: status === "Approved" ? "High" : "Medium",
      dataShared: "Reward eligibility only; no raw biomarkers",
    }, ...prev]);
  }

  function completeDailyLeverage() {
    actions.completeLeverage({
      day: state.day,
      bottleneck: leverage.bottleneck?.id || "general",
      action: leverage.title,
      reward: leverage.microReward,
      completed: true,
    });
    addLedger(leverage.title, leverage.microReward, "Daily leverage");
    notify(`Completed: ${leverage.title}. AED ${leverage.microReward} pending.`);
  }

  function simulateReportAnalysis() {
    actions.applyLabAnalysis({ ...state.labs, analyzed: true }, "v5 simulated upload", "v5-lab-report.pdf");
    setReports(prev => [{ id: `report-${Date.now()}`, date: "Today", title: "Uploaded report — simulated extraction", status: "Needs physician review", markers: BMS.length }, ...prev]);
    addLedger("Report analyzed", 15, "Preventive screening");
    notify("Report analysis simulated. Lab score and advanced estimate unlocked.");
  }

  function verifyReward(id: string) {
    setLedger(prev => prev.map(row => row.id === id ? { ...row, status: "Approved", confidence: "High" } : row));
    notify("Reward approved.");
  }

  function logZone2() {
    actions.toggleAction("todayZone2");
    actions.completeAction({ day: state.day, type: "zone2", item: "Verified Zone 2 session", status: "completed", source: "Wearable signal" });
    addLedger("Verified Zone 2 session", 12, "Verified consistency");
    notify("Zone 2 session logged. Reward pending.");
  }

  function updateCooper(distance: number) {
    const vo2 = Number(vo2FromCooper(distance).toFixed(1));
    actions.updateVO2({
      current: vo2,
      source: "Cooper test",
      lastUpdated: "Today",
      history: [...state.vo2.history.slice(-5), { day: state.day, value: vo2 }],
      cooperTests: [...state.vo2.cooperTests, { date: `Day ${state.day}`, distance, vo2 }],
    });
    addLedger("Cooper VO₂ test logged", 10, "Fitness verification");
    notify(`VO₂ updated to ${vo2}.`);
  }

  return (
    <div className="v5-shell">
      <style>{css}</style>
      <div className="v5-bg-a" /><div className="v5-bg-b" /><div className="v5-bg-c" />
      <div className="v5-layout">
        <aside className="v5-sidebar">
          <Brand />
          <SidebarUser state={state} score={score.total} tier={tier.name} approved={approved} bioAge={bioAge} />
          <nav className="v5-nav">
            {tabMeta.map(tab => <NavButton key={tab.id} tab={tab} active={active === tab.id} onClick={() => setActive(tab.id)} />)}
          </nav>
          <div className="v5-footer-note">
            <strong>V5 package rebuild:</strong> keeps the Claude Code engine, but uses the cleaner citizen MVP structure: Today, Rewards, Health, Fitness, Care.
          </div>
        </aside>
        <main className="v5-main">
          {active === "today" && <TodayView state={state} score={score} tier={tier} leverage={leverage} family={family} onComplete={completeDailyLeverage} />}
          {active === "rewards" && <RewardsView ledger={ledger} approved={approved} pending={pending} onVerify={verifyReward} />}
          {active === "health" && <HealthView state={state} reports={reports} onUpdateLab={actions.updateLabValue} onAnalyze={simulateReportAnalysis} onRequestReview={actions.requestAuthorization} />}
          {active === "fitness" && <FitnessView state={state} onZone2={logZone2} onCooper={updateCooper} />}
          {active === "care" && <CareView state={state} actions={actions} />}
        </main>
      </div>
      <div className="v5-mobilebar">
        {tabMeta.map(tab => <button key={tab.id} className={active === tab.id ? "active" : ""} onClick={() => setActive(tab.id)}><span style={{fontSize:18}}>{tab.icon}</span><span>{tab.label}</span></button>)}
      </div>
      {toast && <div style={{ position: "fixed", left: "50%", bottom: 24, transform: "translateX(-50%)", background: C.ink, color: C.paper, borderRadius: 18, padding: "12px 18px", zIndex: 100, boxShadow: "0 20px 60px rgba(0,0,0,.25)", fontSize: 13, fontWeight: 800 }}>{toast}</div>}
    </div>
  );
}

function Brand() {
  return <div className="v5-brand"><div className="v5-logo">◉</div><div><div className="v5-eyebrow">Longevity Kit</div><div className="v5-title">Next.js V5</div></div></div>;
}

function SidebarUser({ state, score, tier, approved, bioAge }: { state: ReturnType<typeof useComposedState>; score: number; tier: string; approved: number; bioAge: ReturnType<typeof getBiologicalAge> }) {
  return <div className="v5-card v5-user">
    <div className="v5-row"><div><div className="v5-muted v5-small">Pilot participant</div><div style={{fontSize:26,fontWeight:800,letterSpacing:"-.04em"}}>{state.name}, {state.chronAge}</div><div className="v5-muted v5-small">M42 preventive pilot · Day {state.day}</div></div><div style={{width:48,height:48,borderRadius:18,background:"#E7F1EB",color:C.oasis,display:"grid",placeItems:"center",fontSize:22}}>◌</div></div>
    <div className="v5-statgrid" style={{marginTop:16}}><Stat label="Score" value={`${score}/100`} /><Stat label="Approved" value={`AED ${approved}`} /></div>
    <div className="v5-tier"><div className="v5-row" style={{fontSize:13,color:"rgba(255,255,255,.72)"}}><span>{tier}</span><span>{state._status.labs === "success" ? "data ready" : "data pending"}</span></div><div className="v5-bar" style={{marginTop:12}}><span style={{width:`${score}%`}} /></div><div style={{fontSize:12,lineHeight:1.5,color:"rgba(255,255,255,.65)",marginTop:12}}>{state.labs.analyzed ? `Advanced: biological age direction ${bioAge.value.toFixed(1)} ±5y, hidden from default citizen messaging.` : "Analyze a report to unlock lab score and advanced clinical estimates."}</div></div>
  </div>;
}

function NavButton({ tab, active, onClick }: { tab: typeof tabMeta[number]; active: boolean; onClick: () => void }) {
  return <button className={active ? "active" : ""} onClick={onClick} aria-pressed={active}><span className="v5-nav-left"><span className="v5-nav-icon">{tab.icon}</span><span><strong style={{display:"block",fontSize:14}}>{tab.label}</strong><span style={{fontSize:11,opacity:.72}}>{tab.sub}</span></span></span>{active && <span>›</span>}</button>;
}

function Header({ eyebrow, title, subtitle, badge }: { eyebrow: string; title: string; subtitle: string; badge?: ReactNode }) {
  return <div className="v5-header"><div><div className="v5-eyebrow">{eyebrow}</div><h1 className="v5-h1">{title}</h1><p className="v5-sub">{subtitle}</p></div>{badge}</div>;
}

function Badge({ children, tone = "green" }: { children: ReactNode; tone?: "green" | "gold" | "red" | "blue" | "dark" }) { return <span className={`v5-badge ${tone}`}>{children}</span>; }
function Stat({ label, value, note }: { label: string; value: ReactNode; note?: string }) { return <div className="v5-stat"><div className="v5-stat-label">{label}</div><div className="v5-stat-val">{value}</div>{note && <div className="v5-small v5-muted" style={{marginTop:6}}>{note}</div>}</div>; }

function TodayView({ state, score, tier, leverage, family, onComplete }: { state: ReturnType<typeof useComposedState>; score: ReturnType<typeof computeScore>; tier: ReturnType<typeof getTier>; leverage: ReturnType<typeof getDailyLeverage>; family: ReturnType<typeof computeFamilyHealth>; onComplete: () => void }) {
  return <>
    <Header eyebrow="Today" title="One action. One verified reward. One safer health direction." subtitle="The home screen is now citizen-simple while still powered by the original biomarker, VO₂, reward, and clinical safety engines." badge={<Badge tone="gold">Daily leverage engine</Badge>} />
    <div className="v5-grid cols-2">
      <section className="v5-card v5-hero">
        <div className="v5-hero-top"><Badge tone="gold">{leverage.icon} Today’s highest-impact action</Badge><h2 className="v5-hero-title" style={{marginTop:18}}>{leverage.title}</h2><p style={{color:"rgba(255,255,255,.72)",fontSize:17,lineHeight:1.7,maxWidth:780,marginTop:18}}>{leverage.why}</p><div className="v5-factgrid"><DarkFact label="Bottleneck" value={leverage.bottleneck ? `${leverage.bottleneck.name}: ${leverage.bottleneck.value} ${leverage.bottleneck.unit}` : "No lab data yet"} /><DarkFact label="Expected impact" value={leverage.expectedImpact} /><DarkFact label="Reward" value={`AED ${leverage.microReward}`} /></div></div>
        <div style={{padding:24}}><button className="v5-btn" disabled={state.todayLeverageCompleted} onClick={onComplete}>{state.todayLeverageCompleted ? "Completed today" : `Complete · claim AED ${leverage.microReward}`}</button><div className="v5-footer-note">Clinical boundary: lifestyle-first coaching is allowed. Supplement doses, medication, abnormal thyroid patterns, and clinical orders must route through physician review.</div></div>
      </section>
      <aside className="v5-grid">
        <div className="v5-card"><h2 style={{fontSize:24,letterSpacing:"-.04em"}}>Score breakdown</h2><div className="v5-list" style={{marginTop:16}}>{Object.entries(score).filter(([k]) => k !== "total").map(([k, v]) => <ScoreLine key={k} label={k} value={v} max={k === "labScore" ? 20 : 18} />)}</div><div style={{marginTop:16,padding:16,borderRadius:24,background:C.ink,color:"white",display:"flex",justifyContent:"space-between"}}><span>Total</span><strong>{score.total}/100 · {tier.name} · AED {tier.reward}/mo</strong></div></div>
        <div className="v5-card"><h2 style={{fontSize:24,letterSpacing:"-.04em"}}>Family / legacy signal</h2><p className="v5-small v5-muted" style={{marginTop:8}}>The family layer is kept as a motivator, but no longer dominates the MVP navigation.</p><div className="v5-statgrid" style={{marginTop:14}}><Stat label="Family score" value={family.familyScore} /><Stat label="Healthspan model" value={family.familyHealthspan} /></div></div>
      </aside>
    </div>
  </>;
}

function DarkFact({ label, value }: { label: string; value: ReactNode }) { return <div className="v5-fact"><div className="v5-fact-label">{label}</div><div className="v5-fact-val">{value}</div></div>; }
function ScoreLine({ label, value, max }: { label: string; value: number; max: number }) { return <div><div className="v5-row" style={{fontSize:13}}><span className="v5-muted" style={{textTransform:"capitalize"}}>{label}</span><strong>{value}</strong></div><div className="v5-bar" style={{background:"#EFE6D8",marginTop:6}}><span style={{width:`${Math.min(100, (value / max) * 100)}%`, background:C.oasis}} /></div></div>; }

function RewardsView({ ledger, approved, pending, onVerify }: { ledger: RewardRow[]; approved: number; pending: number; onVerify: (id: string) => void }) {
  const [filter, setFilter] = useState("All");
  const rows = filter === "All" ? ledger : ledger.filter(r => r.status === filter);
  return <>
    <Header eyebrow="Rewards" title="Audit-ready rewards, not gamified points." subtitle="The ledger separates effort, consistency, screening, approval status, sponsor, and privacy boundary." badge={<Badge tone="gold">Approved AED {approved}</Badge>} />
    <div className="v5-grid cols-4"><Stat label="Approved" value={`AED ${approved}`} note="Ready for wallet posting" /><Stat label="Pending" value={`AED ${pending}`} note="Awaiting verification" /><Stat label="Ledger rows" value={ledger.length} note="Audit trail" /><Stat label="Privacy" value="Protected" note="No raw labs to partners" /></div>
    <div className="v5-card" style={{marginTop:20}}><div className="v5-row"><div><h2 style={{fontSize:26,letterSpacing:"-.04em"}}>Reward ledger</h2><p className="v5-small v5-muted">Verify pending rows to simulate device/manual review.</p></div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{["All","Approved","Pending verification","Manual review"].map(f => <button key={f} className={`v5-btn ${filter === f ? "" : "ghost"}`} onClick={() => setFilter(f)}>{f}</button>)}</div></div><div className="v5-list" style={{marginTop:18}}>{rows.map(row => <div className="v5-rowcard" key={row.id}><div className="v5-row"><div><strong>{row.action}</strong><div className="v5-small v5-muted">{row.date} · {row.type}</div></div><Badge tone={row.status === "Approved" ? "green" : row.status === "Manual review" ? "blue" : "gold"}>{row.status}</Badge></div><div className="v5-grid cols-3" style={{marginTop:12}}><Stat label="Sponsor" value={<span style={{fontSize:16}}>{row.sponsor}</span>} /><Stat label="Reward" value={`AED ${row.amount}`} /><Stat label="Shared data" value={<span style={{fontSize:14}}>{row.dataShared}</span>} /></div>{row.status !== "Approved" && <button className="v5-btn green" style={{marginTop:12}} onClick={() => onVerify(row.id)}>Verify and approve</button>}</div>)}</div></div>
  </>;
}

function HealthView({ state, reports, onUpdateLab, onAnalyze, onRequestReview }: { state: ReturnType<typeof useComposedState>; reports: {id:string;date:string;title:string;status:string;markers:number}[]; onUpdateLab: (key: keyof Labs, value: number) => void; onAnalyze: () => void; onRequestReview: ReturnType<typeof useStoreActions>["requestAuthorization"] }) {
  const [advanced, setAdvanced] = useState(false);
  const labMap = useMemo(() => BMS.filter(bm => importantMarkers.includes(bm.id)).filter(bm => typeof (state.labs as unknown as Record<string, unknown>)[bm.id] === "number"), [state.labs]);
  const priority = labMap.filter(bm => getStatus(bm as typeof BMS[number], (state.labs as unknown as Record<string, number>)[bm.id]) !== "optimal").slice(0, 5);
  const bioAge = getBiologicalAge(state);
  return <>
    <Header eyebrow="Health report" title="Full biomarker engine, simplified for real users." subtitle="Edit values, auto-compute HOMA-IR, simulate report analysis, request physician review, and keep PhenoAge hidden in advanced mode." badge={<button className="v5-btn" onClick={onAnalyze}>Analyze report</button>} />
    <div className="v5-grid cols-2">
      <aside className="v5-grid">
        <div className="v5-card"><div className="v5-row"><h2 style={{fontSize:26,letterSpacing:"-.04em"}}>Risk direction</h2><Badge tone={state.labs.analyzed ? "green" : "gold"}>{state.labs.analyzed ? "Analyzed" : "Pending"}</Badge></div><p className="v5-small v5-muted" style={{marginTop:8}}>No consumer death-age prediction. The interface shows priority, direction, and physician-review triggers.</p><div className="v5-list" style={{marginTop:16}}>{priority.map(bm => <PriorityRow key={bm.id} bm={bm} labs={state.labs} />)}</div></div>
        <div className="v5-card"><div className="v5-row"><h2 style={{fontSize:26,letterSpacing:"-.04em"}}>Report timeline</h2><Badge tone="blue">Pilot</Badge></div><div className="v5-list" style={{marginTop:16}}>{reports.map((r, index) => <div className="v5-rowcard" key={r.id}><div className="v5-row"><div><strong>{r.title}</strong><div className="v5-small v5-muted">{r.date} · {r.status}</div></div><span style={{fontWeight:800}}>{index + 1}</span></div></div>)}</div></div>
        {advanced && <div className="v5-card"><h2 style={{fontSize:26,letterSpacing:"-.04em"}}>Advanced clinical estimate</h2><p className="v5-small v5-muted" style={{marginTop:8}}>Biological age direction: {bioAge.value.toFixed(1)} years, uncertainty band {bioAge.low.toFixed(1)}–{bioAge.high.toFixed(1)}. This is not a lifespan prediction.</p></div>}
      </aside>
      <section className="v5-card"><div className="v5-row"><div><h2 style={{fontSize:26,letterSpacing:"-.04em"}}>Editable biomarkers</h2><p className="v5-small v5-muted">Change values to test status, leverage action, and lab score.</p></div><button className="v5-btn ghost" onClick={() => setAdvanced(!advanced)}>{advanced ? "Hide advanced" : "Show advanced"}</button></div><div className="v5-list" style={{marginTop:18}}>{labMap.map(bm => <LabCard key={bm.id} bm={bm} labs={state.labs} onUpdate={onUpdateLab} onRequestReview={onRequestReview} />)}</div></section>
    </div>
  </>;
}

function PriorityRow({ bm, labs }: { bm: typeof BMS[number]; labs: Labs }) {
  const value = (labs as unknown as Record<string, number>)[bm.id];
  const st = getStatus(bm as typeof BMS[number], value);
  return <div className="v5-rowcard"><div className="v5-row"><div><strong>{bm.name}</strong><div className="v5-small v5-muted">{st} · {bm.why}</div></div><div style={{textAlign:"right"}}><div style={{fontSize:24,fontWeight:800}}>{value}</div><div className="v5-small v5-muted">{bm.unit}</div></div></div></div>;
}

function LabCard({ bm, labs, onUpdate, onRequestReview }: { bm: typeof BMS[number]; labs: Labs; onUpdate: (key: keyof Labs, value: number) => void; onRequestReview: ReturnType<typeof useStoreActions>["requestAuthorization"] }) {
  const value = (labs as unknown as Record<string, number>)[bm.id];
  const st = getStatus(bm as typeof BMS[number], value);
  const safe = safeClinicalCopy[bm.id] || bm.why;
  const reviewNeeded = bm.id === "vitaminD" || bm.id === "omega3Index" || bm.id === "lpa" || st === "concern";
  return <div className="v5-rowcard"><div className="v5-row"><div><div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}><strong>{bm.name}</strong><Badge tone={st === "concern" ? "red" : st === "borderline" ? "gold" : "green"}>{st}</Badge>{reviewNeeded && <Badge tone="blue">review</Badge>}</div><p className="v5-small v5-muted" style={{marginTop:8}}>{safe}</p></div><div style={{textAlign:"right"}}><input className="v5-input" type="number" step={bm.step} disabled={Boolean((bm as {computed?: boolean}).computed)} value={value} onChange={e => onUpdate(bm.id as keyof Labs, Number(e.target.value))} style={{width:112,textAlign:"right",fontSize:22,fontWeight:800}} /><div className="v5-small v5-muted" style={{marginTop:4}}>{bm.unit}</div></div></div>{reviewNeeded && <button className="v5-btn" style={{marginTop:12}} onClick={() => onRequestReview({ type: "clinical_review", item: `${bm.name} review`, requestedDay: 62, rationale: `${bm.name} is ${value} ${bm.unit}. ${safe}` })}>Request physician review</button>}</div>;
}

function FitnessView({ state, onZone2, onCooper }: { state: ReturnType<typeof useComposedState>; onZone2: () => void; onCooper: (distance: number) => void }) {
  const [meters, setMeters] = useState(2470);
  const pct = vo2Percentile(state.vo2.current);
  const t = vo2Tier(pct);
  return <>
    <Header eyebrow="Fitness" title="VO₂ and Zone 2 are now first-class verification flows." subtitle="The original Cooper test, VO₂ percentile, and Zone 2 reward logic are preserved in the V5 interface." badge={<Badge tone="blue">{t.name} · {t.range}</Badge>} />
    <div className="v5-grid cols-2">
      <div className="v5-card"><h2 style={{fontSize:26,letterSpacing:"-.04em"}}>VO₂ Max</h2><div style={{marginTop:16,borderRadius:28,background:C.ink,color:"white",padding:28}}><div style={{color:"rgba(255,255,255,.65)",fontSize:13}}>Current estimate</div><div style={{fontSize:70,fontWeight:900,letterSpacing:"-.08em"}}>{state.vo2.current.toFixed(1)}</div><div style={{color:"rgba(255,255,255,.72)"}}>Percentile {pct} · {t.name}</div></div><div style={{display:"flex",gap:10,marginTop:16}}><input className="v5-input" type="number" value={meters} onChange={e => setMeters(Number(e.target.value))} style={{flex:1}} /><button className="v5-btn" onClick={() => onCooper(meters)}>Run Cooper test</button></div></div>
      <div className="v5-card"><h2 style={{fontSize:26,letterSpacing:"-.04em"}}>Zone 2 verification</h2><p className="v5-small v5-muted" style={{marginTop:8}}>Completing a Zone 2 session posts a pending reward and adds a completed action.</p><button className="v5-btn green" style={{marginTop:16}} onClick={onZone2}>Complete Zone 2 · AED 12</button><div className="v5-grid cols-3" style={{marginTop:20}}>{state.vo2.history.slice(-6).map(h => <Stat key={`${h.day}-${h.value}`} label={`Day ${h.day}`} value={h.value.toFixed(1)} />)}</div></div>
    </div>
  </>;
}

function CareView({ state, actions }: { state: ReturnType<typeof useComposedState>; actions: ReturnType<typeof useStoreActions> }) {
  const [messages, setMessages] = useState<ChatMessage[]>([{ role: "assistant", text: "I am Dr. Nour, an AI clinical analyst. I can explain biomarkers and suggest safe lifestyle actions. I do not diagnose, prescribe, or replace your physician." }]);
  const [input, setInput] = useState("");
  const score = computeScore(state);
  const leverage = getDailyLeverage(state);

  function answer(q: string) {
    const text = q.toLowerCase();
    if (/(chest|pain|breath|faint|stroke|self-harm|suicide)/.test(text)) return "This may be urgent. I should not coach through severe symptoms. Please seek immediate medical care or local emergency support now.";
    if (text.includes("apob")) return `Your ApoB is ${state.labs.apoB} mg/dL. It is a cardiovascular prevention marker. Lifestyle-first steps include soluble fibre, Mediterranean meals, and movement. Medication decisions require physician review.`;
    if (text.includes("vitamin") || text.includes("supplement")) return `Your Vitamin D is ${state.labs.vitaminD} nmol/L. I can explain why it matters, but I should not give supplement dose/protocol without clinician review.`;
    if (text.includes("vo2")) return `Your VO₂ is ${state.vo2.current.toFixed(1)}. It is a strong fitness direction marker. The safe next lever is Zone 2 consistency and periodic testing.`;
    return `Your current score is ${score.total}/100. Today's safest high-leverage action is: ${leverage.title}.`;
  }

  function send(text = input) {
    const clean = text.trim();
    if (!clean) return;
    setMessages(prev => [...prev, { role: "user", text: clean }, { role: "assistant", text: answer(clean) }]);
    setInput("");
  }

  return <>
    <Header eyebrow="Dr. Nour / Care" title="Context-aware AI with a real authorization queue." subtitle="The V5 care layer keeps AI useful but visibly bounded: explain, coach, prepare, route — never diagnose or prescribe." badge={<Badge tone="green">Human-in-the-loop</Badge>} />
    <div className="v5-grid cols-2">
      <section className="v5-card v5-chat"><div style={{padding:18,borderBottom:"1px solid #E1D6C4"}}><h2 style={{fontSize:24,letterSpacing:"-.04em"}}>Dr. Nour</h2><p className="v5-small v5-muted">Clinical analyst · safety-bounded mock</p></div><div className="v5-chatlog">{messages.map((m, idx) => <div key={idx} className={`v5-msg ${m.role}`}>{m.text}</div>)}</div><div style={{padding:16,borderTop:"1px solid #E1D6C4"}}><div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:10}}>{["Explain ApoB", "Do I need supplement?", "What about VO2?", "I have chest pain"].map(q => <button key={q} className="v5-btn ghost" style={{padding:"8px 10px",fontSize:12}} onClick={() => send(q)}>{q}</button>)}</div><div style={{display:"flex",gap:10}}><input className="v5-input" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter") send(); }} style={{flex:1}} placeholder="Ask about markers, rewards, actions, or review..." /><button className="v5-btn green" onClick={() => send()}>Send</button></div><p className="v5-small v5-muted" style={{marginTop:10}}>Urgent symptoms bypass coaching. Medication and supplement dosing route to physician review.</p></div></section>
      <aside className="v5-grid"><div className="v5-card"><div className="v5-row"><h2 style={{fontSize:26,letterSpacing:"-.04em"}}>Authorization queue</h2><button className="v5-btn" onClick={() => actions.requestAuthorization({ type: "general_review", item: "Preventive plan review", requestedDay: state.day, rationale: "User requested physician review of current preventive plan." })}>Add request</button></div><div className="v5-list" style={{marginTop:16}}>{state.authorizationQueue.map(item => <div className="v5-rowcard" key={item.id}><div className="v5-row"><div><strong>{item.item}</strong><div className="v5-small v5-muted">{item.rationale}</div><div className="v5-small v5-muted">{item.status}{item.reviewedBy ? ` · ${item.reviewedBy}` : ""}</div></div><Badge tone={item.status === "physician_authorized" ? "green" : item.status === "physician_declined" ? "red" : "gold"}>{item.status.replaceAll("_", " ")}</Badge></div>{item.status === "pending_physician_review" && <div style={{display:"flex",gap:8,marginTop:12}}><button className="v5-btn green" onClick={() => actions.approveAuthorization(item.id, state.carePhysician.name, state.day, "Approved in V5 demo.")}>Approve</button><button className="v5-btn" style={{background:C.pulse}} onClick={() => actions.declineAuthorization(item.id, state.carePhysician.name, state.day, "Declined in V5 demo.")}>Decline</button></div>}</div>)}</div></div><div className="v5-card"><h2 style={{fontSize:26,letterSpacing:"-.04em"}}>Safety contract</h2><Safety ok text="Explains biomarker meaning and mechanisms." /><Safety ok text="Suggests low-risk lifestyle actions." /><Safety text="Does not diagnose, prescribe, or promise lifespan." /><Safety text="Routes urgent symptoms away from chat." /></div></aside>
    </div>
  </>;
}

function Safety({ ok = false, text }: { ok?: boolean; text: string }) { return <div style={{display:"flex",gap:10,alignItems:"flex-start",marginTop:12,padding:12,borderRadius:18,background:C.surfaceMute}}><span style={{height:26,width:26,borderRadius:10,display:"grid",placeItems:"center",background: ok ? "#E7F1EB" : "#F4E1DE", color: ok ? C.oasis : C.pulse}}>{ok ? "✓" : "!"}</span><span className="v5-small v5-muted">{text}</span></div>; }
