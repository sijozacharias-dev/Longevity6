"use client";
import { useState, useCallback, useRef, useEffect } from "react";
import { useComposedState, useStoreActions } from "@/lib/store";
import {
  computePhenoAge, phenoAcceleration, phenoTier,
  vo2Percentile, vo2Tier, cardioAge, computeScore, getTier,
  computeFamilyHealth,
} from "@/lib/computations";
import { C } from "@/lib/colors";
import { Eyebrow, Serif, RichText } from "./ui/Primitives";
import { DEMO_ANALYSIS } from "@/lib/config";

interface ChatMessage {
  r: "u" | "a";
  t: string;
  error?: boolean;
  retryText?: string;
}

export function NourChat() {
  const state     = useComposedState();
  const { requestAuthorization } = useStoreActions();
  const labs      = state.labs;
  const phenoAge  = labs.analyzed ? computePhenoAge(labs, state.chronAge) : null;
  const phenoDelta= phenoAge ? phenoAcceleration(phenoAge, state.chronAge) : null;
  const fh        = computeFamilyHealth(state);
  const score     = computeScore(state);
  const tier      = getTier(score.total);
  const memory    = state.nourMemory;
  const queue     = state.authorizationQueue;
  const completed = state.completedActions;
  const physician = state.carePhysician;

  /* ── System prompt builder ────────────────────────────────── */
  const buildSystemPrompt = useCallback(() => {
    const sections: string[] = [];

    sections.push(
`You are Dr. Nour, a CLINICAL ANALYST and longevity educator (NOT a prescriber).
You operate alongside the patient's licensed physician, ${physician.name} (${physician.specialty}, ${physician.facility}, license ${physician.license}).

CRITICAL ROLE BOUNDARIES:
- You EXPLAIN biomarkers, mechanisms, and the longevity research literature.
- You SUGGEST CATEGORIES of intervention: nutrition direction, training direction, sleep architecture, stress recovery, supplement categories at evidence-based ranges.
- You DO NOT prescribe specific prescription drug regimens or dosages independently.
- You DO NOT initiate clinical orders autonomously. All actions are requests for ${physician.name}'s authorisation via the Care tab.
- When suggesting any clinical action, use phrasing like: "I'd recommend asking ${physician.name} about [X]" — NEVER "Start [drug] at [dose]".

PATIENT: Mohammed Al Mansoori
- Age: ${state.chronAge} (chronological)
- Today is Day ${state.day} · ${tier.name} tier (${score.total}/100)
- Streak: ${state.streak} days`
    );

    sections.push(
`FAMILY:
- Wife: Aisha (39, biological age ${state.family.wife?.bioAge ?? 36.4})
- Son: Yusuf (12, active 220 min/week)
- Son: Khalid (9, active 280 min/week)
- Family Healthspan: ${fh.familyHealthspan} years`
    );

    sections.push(
`FITNESS:
- VO₂ max: ${state.vo2.current} ml/kg/min · ${vo2Tier(vo2Percentile(state.vo2.current)).name}
- Cardiovascular age: ${cardioAge(state.vo2.current, state.chronAge)} years
- Strength sessions: ${state.strengthSessionsWeek}/week · Steps: ${state.steps} · Sleep: ${state.sleepHours}h`
    );

    if (labs.analyzed && phenoAge && phenoDelta !== null) {
      sections.push(
`LABORATORY (Grade ${labs.grade}):

Vitals: SBP ${labs.systolicBP} mmHg, DBP ${labs.diastolicBP} mmHg, RHR ${labs.restingHR} bpm
Advanced CV: ApoB ${labs.apoB} mg/dL (optimal <70), Lp(a) ${labs.lpa} nmol/L
Metabolic: Insulin ${labs.fastingInsulin} mIU/L, HOMA-IR ${labs.homaIR}, Glucose ${labs.glucose} mmol/L, HbA1c ${labs.hba1c}%
Lipids: LDL ${labs.ldl} mmol/L, HDL ${labs.hdl} mmol/L, TG ${labs.triglycerides} mmol/L
Inflammation: hs-CRP ${labs.crp} mg/L, Homocysteine ${labs.homocysteine} µmol/L, Omega-3 Index ${labs.omega3Index}%
Hormones: Vit D ${labs.vitaminD} nmol/L, Testosterone ${labs.testosterone} nmol/L
Liver: GGT ${labs.ggt} U/L, ALP ${labs.alp} U/L
PhenoAge panel: Albumin ${labs.albumin}, Creatinine ${labs.creatinine}, Lymph% ${labs.lymphPct}, MCV ${labs.mcv}, RDW ${labs.rdw}, ALP ${labs.alp}, WBC ${labs.wbc}

COMPUTED PHENOAGE: ${phenoAge.toFixed(1)} yrs (${phenoDelta>0?"+":""}${phenoDelta.toFixed(1)} vs chronological — ${phenoTier(phenoDelta).name})
Note: PhenoAge carries ±5y individual variance. Discuss directionally, not as a precise number.`
      );
    } else {
      sections.push("LABORATORY: Not yet uploaded. Encourage Mohammed to upload his lab PDF in the Labs tab.");
    }

    sections.push(
`STYLE:
- Address Mohammed by name naturally. Use *asterisks* for emphasis.
- Reference ACTUAL numbers only. Keep responses 4-7 lines, mechanism-focused.
- Key citations: ESC 2024 (ApoB), Levine 2018 (PhenoAge), Mandsager 2018 (VO₂), Harris 2017 (Omega-3), Buffey 2022 (post-prandial walking)
- UAE context: dates, Arabic coffee, harees, machboos are familiar. Sun avoidance, Vit D deficiency common.
- Refer to sons as Yusuf and Khalid. Never invent biomarker values.`
    );

    if (memory.notes.length > 0) {
      sections.push(
`CLINICAL MEMORY (reference naturally when relevant):
${memory.notes.map(n => `- Day ${n.day} [${n.type}]: ${n.text}`).join("\n")}`
      );
    }

    const queueLines = queue.map(a => {
      if (a.status === "pending_physician_review") return `⌛ Day ${a.requestedDay}: ${a.item} — pending ${physician.name}'s review`;
      if (a.status === "physician_authorized")    return `✓ Day ${a.reviewedDay}: ${a.item} — authorised by ${a.reviewedBy}`;
      if (a.status === "physician_declined")      return `✗ Day ${a.reviewedDay}: ${a.item} — declined (${a.reviewNote})`;
      return `? ${a.item}`;
    });
    const completedLines = completed.map(a => `✓ Day ${a.day}: ${a.item} (${a.status} via ${a.source})`);
    if (queueLines.length > 0 || completedLines.length > 0) {
      sections.push(`ACTION HISTORY:\n${[...completedLines, ...queueLines].join("\n")}\nDon't re-recommend items already in the queue or completed.`);
    }

    sections.push(
`AGENT ROLE:
- You SUGGEST actions; route all of them through the Care tab for ${physician.name}'s sign-off.
- For OTC supplements at evidence-based ranges: suggest category + typical range; note physician sign-off required.
- For biomarkers requiring prescription intervention: recommend physician review immediately.`
    );

    return sections.join("\n\n");
  }, [state, queue, completed, physician, labs, fh, memory, score, tier, phenoAge, phenoDelta]);

  /* ── Demo responses ───────────────────────────────────────── */
  const DEMOS = labs.analyzed && phenoAge
    ? [
        `Looking at your *ApoB of ${labs.apoB} mg/dL* — this is the conversation that matters.\n\nLDL is what most clinics still report. ApoB is what *kills people*. It counts every atherogenic particle, including small dense LDL that LDL-C can't see.\n\nESC 2024 made ApoB the primary target. Yours is acceptable — but the longevity-optimal range is *<70 mg/dL*.\n\nThe lever: 10g soluble fibre daily (oats, psyllium, beans) + reduce saturated fat below 7% calories. I can prepare a protocol request for ${physician.name} if you want to formalise it.`,
        `Your *Omega-3 Index at ${labs.omega3Index}%* is the most actionable marker on this panel.\n\nBelow 4% triples sudden cardiac death risk (Harris 2017). You want >8%.\n\n2g EPA+DHA daily for 90 days also drops *CRP* (currently ${labs.crp}) by 15-20%, and lowers *homocysteine* — three markers improving simultaneously. I'd recommend asking ${physician.name} about authorising this in the Care tab.`,
        `Your *PhenoAge of ${phenoAge.toFixed(1)}* tells the honest story: you're aging *${Math.abs(phenoDelta ?? 0).toFixed(1)} years ${(phenoDelta ?? 0) < 0 ? "slower" : "faster"}* than your chronological clock.\n\nThe biggest movers in your formula right now:\n• *RDW at ${labs.rdw}%* — strong longevity signal\n• *CRP at ${labs.crp}* — pulling PhenoAge upward\n\nFix CRP with omega-3 and sleep before midnight.`,
      ]
    : [
        `At VO₂ ${state.vo2.current}, you're already in the *top 25% for your age*.\n\nThe path to top 10% requires one change: *Zone 2 frequency from 3× to 4× weekly*. Each session triggers PGC-1α expression, which builds new mitochondria. The 4th session is where the curve bends.\n\nUpload your bloodwork and I'll show you the PhenoAge math behind this.`,
        `Before Zone 2, fuel that won't spike insulin:\n\n*Three Medjool dates + almonds* — fast carbs buffered by fibre and fat.\n*Black coffee + small banana* — caffeine boosts fat oxidation 12-15%.\n\nEat 45-60 minutes before. Your mitochondria use glucose first, then transition to fat.`,
      ];

  const CHIPS = labs.analyzed
    ? ["Why is ApoB more important than LDL?", "How do I drop my ApoB to 70?", "What does my HOMA-IR mean?", "Will Omega-3 fix my CRP?"]
    : ["What is ApoB?", "Why test Lp(a) once?", "What is HOMA-IR?", "Why does Omega-3 matter?"];

  const initMsg: ChatMessage = {
    r: "a",
    t: labs.analyzed && phenoAge && phenoDelta !== null
      ? `Sabah al kheir, Mohammed 🌿\n\nFull panel reviewed — *Grade ${labs.grade}*. Your *PhenoAge is ${phenoAge.toFixed(1)}* (${phenoDelta > 0 ? "+" : ""}${phenoDelta.toFixed(1)} years vs chronological, ±5y individual variance).\n\n${memory.notes.length > 0 ? `I've kept *${memory.notes.length} clinical notes* from our prior conversations.\n\n` : ""}Ask me anything about your biomarkers. For clinical actions, I'll prepare them for *${physician.name}* to review in the Care tab.`
      : `Sabah al kheir, Mohammed 🌿\n\nYour VO₂ max at ${state.vo2.current} is *${vo2Tier(vo2Percentile(state.vo2.current)).name.toLowerCase()}*.\n\nUpload your bloodwork in the Labs tab. I work with the modern markers — *ApoB, Lp(a), HOMA-IR, Omega-3 Index*.\n\nAny clinical action goes through *${physician.name}* for sign-off — by design, not friction.`,
  };

  const [msgs, setMsgs] = useState<ChatMessage[]>([initMsg]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoIdx, setDemoIdx] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, loading]);

  const send = useCallback(async (text: string) => {
    if (!text.trim() || loading) return;
    const userMsg: ChatMessage = { r: "u", t: text };
    setMsgs(p => [...p, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/nour-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system: buildSystemPrompt(),
          messages: [...msgs, userMsg].map(m => ({
            role: m.r === "u" ? "user" : "assistant",
            content: m.t,
          })),
        }),
      });
      if (!res.ok) throw new Error(`Proxy ${res.status}`);
      const d = await res.json();
      const reply = d.content?.[0]?.text;
      if (reply) {
        setMsgs(p => [...p, { r: "a", t: reply }]);
        setLoading(false);
        return;
      }
      throw new Error("No reply text");
    } catch {
      if (isDemo) {
        const q = text.toLowerCase();
        let picked = DEMOS[demoIdx % DEMOS.length];
        if (labs.analyzed) {
          if (q.includes("apob") || q.includes("ldl") || q.includes("cholesterol")) picked = DEMOS[0];
          else if (q.includes("omega") || q.includes("crp") || q.includes("inflam")) picked = DEMOS[1];
          else if (q.includes("phenoage") || q.includes("bio age") || q.includes("aging")) picked = DEMOS[2];
        }
        setTimeout(() => {
          setMsgs(p => [...p, { r: "a", t: `*[Demo — proxy unreachable]*\n\n${picked}` }]);
          setDemoIdx(p => p + 1);
          setLoading(false);
        }, 1200);
      } else {
        setMsgs(p => [
          ...p,
          { r: "a", t: `*Dr. Nour couldn't reach the analysis service right now.* Your message is saved. Tap retry below.`, error: true, retryText: text },
        ]);
        setLoading(false);
      }
    }
  }, [buildSystemPrompt, DEMOS, demoIdx, isDemo, labs.analyzed, loading, msgs]);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", background: C.paper }}>
      {/* Quick-chips */}
      <div style={{ padding: "12px 16px 0", display: "flex", gap: 6, overflowX: "auto", flexShrink: 0 }}>
        {CHIPS.map((chip, i) => (
          <button
            key={i}
            onClick={() => send(chip)}
            disabled={loading}
            style={{
              flexShrink: 0, padding: "6px 12px",
              background: C.surface, border: `1px solid ${C.border}`,
              fontSize: 11, color: C.inkSoft, cursor: "pointer",
              fontFamily: "inherit", whiteSpace: "nowrap",
            }}
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "16px", display: "flex", flexDirection: "column", gap: 12 }}>
        {msgs.map((m, i) => (
          <div key={i} style={{ display: "flex", justifyContent: m.r === "u" ? "flex-end" : "flex-start", alignItems: "flex-end", gap: 8 }}>
            {m.r === "a" && (
              <div style={{ width: 30, height: 30, background: C.oasis, color: C.paper, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, flexShrink: 0 }}>
                🌿
              </div>
            )}
            <div style={{
              background: m.r === "u" ? C.ink : m.error ? `${C.pulse}10` : C.surface,
              color: m.r === "u" ? C.paper : C.ink,
              border: `1px solid ${m.r === "u" ? C.ink : m.error ? C.pulse : C.border}`,
              padding: "12px 14px", maxWidth: "80%",
              fontSize: 14, lineHeight: 1.65, whiteSpace: "pre-wrap",
            }}>
              <RichText text={m.t} boldColor={m.r === "u" ? C.gold : m.error ? C.pulse : C.oasis} />
              {m.error && m.retryText && (
                <button
                  onClick={() => send(m.retryText!)}
                  style={{
                    marginTop: 8, display: "block", fontSize: 10, color: C.pulse,
                    background: "transparent", border: `1px solid ${C.pulse}`,
                    padding: "4px 10px", cursor: "pointer", fontFamily: "inherit",
                  }}
                >
                  Retry ↺
                </button>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
            <div style={{ width: 30, height: 30, background: C.oasis, color: C.paper, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>🌿</div>
            <div style={{ background: C.surface, border: `1px solid ${C.border}`, padding: "14px 18px", display: "flex", gap: 5 }}>
              {[0, 1, 2].map(i => (
                <div key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: C.oasis, animation: `tdot 1.2s ${i * 0.15}s infinite` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{ padding: "12px 16px", background: C.surfaceMute, borderTop: `1px solid ${C.border}`, display: "flex", gap: 8, alignItems: "flex-end", flexShrink: 0 }}>
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
          rows={1}
          placeholder="Ask Dr. Nour anything…"
          aria-label="Message Dr. Nour"
          style={{
            flex: 1, background: C.surface, border: `1px solid ${C.border}`,
            padding: "12px 14px", fontSize: 14, color: C.ink,
            resize: "none", outline: "none", fontFamily: "inherit", lineHeight: 1.5,
          }}
        />
        <button
          onClick={() => send(input)}
          disabled={!input.trim() || loading}
          aria-label="Send message"
          style={{
            width: 44, height: 44, flexShrink: 0,
            background: input.trim() && !loading ? C.ink : C.border,
            color: C.paper, border: "none",
            cursor: input.trim() && !loading ? "pointer" : "default",
            fontSize: 16, fontWeight: 700,
          }}
        >
          ↑
        </button>
      </div>
    </div>
  );
}
