"use client";

import { useMemo, useState } from "react";

type PersonaId = "mohammed" | "reem" | "worker";
type TabId = "command" | "citizen" | "clinical" | "rewards" | "care";
type Risk = "optimal" | "watch" | "review" | "urgent";

type Biomarker = {
  id: string;
  label: string;
  value: number;
  unit: string;
  target: string;
  risk: Risk;
  reason: string;
  action: string;
};

type RewardRow = {
  id: string;
  date: string;
  action: string;
  sponsor: string;
  amount: number;
  status: "approved" | "pending" | "manual_review";
  evidence: string;
  privacy: string;
};

type ReviewItem = {
  id: string;
  title: string;
  reason: string;
  status: "pending" | "approved" | "modified" | "declined";
};

const personas: Record<PersonaId, {
  name: string;
  age: number;
  role: string;
  score: number;
  tier: string;
  language: string;
  family: string;
  biomarkers: Biomarker[];
}> = {
  mohammed: {
    name: "Mohammed",
    age: 43,
    role: "Executive pilot user",
    score: 72,
    tier: "Active",
    language: "English / Arabic-ready",
    family: "Father of Yusuf and Khalid",
    biomarkers: [
      { id: "apoB", label: "ApoB", value: 88, unit: "mg/dL", target: "<70 advanced target", risk: "watch", reason: "Cardiovascular prevention marker above longevity-optimal range.", action: "Soluble fibre + Mediterranean meal plan" },
      { id: "vitD", label: "Vitamin D", value: 52, unit: "nmol/L", target: ">75 practical target", risk: "review", reason: "Below target; supplement protocol should not be automated.", action: "Morning sunlight + physician review" },
      { id: "crp", label: "hs-CRP", value: 1.8, unit: "mg/L", target: "<1.0", risk: "watch", reason: "Non-specific inflammation marker; trend and context matter.", action: "Sleep wind-down + recovery" },
    ],
  },
  reem: {
    name: "Reem",
    age: 41,
    role: "Female preventive-care user",
    score: 66,
    tier: "Active",
    language: "English / Arabic-ready",
    family: "Mother of Maryam and Fatima",
    biomarkers: [
      { id: "tsh", label: "TSH", value: 3.2, unit: "mIU/L", target: "clinician interpretation", risk: "review", reason: "Thyroid pattern needs clinical context, especially with TPO antibodies.", action: "Prepare thyroid review questions" },
      { id: "ferritin", label: "Ferritin", value: 24, unit: "ng/mL", target: "clinician interpretation", risk: "review", reason: "Low iron stores may contribute to fatigue; supplementation should be reviewed.", action: "Iron-rich food-first plan" },
      { id: "vitD", label: "Vitamin D", value: 38, unit: "nmol/L", target: ">75 practical target", risk: "review", reason: "Severe deficiency pattern common in indoor/modest-dress contexts.", action: "Sunlight strategy + physician review" },
    ],
  },
  worker: {
    name: "Arun",
    age: 36,
    role: "Subsidized workforce pilot user",
    score: 54,
    tier: "Starter",
    language: "Hindi / Malayalam-ready",
    family: "Married, two children abroad",
    biomarkers: [
      { id: "hba1c", label: "HbA1c", value: 5.9, unit: "%", target: "<5.7", risk: "review", reason: "Prediabetes-range marker. Requires safe escalation and structured follow-up.", action: "Post-meal walking protocol" },
      { id: "bp", label: "Systolic BP", value: 136, unit: "mmHg", target: "<130 practical", risk: "review", reason: "Blood-pressure direction should be confirmed with repeated readings.", action: "Home BP repeat + clinician review" },
      { id: "steps", label: "Activity", value: 4200, unit: "steps/day", target: "6000 first target", risk: "watch", reason: "Low baseline activity but high opportunity for effort-based rewards.", action: "Two 8-minute walking breaks" },
    ],
  },
};

const v6Css = `
  .v6-root{min-height:100vh;background:#F4EFE6;color:#17130E;font-family:Inter,ui-sans-serif,system-ui,sans-serif;overflow:hidden;position:relative}.v6-root:before{content:"";position:fixed;inset:-20%;background:radial-gradient(circle at 0 0,#E9D29A 0,transparent 28%),radial-gradient(circle at 90% 10%,#D9EBE2 0,transparent 24%),radial-gradient(circle at 60% 100%,#ECD5C6 0,transparent 30%);opacity:.8;filter:blur(18px);pointer-events:none}.v6-wrap{position:relative;max-width:1540px;margin:0 auto;display:grid;grid-template-columns:360px 1fr;min-height:100vh}.v6-side{border-right:1px solid #E0D4C2;background:rgba(255,253,248,.78);backdrop-filter:blur(28px);padding:28px 22px}.v6-main{padding:30px 38px}.v6-brand{display:flex;gap:12px;align-items:center}.v6-logo{width:58px;height:58px;border-radius:24px;background:#17130E;color:white;display:grid;place-items:center;font-size:27px;box-shadow:0 22px 60px rgba(0,0,0,.12)}.v6-kicker{font-size:11px;font-weight:900;letter-spacing:.28em;text-transform:uppercase;color:#B89142}.v6-brand-title{font-weight:850;font-size:21px;letter-spacing:-.04em}.v6-card{border:1px solid #E0D4C2;background:rgba(255,253,248,.92);border-radius:32px;padding:22px;box-shadow:0 18px 70px rgba(31,26,20,.05);backdrop-filter:blur(20px)}.v6-persona{margin-top:24px}.v6-statgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.v6-stat{border:1px solid #E0D4C2;background:#FFFDF8;border-radius:24px;padding:14px}.v6-stat small{display:block;color:#766E60;font-size:12px}.v6-stat strong{display:block;margin-top:4px;font-size:27px;letter-spacing:-.05em}.v6-tabs{display:grid;gap:10px;margin-top:20px}.v6-tab{border:1px solid #E0D4C2;background:#FFFDF8;color:#766E60;border-radius:24px;padding:13px 14px;display:flex;justify-content:space-between;align-items:center;font-weight:800;cursor:pointer}.v6-tab.active{background:#17130E;color:white;border-color:#17130E}.v6-pill{display:inline-flex;align-items:center;gap:7px;border-radius:999px;padding:8px 13px;font-size:12px;font-weight:900}.green{background:#E6F0EA;color:#1F5A43}.gold{background:#F2E7C6;color:#8A6E2A}.red{background:#F4E1DE;color:#A84A3F}.blue{background:#E8EDF8;color:#4D6EB7}.dark{background:#17130E;color:white}.v6-header{display:flex;justify-content:space-between;gap:20px;align-items:flex-end;margin-bottom:24px}.v6-h1{font-size:clamp(40px,5vw,74px);line-height:.9;letter-spacing:-.07em;margin:0;font-weight:900;max-width:1050px}.v6-sub{font-size:15px;line-height:1.7;color:#766E60;max-width:820px;margin-top:16px}.v6-grid{display:grid;gap:20px}.cols2{grid-template-columns:1.1fr .9fr}.cols3{grid-template-columns:repeat(3,1fr)}.cols4{grid-template-columns:repeat(4,1fr)}.v6-hero{padding:0;overflow:hidden}.v6-heroTop{background:#17130E;color:white;padding:34px;position:relative}.v6-heroTop:before{content:"";position:absolute;right:-100px;top:-100px;width:320px;height:320px;border-radius:999px;background:#1F5A43;filter:blur(60px);opacity:.6}.v6-heroTop>*{position:relative}.v6-hero h2{font-size:clamp(36px,4vw,64px);line-height:.94;letter-spacing:-.06em;margin:18px 0 0;font-weight:900;max-width:840px}.v6-facts{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:28px}.v6-fact{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.1);border-radius:24px;padding:16px}.v6-fact small{display:block;color:rgba(255,255,255,.55);font-weight:900;letter-spacing:.16em;text-transform:uppercase}.v6-fact strong{display:block;margin-top:8px;color:rgba(255,255,255,.9);line-height:1.45}.v6-btn{border:0;border-radius:18px;background:#17130E;color:white;font-weight:900;padding:12px 16px;cursor:pointer}.v6-btn.green{background:#1F5A43}.v6-btn.gold{background:#B89142}.v6-btn.ghost{background:white;color:#17130E;border:1px solid #E0D4C2}.v6-list{display:grid;gap:12px}.v6-row{border:1px solid #E0D4C2;background:white;border-radius:24px;padding:16px}.v6-rowHead{display:flex;justify-content:space-between;align-items:flex-start;gap:14px}.v6-muted{color:#766E60}.v6-small{font-size:12px;line-height:1.55}.v6-input{border:1px solid #E0D4C2;background:white;border-radius:16px;padding:10px 12px;font:inherit}.v6-progress{height:9px;border-radius:999px;background:#EFE6D8;overflow:hidden}.v6-progress span{display:block;height:100%;border-radius:999px;background:#1F5A43}.v6-mobile{display:none}@media(max-width:980px){.v6-wrap{display:block}.v6-side{position:sticky;top:0;z-index:20;border-right:0;border-bottom:1px solid #E0D4C2;padding:15px}.v6-persona,.v6-sideNote,.v6-tabs{display:none}.v6-main{padding:18px 14px 92px}.v6-mobile{display:flex;position:fixed;z-index:40;left:0;right:0;bottom:0;background:rgba(255,253,248,.94);backdrop-filter:blur(22px);border-top:1px solid #E0D4C2;padding:8px 6px 18px}.v6-mobile button{flex:1;border:0;background:transparent;color:#766E60;font-size:10px;font-weight:900;display:grid;gap:4px;place-items:center}.v6-mobile button.active{color:#17130E}.v6-header{display:block}.cols2,.cols3,.cols4,.v6-facts{grid-template-columns:1fr}.v6-h1{font-size:42px}.v6-hero h2{font-size:38px}.v6-card{border-radius:26px;padding:18px}.v6-heroTop{padding:24px}}
`;

function riskTone(risk: Risk) {
  if (risk === "optimal") return "green";
  if (risk === "watch") return "gold";
  if (risk === "review") return "blue";
  return "red";
}

function tier(score: number) {
  if (score >= 90) return "Longevity";
  if (score >= 75) return "Resilient";
  if (score >= 58) return "Active";
  return "Starter";
}

function computeRewardTotal(rows: RewardRow[], status: RewardRow["status"]) {
  return rows.filter((r) => r.status === status).reduce((sum, row) => sum + row.amount, 0);
}

export function V6PreviewApp() {
  const [personaId, setPersonaId] = useState<PersonaId>("mohammed");
  const [tab, setTab] = useState<TabId>("command");
  const [completed, setCompleted] = useState(3);
  const [scoreBoost, setScoreBoost] = useState(0);
  const [selectedMarker, setSelectedMarker] = useState<string | null>(null);
  const [rewards, setRewards] = useState<RewardRow[]>([
    { id: "r1", date: "Yesterday", action: "Zone 2 session", sponsor: "Employer wellness", amount: 12, status: "approved", evidence: "Wearable HR zone verified", privacy: "No raw biomarkers shared" },
    { id: "r2", date: "3 days ago", action: "Baseline lab upload", sponsor: "Clinical pilot", amount: 20, status: "approved", evidence: "Manual report review", privacy: "Clinical team only" },
    { id: "r3", date: "Today", action: "Post-meal walk", sponsor: "Pilot reward pool", amount: 6, status: "pending", evidence: "Phone movement signal pending", privacy: "Action completion only" },
  ]);
  const [reviews, setReviews] = useState<ReviewItem[]>([
    { id: "q1", title: "Vitamin D protocol review", reason: "Below-target marker; supplement dose must not be automated.", status: "pending" },
    { id: "q2", title: "ApoB prevention plan", reason: "Lifestyle plan is safe; medication escalation requires clinician review.", status: "pending" },
  ]);
  const [messages, setMessages] = useState([
    { role: "assistant", text: "I am Dr. Nour in V6 preview mode. I can explain markers, actions, and review boundaries. I do not diagnose or prescribe." },
  ]);
  const [input, setInput] = useState("");

  const p = personas[personaId];
  const score = Math.min(100, p.score + scoreBoost);
  const topMarker = p.biomarkers.find((m) => m.risk !== "optimal") ?? p.biomarkers[0];
  const selected = p.biomarkers.find((m) => m.id === selectedMarker) ?? topMarker;
  const approved = computeRewardTotal(rewards, "approved");
  const pending = computeRewardTotal(rewards, "pending") + computeRewardTotal(rewards, "manual_review");
  const readiness = useMemo(() => [
    { label: "Citizen MVP clarity", value: 86, note: "One daily action, score, reward, care boundary" },
    { label: "Clinical safety", value: 74, note: "HITL queue present; red-flag routing still mock" },
    { label: "Reward auditability", value: 78, note: "Ledger + privacy fields present; fraud scoring next" },
    { label: "Pilot readiness", value: 62, note: "Needs backend, consent, physician dashboard" },
  ], []);

  function completeAction() {
    setCompleted((v) => v + 1);
    setScoreBoost((v) => Math.min(18, v + 1));
    setRewards((rows) => [
      { id: `r-${Date.now()}`, date: "Now", action: selected.action, sponsor: "Pilot reward pool", amount: selected.risk === "review" ? 4 : 6, status: "pending", evidence: "Preview verification pending", privacy: "Action only; no raw lab value" },
      ...rows,
    ]);
  }

  function approveReward(id: string) {
    setRewards((rows) => rows.map((r) => r.id === id ? { ...r, status: "approved", evidence: "Approved in V6 preview" } : r));
  }

  function decideReview(id: string, status: ReviewItem["status"]) {
    setReviews((items) => items.map((i) => i.id === id ? { ...i, status } : i));
  }

  function simulateReport() {
    setRewards((rows) => [
      { id: `r-${Date.now()}`, date: "Now", action: "Report analysis simulated", sponsor: "Clinical pilot", amount: 15, status: "manual_review", evidence: "OCR/extraction mock, physician review required", privacy: "Clinical team only" },
      ...rows,
    ]);
    setReviews((items) => [
      { id: `q-${Date.now()}`, title: `${selected.label} review`, reason: `${selected.label} is ${selected.value} ${selected.unit}. ${selected.reason}`, status: "pending" },
      ...items,
    ]);
  }

  function answer(q: string) {
    const text = q.toLowerCase();
    if (/(chest|pain|breath|faint|stroke|suicide|self-harm)/.test(text)) return "This may be urgent. I should not coach through severe symptoms. Please seek immediate medical care or local emergency support now.";
    if (text.includes("reward")) return `Approved rewards are AED ${approved}; pending/manual-review rewards are AED ${pending}. Partners see reward eligibility, not raw biomarkers.`;
    if (text.includes("doctor") || text.includes("review")) return `The review queue has ${reviews.filter((r) => r.status === "pending").length} pending items. V6 makes the physician boundary visible instead of hiding it in chat.`;
    if (text.includes("marker") || text.includes("biomarker") || text.includes(selected.label.toLowerCase())) return `${selected.label} is ${selected.value} ${selected.unit}. Status: ${selected.risk}. Safe next action: ${selected.action}. ${selected.risk === "review" ? "This should route to physician review before supplements, prescriptions, or clinical orders." : "This can remain lifestyle-first coaching."}`;
    return `For ${p.name}, the next best action is: ${selected.action}. It supports ${selected.label} direction and can create a verified reward row.`;
  }

  function send(text = input) {
    const clean = text.trim();
    if (!clean) return;
    setMessages((prev) => [...prev, { role: "user", text: clean }, { role: "assistant", text: answer(clean) }]);
    setInput("");
  }

  const tabs: { id: TabId; label: string; icon: string }[] = [
    { id: "command", label: "Command", icon: "◉" },
    { id: "citizen", label: "Citizen", icon: "✓" },
    { id: "clinical", label: "Clinical", icon: "✚" },
    { id: "rewards", label: "Rewards", icon: "▤" },
    { id: "care", label: "Care", icon: "●" },
  ];

  return (
    <div className="v6-root">
      <style>{v6Css}</style>
      <div className="v6-wrap">
        <aside className="v6-side">
          <div className="v6-brand"><div className="v6-logo">◉</div><div><div className="v6-kicker">Longevity Kit</div><div className="v6-brand-title">V6 Preview Build</div></div></div>
          <div className="v6-card v6-persona">
            <div className="v6-rowHead"><div><div className="v6-muted v6-small">Active pilot persona</div><h2 style={{ margin: "6px 0 0", fontSize: 26 }}>{p.name}, {p.age}</h2><div className="v6-muted v6-small">{p.role}</div></div><span className="v6-pill green">{tier(score)}</span></div>
            <div className="v6-statgrid" style={{ marginTop: 16 }}><Stat label="Score" value={`${score}/100`} /><Stat label="Approved" value={`AED ${approved}`} /></div>
            <div style={{ marginTop: 16 }}><div className="v6-rowHead v6-small"><span>{completed}/7 weekly actions</span><b>{p.language}</b></div><div className="v6-progress" style={{ marginTop: 8 }}><span style={{ width: `${Math.min(100, completed / 7 * 100)}%` }} /></div></div>
          </div>
          <div className="v6-statgrid" style={{ marginTop: 12 }}>{(Object.keys(personas) as PersonaId[]).map((id) => <button key={id} onClick={() => { setPersonaId(id); setSelectedMarker(null); }} className={`v6-btn ${personaId === id ? "green" : "ghost"}`}>{personas[id].name}</button>)}</div>
          <nav className="v6-tabs">{tabs.map((t) => <button key={t.id} onClick={() => setTab(t.id)} className={`v6-tab ${tab === t.id ? "active" : ""}`}><span>{t.icon} {t.label}</span><span>›</span></button>)}</nav>
          <div className="v6-card v6-sideNote" style={{ marginTop: 20 }}><b>What V6 is building</b><p className="v6-small v6-muted">A preview-ready pilot demo: command center, citizen action loop, clinical review, privacy-preserving rewards, and Dr. Nour safety boundaries.</p></div>
        </aside>
        <main className="v6-main">
          {tab === "command" && <Command readiness={readiness} p={p} score={score} selected={selected} completeAction={completeAction} simulateReport={simulateReport} />}
          {tab === "citizen" && <Citizen p={p} selected={selected} setSelectedMarker={setSelectedMarker} completeAction={completeAction} completed={completed} />}
          {tab === "clinical" && <Clinical p={p} selected={selected} setSelectedMarker={setSelectedMarker} reviews={reviews} decideReview={decideReview} simulateReport={simulateReport} />}
          {tab === "rewards" && <Rewards rows={rewards} approveReward={approveReward} approved={approved} pending={pending} />}
          {tab === "care" && <Care messages={messages} send={send} input={input} setInput={setInput} reviews={reviews} selected={selected} />}
        </main>
      </div>
      <div className="v6-mobile">{tabs.map((t) => <button key={t.id} onClick={() => setTab(t.id)} className={tab === t.id ? "active" : ""}><span>{t.icon}</span><span>{t.label}</span></button>)}</div>
    </div>
  );
}

function Header({ eyebrow, title, sub, badge }: { eyebrow: string; title: string; sub: string; badge?: React.ReactNode }) {
  return <div className="v6-header"><div><div className="v6-kicker">{eyebrow}</div><h1 className="v6-h1">{title}</h1><p className="v6-sub">{sub}</p></div>{badge}</div>;
}
function Pill({ children, tone = "green" }: { children: React.ReactNode; tone?: "green" | "gold" | "red" | "blue" | "dark" }) { return <span className={`v6-pill ${tone}`}>{children}</span>; }
function Stat({ label, value, note }: { label: string; value: React.ReactNode; note?: string }) { return <div className="v6-stat"><small>{label}</small><strong>{value}</strong>{note && <p className="v6-small v6-muted" style={{ margin: "8px 0 0" }}>{note}</p>}</div>; }
function Fact({ label, value }: { label: string; value: React.ReactNode }) { return <div className="v6-fact"><small>{label}</small><strong>{value}</strong></div>; }
function Row({ children }: { children: React.ReactNode }) { return <div className="v6-row">{children}</div>; }

function Command({ readiness, p, score, selected, completeAction, simulateReport }: { readiness: { label: string; value: number; note: string }[]; p: typeof personas[PersonaId]; score: number; selected: Biomarker; completeAction: () => void; simulateReport: () => void }) {
  return <><Header eyebrow="V6 command center" title="Preview the product as a pilot, not just an app screen." sub="V6 is built to show M42, insurers, employers, or government partners the full loop: daily action, verification, clinical review, privacy-preserving rewards, and Dr. Nour boundaries." badge={<Pill tone="gold">Pilot preview mode</Pill>} />
    <div className="v6-grid cols2"><section className="v6-card v6-hero"><div className="v6-heroTop"><Pill tone="gold">Highest-impact action</Pill><h2>{selected.action}</h2><p style={{ color: "rgba(255,255,255,.72)", lineHeight: 1.7, fontSize: 17 }}>{selected.reason}</p><div className="v6-facts"><Fact label="Persona" value={`${p.name} · ${p.role}`} /><Fact label="Marker" value={`${selected.label}: ${selected.value} ${selected.unit}`} /><Fact label="Target" value={selected.target} /></div></div><div style={{ padding: 24, display: "flex", gap: 10, flexWrap: "wrap" }}><button className="v6-btn" onClick={completeAction}>Complete action</button><button className="v6-btn ghost" onClick={simulateReport}>Simulate report upload</button></div></section>
    <aside className="v6-grid"><div className="v6-card"><h2 style={{ marginTop: 0 }}>Readiness dashboard</h2><div className="v6-list">{readiness.map((r) => <div key={r.label}><div className="v6-rowHead v6-small"><b>{r.label}</b><b>{r.value}%</b></div><div className="v6-progress"><span style={{ width: `${r.value}%` }} /></div><p className="v6-small v6-muted">{r.note}</p></div>)}</div></div><div className="v6-card"><h2 style={{ marginTop: 0 }}>V6 scope</h2><div className="v6-list"><Row><b>1. Pilot command center</b><p className="v6-small v6-muted">A single view for decision-makers.</p></Row><Row><b>2. Functional action loop</b><p className="v6-small v6-muted">Action → verification → reward → review.</p></Row><Row><b>3. Safer clinical UX</b><p className="v6-small v6-muted">Physician boundaries visible by design.</p></Row></div></div></aside></div></>;
}

function Citizen({ p, selected, setSelectedMarker, completeAction, completed }: { p: typeof personas[PersonaId]; selected: Biomarker; setSelectedMarker: (id: string) => void; completeAction: () => void; completed: number }) {
  return <><Header eyebrow="Citizen experience" title="One clear action, with biomarkers hidden until needed." sub="This is the normal-user version: no complex dashboard first, just today’s action, why it matters, and what reward can be earned." badge={<Pill>Citizen mode</Pill>} />
    <div className="v6-grid cols2"><section className="v6-card v6-hero"><div className="v6-heroTop"><Pill tone={riskTone(selected.risk)}>{selected.risk}</Pill><h2>{selected.action}</h2><p style={{ color: "rgba(255,255,255,.72)", lineHeight: 1.7, fontSize: 17 }}>Supports {selected.label} direction. {selected.reason}</p><div className="v6-facts"><Fact label="Time" value="10–20 minutes" /><Fact label="Reward" value="AED 4–8 pending verification" /><Fact label="Privacy" value="Partner sees action, not lab result" /></div></div><div style={{ padding: 24 }}><button className="v6-btn green" onClick={completeAction}>Mark complete and create reward</button></div></section><aside className="v6-grid"><div className="v6-card"><h2 style={{ marginTop: 0 }}>Choose focus marker</h2><div className="v6-list">{p.biomarkers.map((m) => <button key={m.id} onClick={() => setSelectedMarker(m.id)} className="v6-tab" style={{ background: selected.id === m.id ? "#17130E" : "white", color: selected.id === m.id ? "white" : "#17130E" }}><span>{m.label}</span><Pill tone={riskTone(m.risk)}>{m.value} {m.unit}</Pill></button>)}</div></div><div className="v6-card"><h2 style={{ marginTop: 0 }}>Weekly progress</h2><div className="v6-progress"><span style={{ width: `${Math.min(100, completed / 7 * 100)}%` }} /></div><p className="v6-small v6-muted">{completed}/7 verified actions completed. Rewards are effort-weighted so users are not punished for genetics, age, or chronic disease.</p></div></aside></div></>;
}

function Clinical({ p, selected, setSelectedMarker, reviews, decideReview, simulateReport }: { p: typeof personas[PersonaId]; selected: Biomarker; setSelectedMarker: (id: string) => void; reviews: ReviewItem[]; decideReview: (id: string, status: ReviewItem["status"]) => void; simulateReport: () => void }) {
  return <><Header eyebrow="Clinical layer" title="Clinical complexity exists, but behind a reviewable layer." sub="V6 makes the physician workflow visible: biomarker interpretation, review triggers, report analysis, and approve/modify/decline lifecycle." badge={<button className="v6-btn" onClick={simulateReport}>Simulate report</button>} />
    <div className="v6-grid cols2"><section className="v6-card"><h2 style={{ marginTop: 0 }}>Biomarker review</h2><div className="v6-list">{p.biomarkers.map((m) => <Row key={m.id}><div className="v6-rowHead"><div><b>{m.label}</b><p className="v6-small v6-muted">{m.reason}</p></div><Pill tone={riskTone(m.risk)}>{m.value} {m.unit}</Pill></div><button className="v6-btn ghost" style={{ marginTop: 10 }} onClick={() => setSelectedMarker(m.id)}>{selected.id === m.id ? "Selected" : "Review this marker"}</button></Row>)}</div></section><aside className="v6-card"><h2 style={{ marginTop: 0 }}>Physician queue</h2><div className="v6-list">{reviews.map((r) => <Row key={r.id}><div className="v6-rowHead"><div><b>{r.title}</b><p className="v6-small v6-muted">{r.reason}</p></div><Pill tone={r.status === "approved" ? "green" : r.status === "declined" ? "red" : r.status === "modified" ? "blue" : "gold"}>{r.status}</Pill></div>{r.status === "pending" && <div style={{ display: "flex", gap: 8, marginTop: 12 }}><button className="v6-btn green" onClick={() => decideReview(r.id, "approved")}>Approve</button><button className="v6-btn ghost" onClick={() => decideReview(r.id, "modified")}>Modify</button><button className="v6-btn" style={{ background: "#A84A3F" }} onClick={() => decideReview(r.id, "declined")}>Decline</button></div>}</Row>)}</div></aside></div></>;
}

function Rewards({ rows, approveReward, approved, pending }: { rows: RewardRow[]; approveReward: (id: string) => void; approved: number; pending: number }) {
  return <><Header eyebrow="Reward infrastructure" title="Rewards are now ledger-first, sponsor-aware, and privacy-preserving." sub="V6 shows not just points, but who funds the reward, what evidence verifies it, and what data is shared." badge={<Pill tone="gold">AED {approved} approved</Pill>} />
    <div className="v6-grid cols4"><Stat label="Approved" value={`AED ${approved}`} note="Ready for wallet posting" /><Stat label="Pending" value={`AED ${pending}`} note="Verification/manual review" /><Stat label="Rows" value={rows.length} note="Audit trail items" /><Stat label="Data sharing" value="Minimal" note="No raw lab data to partners" /></div><div className="v6-card" style={{ marginTop: 20 }}><h2 style={{ marginTop: 0 }}>Reward ledger</h2><div className="v6-list">{rows.map((r) => <Row key={r.id}><div className="v6-rowHead"><div><b>{r.action}</b><p className="v6-small v6-muted">{r.date} · {r.sponsor} · {r.evidence}</p></div><Pill tone={r.status === "approved" ? "green" : r.status === "manual_review" ? "blue" : "gold"}>AED {r.amount} · {r.status}</Pill></div><p className="v6-small v6-muted">Privacy: {r.privacy}</p>{r.status !== "approved" && <button className="v6-btn green" onClick={() => approveReward(r.id)}>Approve reward</button>}</Row>)}</div></div></>;
}

function Care({ messages, send, input, setInput, reviews, selected }: { messages: { role: string; text: string }[]; send: (text?: string) => void; input: string; setInput: (v: string) => void; reviews: ReviewItem[]; selected: Biomarker }) {
  return <><Header eyebrow="Dr. Nour / Care" title="Context-aware coaching with hard clinical boundaries." sub="V6 preview chat knows the selected marker, reward status, and physician queue. It routes urgent symptoms away from coaching." badge={<Pill>Safety-bounded</Pill>} />
    <div className="v6-grid cols2"><section className="v6-card" style={{ minHeight: 640, display: "flex", flexDirection: "column", padding: 0, overflow: "hidden" }}><div style={{ padding: 18, borderBottom: "1px solid #E0D4C2" }}><b>Dr. Nour</b><p className="v6-small v6-muted">Selected context: {selected.label}</p></div><div style={{ flex: 1, padding: 18, display: "grid", gap: 12, alignContent: "start", overflow: "auto" }}>{messages.map((m, i) => <div key={i} style={{ justifySelf: m.role === "user" ? "end" : "start", maxWidth: "86%", borderRadius: 24, padding: "14px 16px", background: m.role === "user" ? "#17130E" : "#F6F0E6", color: m.role === "user" ? "white" : "#17130E", border: m.role === "user" ? 0 : "1px solid #E0D4C2", fontSize: 13, lineHeight: 1.6 }}>{m.text}</div>)}</div><div style={{ padding: 16, borderTop: "1px solid #E0D4C2" }}><div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>{["Explain marker", "What reward is pending?", "Need doctor review?", "I have chest pain"].map((q) => <button key={q} className="v6-btn ghost" onClick={() => send(q)}>{q}</button>)}</div><div style={{ display: "flex", gap: 10 }}><input className="v6-input" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") send(); }} style={{ flex: 1 }} placeholder="Ask Dr. Nour..." /><button className="v6-btn green" onClick={() => send()}>Send</button></div></div></section><aside className="v6-grid"><div className="v6-card"><h2 style={{ marginTop: 0 }}>Care boundary</h2><div className="v6-list"><Row><b>Can do</b><p className="v6-small v6-muted">Explain markers, suggest lifestyle actions, prepare physician questions.</p></Row><Row><b>Must review</b><p className="v6-small v6-muted">Supplements, medication, clinical orders, thyroid/ferritin patterns, abnormal results.</p></Row><Row><b>Urgent routing</b><p className="v6-small v6-muted">Chest pain, breathing difficulty, stroke signs, fainting, self-harm language.</p></Row></div></div><div className="v6-card"><h2 style={{ marginTop: 0 }}>Pending reviews</h2><p className="v6-small v6-muted">{reviews.filter((r) => r.status === "pending").length} pending physician queue items.</p></div></aside></div></>;
}
