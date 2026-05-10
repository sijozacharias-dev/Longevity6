// @ts-nocheck
"use client";
import { useState, useRef } from "react";
import { useComposedState, useStoreActions } from "@/lib/store";
import { computePhenoAge, phenoAcceleration, phenoTier, computeLabScore, getStatus } from "@/lib/computations";
import { C, SC, SL } from "@/lib/colors";
import { BMS, DEMO_ANALYSIS, CONFIG } from "@/lib/config";
import { Eyebrow, Serif } from "./ui/Primitives";
import type { Labs } from "@/lib/types";

const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export function LabReport() {
  const state   = useComposedState();
  const actions = useStoreActions();
  const labs    = state.labs;

  const [view, setView]       = useState<"entry" | "results">(labs.analyzed ? "results" : "entry");
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const updateLab = (id: string, val: string) => {
    const num = parseFloat(val);
    if (isNaN(num)) return;
    actions.updateLabValue(id as keyof Labs, num);
  };

  const applyAnalysis = (data: Partial<Labs>, source: string, pdfName: string | null) => {
    actions.applyLabAnalysis(data, source, pdfName);
    setView("results");
    setLoading(false);
  };

  const buildSystemPrompt = () =>
    `You are Dr. Nour, a CLINICAL ANALYST and longevity educator (NOT a prescriber). Analyse ${state.name}'s labs (${state.chronAge}yo UAE male, VO2 ${state.vo2.current}).

CRITICAL ROLE BOUNDARIES:
- You EXPLAIN biomarker patterns and their physiological meaning.
- You SUGGEST CATEGORIES of intervention (nutrition direction, supplement categories, training direction).
- You DO NOT prescribe specific prescription drug regimens or dosages. For any prescription item, the 'action' field MUST be phrased as "Recommend physician review for..."
- OTC supplements at evidence-based ranges may be suggested by category, but orders route through physician authorisation.

Return ONLY valid JSON (no preamble, no markdown fences):
{
  "grade": "A|B+|B|B-|C+|C|C-|D",
  "summary": "2-sentence clinical analyst summary",
  "priorities": ["category + mechanism (not a specific drug)", "...", "..."],
  "markers": {
    "<markerId>": {
      "status": "optimal|borderline|concern",
      "insight": "Mechanism in 1-2 sentences",
      "action": "Lifestyle category OR 'Recommend physician review for...'"
    }
  },
  "protocol": "3-sentence direction, framed as suggestions pending physician review of any prescription items"
}`;

  const callProxy = async (body: Record<string, unknown>) => {
    const res = await fetch("/api/nour-analyse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, system: buildSystemPrompt() }),
    });
    if (!res.ok) throw new Error(`Proxy ${res.status}`);
    const d = await res.json();
    const text = d.content?.[0]?.text;
    if (!text) throw new Error("No response");
    return JSON.parse(text.replace(/```json|```/g, "").trim());
  };

  const analyseManual = async () => {
    setLoading(true);
    try {
      const labList = BMS
        .filter(b => typeof (labs as unknown as Record<string, unknown>)[b.id] === "number")
        .map(b => `${b.id}: ${(labs as unknown as Record<string, unknown>)[b.id]}`)
        .join(", ");
      const parsed = await callProxy({ type: "manual", labList });
      applyAnalysis(parsed, "manual", null);
    } catch {
      if (isDemo) {
        setTimeout(() => applyAnalysis({ ...DEMO_ANALYSIS, summary: `[Demo data — proxy unreachable] ${DEMO_ANALYSIS.summary}` }, "manual", null), 1800);
      } else {
        setLoading(false);
        alert("Dr. Nour couldn't reach the analysis service. Your lab values are saved. Please try again.");
      }
    }
  };

  const handlePDF = async (file: File) => {
    setLoading(true);
    try {
      const base64 = await new Promise<string>((res, rej) => {
        const r = new FileReader();
        r.onload = () => res((r.result as string).split(",")[1]);
        r.onerror = rej;
        r.readAsDataURL(file);
      });
      const parsed = await callProxy({ type: "pdf", base64, mediaType: "application/pdf" });
      applyAnalysis(parsed, "pdf", file.name);
    } catch {
      if (isDemo) {
        setTimeout(() => applyAnalysis({ ...DEMO_ANALYSIS, summary: `[Demo data — proxy unreachable] ${DEMO_ANALYSIS.summary}` }, "pdf", file.name), 2200);
      } else {
        setLoading(false);
        alert(`Dr. Nour couldn't process "${file.name}". Please try again, or enter values manually.`);
      }
    }
  };

  if (loading) return (
    <div style={{ padding: "60px 24px", textAlign: "center" }}>
      <div style={{ fontSize: 40, marginBottom: 16 }}>🌿</div>
      <Serif size={22} color={C.oasis} italic>Dr. Nour is reading your bloodwork…</Serif>
      <div style={{ fontSize: 12, color: C.inkMute, marginTop: 6 }}>Computing PhenoAge + ApoB risk from 22 markers</div>
      <div style={{ display: "flex", justifyContent: "center", gap: 6, marginTop: 20 }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{ width: 8, height: 8, borderRadius: "50%", background: C.oasis, animation: `tdot 1.2s ${i * 0.15}s infinite` }} />
        ))}
      </div>
    </div>
  );

  if (view === "results" && labs.analyzed) {
    const { grade, summary, priorities, markers, protocol } = labs;
    const pts = computeLabScore({ ...labs, analyzed: true });
    const phenoAge = computePhenoAge(labs, state.chronAge);
    const phenoDelta = phenoAcceleration(phenoAge, state.chronAge);
    const phenoT = phenoTier(phenoDelta);

    const GROUPS = [
      { key: "vitals",            label: "VITALS",                      color: C.pulse },
      { key: "advanced_cv",       label: "⚡ ADVANCED CARDIOVASCULAR",  color: C.pulse,    priority: true },
      { key: "advanced_metabolic",label: "⚡ METABOLIC FLEXIBILITY",    color: C.ochreDeep,priority: true },
      { key: "advanced_inflam",   label: "⚡ INFLAMMATION & METHYLATION",color: "#5B6FB8", priority: true },
      { key: "advanced_liver",    label: "⚡ LIVER FUNCTION",           color: C.gold,     priority: true },
      { key: "phenoage",          label: "🧬 PHENOAGE PANEL",           color: C.oasis },
      { key: "metabolic",         label: "METABOLIC",                   color: C.ochre },
      { key: "lipids",            label: "LIPIDS",                      color: C.ochreDeep },
      { key: "hormones",          label: "HORMONES & VITAMINS",         color: C.gold },
      { key: "inflammation",      label: "INFLAMMATION",                color: "#5B6FB8" },
    ];

    return (
      <div style={{ padding: "20px 24px 80px" }}>
        {/* Grade header */}
        <div style={{ padding: "20px", background: C.ink, marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <Eyebrow color={C.gold}>DR. NOUR ANALYSIS · CLINICAL ANALYST</Eyebrow>
              <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 14, color: C.inkLight, fontStyle: "italic", marginTop: 8, lineHeight: 1.5 }}>
                {summary}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 56, fontWeight: 600, color: C.gold, lineHeight: 1 }}>{grade}</div>
              <div style={{ fontSize: 9, color: C.inkLight, letterSpacing: 1.5, marginTop: 4 }}>LAB GRADE</div>
            </div>
          </div>
        </div>

        {/* PhenoAge */}
        <div style={{ padding: "16px 18px", background: `${C.oasis}12`, border: `1px solid ${C.oasis}30`, borderLeft: `3px solid ${C.oasis}`, marginBottom: 14 }}>
          <Eyebrow color={C.oasisLight}>🧬 LEVINE PHENOAGE (Aging 2018)</Eyebrow>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 8 }}>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 42, fontWeight: 600, color: phenoT.color, lineHeight: 1 }}>{phenoAge.toFixed(1)}</div>
            <div style={{ fontSize: 12, color: C.inkSoft }}>
              biological years<br />
              <span style={{ color: phenoDelta < 0 ? C.oasis : C.pulse }}>{phenoDelta > 0 ? "+" : ""}{phenoDelta.toFixed(1)} vs chronological</span>
            </div>
          </div>
          <div style={{ fontSize: 11, color: C.inkMute, fontStyle: "italic", marginTop: 6 }}>
            ±5y individual variance · direction more informative than exact number
          </div>
        </div>

        {/* Priorities */}
        {priorities && priorities.length > 0 && (
          <div style={{ padding: "16px 18px", background: C.surface, border: `1px solid ${C.border}`, marginBottom: 14 }}>
            <Eyebrow color={C.ochre}>TOP PRIORITIES · SUGGESTED DIRECTION</Eyebrow>
            <div style={{ marginTop: 10 }}>
              {priorities.map((p, i) => (
                <div key={i} style={{ display: "flex", gap: 10, padding: "6px 0", borderBottom: i < priorities.length - 1 ? `1px solid ${C.borderLight}` : "none", fontSize: 13, color: C.inkSoft, lineHeight: 1.5 }}>
                  <span style={{ fontSize: 16, color: C.ochre, flexShrink: 0, fontFamily: "'Cormorant Garamond', serif", fontWeight: 600 }}>{i + 1}.</span>
                  {p}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Biomarker groups */}
        {GROUPS.map(group => {
          const groupBMs = BMS.filter(b => b.group === group.key);
          if (groupBMs.length === 0) return null;
          const isOpen = expanded === group.key;
          return (
            <div key={group.key} style={{ marginBottom: 8, border: `1px solid ${C.border}` }}>
              <button
                onClick={() => setExpanded(isOpen ? null : group.key)}
                style={{
                  width: "100%", padding: "12px 16px", background: C.surface,
                  border: "none", display: "flex", justifyContent: "space-between", alignItems: "center",
                  cursor: "pointer", fontFamily: "inherit",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  {group.priority && <div style={{ width: 6, height: 6, borderRadius: "50%", background: group.color }} />}
                  <Eyebrow color={group.color}>{group.label}</Eyebrow>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 11, color: C.inkMute }}>{groupBMs.length} markers</span>
                  <span style={{ color: C.inkMute, fontSize: 14 }}>{isOpen ? "−" : "+"}</span>
                </div>
              </button>
              {isOpen && (
                <div style={{ borderTop: `1px solid ${C.borderLight}`, padding: "0 16px" }}>
                  {groupBMs.map(bm => {
                    const val = (labs as unknown as Record<string, unknown>)[bm.id] as number;
                    if (typeof val !== "number") return null;
                    const st = getStatus(bm as typeof BMS[number], val);
                    const ma = (markers as Record<string, { status: string; insight: string; action: string }>)?.[bm.id];
                    return (
                      <div key={bm.id} style={{ padding: "12px 0", borderBottom: `1px solid ${C.borderLight}` }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <span style={{ fontSize: 14 }} aria-hidden="true">{bm.icon}</span>
                              <span style={{ fontSize: 12, fontWeight: 600, color: C.ink }}>{bm.name}</span>
                            </div>
                            <div style={{ fontSize: 11, color: C.inkMute, marginTop: 2 }}>{bm.why}</div>
                          </div>
                          <div style={{ textAlign: "right", flexShrink: 0 }}>
                            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18, fontWeight: 600, color: SC[st] }}>
                              {Number.isInteger(val) ? val : val.toFixed(bm.dp)} <span style={{ fontSize: 10, fontWeight: 400, color: C.inkMute }}>{bm.unit}</span>
                            </div>
                            <div style={{ fontSize: 9, color: SC[st], letterSpacing: 1, fontWeight: 700 }}>{SL[st]}</div>
                          </div>
                        </div>
                        {ma && (
                          <div style={{ marginTop: 8, padding: "8px 10px", background: `${SC[st]}08`, borderLeft: `2px solid ${SC[st]}`, fontSize: 11, color: C.inkSoft, lineHeight: 1.55 }}>
                            {ma.insight}
                            {ma.action && <div style={{ marginTop: 4, fontSize: 10, color: C.inkMute, fontStyle: "italic" }}>Direction: {ma.action}</div>}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Protocol */}
        {protocol && (
          <div style={{ marginTop: 14, padding: "16px 18px", background: C.ink, color: C.paper }}>
            <Eyebrow color={C.gold}>SUGGESTED PROTOCOL</Eyebrow>
            <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 15, color: C.inkLight, fontStyle: "italic", lineHeight: 1.65, marginTop: 10 }}>{protocol}</p>
          </div>
        )}

        <button onClick={() => setView("entry")} style={{ marginTop: 14, width: "100%", padding: "12px", background: "transparent", border: `1px solid ${C.border}`, fontSize: 11, color: C.inkMute, cursor: "pointer", fontFamily: "inherit", letterSpacing: 1 }}>
          UPDATE VALUES
        </button>
      </div>
    );
  }

  /* ── Entry form ─────────────────────────────────────────── */
  const entryGroups = ["vitals", "advanced_cv", "advanced_metabolic", "advanced_inflam", "advanced_liver", "metabolic", "lipids", "hormones", "inflammation", "phenoage"];
  const GROUP_LABELS: Record<string, string> = {
    vitals: "Vitals", advanced_cv: "⚡ Advanced CV", advanced_metabolic: "⚡ Metabolic Flexibility",
    advanced_inflam: "⚡ Inflammation & Methylation", advanced_liver: "⚡ Liver Function",
    metabolic: "Metabolic", lipids: "Lipids", hormones: "Hormones & Vitamins",
    inflammation: "Inflammation", phenoage: "PhenoAge Panel",
  };

  return (
    <div style={{ padding: "20px 24px 100px" }}>
      <Eyebrow>LAB ENTRY</Eyebrow>
      <Serif size={24}><em style={{ fontStyle: "italic", color: C.ochreDeep }}>Upload your bloodwork</em></Serif>

      {/* PDF upload */}
      <div
        onClick={() => fileRef.current?.click()}
        style={{ marginTop: 16, padding: "24px", background: C.surface, border: `2px dashed ${C.border}`, textAlign: "center", cursor: "pointer" }}
      >
        <div style={{ fontSize: 28, marginBottom: 8 }}>📄</div>
        <div style={{ fontSize: 13, color: C.inkSoft }}>Drop your lab PDF here or tap to upload</div>
        <div style={{ fontSize: 11, color: C.inkMute, marginTop: 4 }}>Processed server-side · key never reaches browser</div>
        <input ref={fileRef} type="file" accept=".pdf" style={{ display: "none" }} onChange={e => { const f = e.target.files?.[0]; if (f) handlePDF(f); }} />
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "16px 0", color: C.inkMute, fontSize: 11 }}>
        <div style={{ flex: 1, height: 1, background: C.border }} />OR ENTER MANUALLY<div style={{ flex: 1, height: 1, background: C.border }} />
      </div>

      {entryGroups.map(group => {
        const bms = BMS.filter(b => b.group === group && !('computed' in b && (b as { computed?: boolean }).computed));
        if (bms.length === 0) return null;
        return (
          <div key={group} style={{ marginBottom: 18 }}>
            <Eyebrow color={C.inkMute}>{GROUP_LABELS[group]}</Eyebrow>
            <div style={{ marginTop: 8, display: "grid", gap: 6 }}>
              {bms.map(bm => {
                const val = (labs as unknown as Record<string, unknown>)[bm.id] as number;
                const st = typeof val === "number" ? getStatus(bm as typeof BMS[number], val) : null;
                return (
                  <div key={bm.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", background: C.surface, border: `1px solid ${C.border}` }}>
                    <span style={{ fontSize: 16 }} aria-hidden="true">{bm.icon}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: C.ink }}>{bm.name}</div>
                      <div style={{ fontSize: 9, color: C.inkMute }}>{bm.unit}</div>
                    </div>
                    <input
                      type="number"
                      defaultValue={typeof val === "number" ? val : ""}
                      onChange={e => updateLab(bm.id, e.target.value)}
                      min={bm.min} max={bm.max} step={bm.step}
                      style={{
                        width: 70, padding: "6px 8px", textAlign: "right",
                        border: `1px solid ${st ? (SC[st] + "60") : C.border}`,
                        background: st ? `${SC[st]}08` : C.paper,
                        fontSize: 13, fontWeight: 600, color: st ? SC[st] : C.ink,
                        outline: "none", fontFamily: "inherit",
                      }}
                      aria-label={`${bm.name} in ${bm.unit}`}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      <button
        onClick={analyseManual}
        style={{
          width: "100%", padding: "16px", background: C.oasis, color: C.paper,
          border: "none", fontSize: 13, fontWeight: 700, letterSpacing: 1.5,
          cursor: "pointer", fontFamily: "inherit",
        }}
      >
        ANALYSE WITH DR. NOUR
      </button>
    </div>
  );
}
