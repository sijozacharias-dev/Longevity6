"use client";
import { useComposedState } from "@/lib/store";
import { computeScore, getBiologicalAge, computeLabScore } from "@/lib/computations";
import { C } from "@/lib/colors";
import { Eyebrow, Serif } from "./ui/Primitives";

export function ImpactScreen() {
  const state   = useComposedState();
  const score   = computeScore(state);
  const bioData = getBiologicalAge(state);
  const leverageHistory  = state.leverageHistory || [];
  const totalLevRewards  = leverageHistory.reduce((s, l) => s + (l.reward || 0), 0);
  const monthlyBreakdown = state.monthlyRewardBreakdown || [];
  const monthlyTotal     = monthlyBreakdown.reduce((s, p) => s + p.amount, 0);

  return (
    <div style={{ background: C.paper, paddingBottom: 100 }}>
      <div style={{ padding: "24px 24px 16px" }}>
        <Eyebrow>YOUR IMPACT</Eyebrow>
        <Serif size={32}>{state.day} days.<br /><em style={{ fontStyle: "italic", color: C.oasis }}>Real change.</em></Serif>
      </div>

      {/* Biological age delta */}
      <div style={{ padding: "0 24px 16px" }}>
        <div style={{ background: C.surface, border: `1px solid ${C.border}`, padding: "20px" }}>
          <Eyebrow color={C.inkMute}>{bioData.method === "phenoage" ? "🧬 LEVINE PHENOAGE" : "BIO AGE ESTIMATE"}</Eyebrow>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", paddingTop: 14, marginTop: 6, borderTop: `1px solid ${C.borderLight}` }}>
            {[
              { l: "CHRONOLOGICAL", v: state.chronAge, c: C.ink },
              { l: "BIOLOGICAL", v: Math.round(bioData.value), c: C.oasis },
              { l: "DELTA", v: `${bioData.value - state.chronAge > 0 ? "+" : ""}${(bioData.value - state.chronAge).toFixed(1)}`, c: bioData.value < state.chronAge ? C.oasis : C.pulse },
            ].map((s, i) => (
              <div key={i} style={{ textAlign: "center", borderRight: i < 2 ? `1px solid ${C.borderLight}` : "none" }}>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 20, fontWeight: 600, color: s.c, lineHeight: 1 }}>{s.v}</div>
                <div style={{ fontSize: 9, color: C.inkMute, letterSpacing: 1, marginTop: 4 }}>{s.l}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12, paddingTop: 10, borderTop: `1px solid ${C.borderLight}`, fontSize: 10, color: C.inkMute, fontStyle: "italic", textAlign: "center", lineHeight: 1.5 }}>
            PhenoAge carries ±5y individual variance. Treat the delta directionally, not as a precise number.
          </div>
        </div>
      </div>

      {/* Leverage history */}
      <div style={{ padding: "0 24px 16px" }}>
        <div style={{ background: `linear-gradient(135deg, ${C.oasis}10, ${C.gold}05)`, border: `1px solid ${C.oasis}30`, padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
            <div>
              <Eyebrow color={C.oasis}>LEVERAGE HISTORY · LAST {leverageHistory.length} DAYS</Eyebrow>
              <div style={{ fontSize: 11, color: C.inkMute, marginTop: 4, fontStyle: "italic" }}>Each action targets your weakest biomarker that day</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 28, fontWeight: 600, color: C.gold, lineHeight: 1 }}>+AED {totalLevRewards}</div>
              <div style={{ fontSize: 9, color: C.inkMute, letterSpacing: 1, marginTop: 2 }}>EARNED</div>
            </div>
          </div>
          {leverageHistory.length > 0 ? (
            <div>
              {[...leverageHistory].reverse().map((l, i) => (
                <div key={i} style={{
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                  padding: "8px 0", borderBottom: i < leverageHistory.length - 1 ? `1px solid ${C.oasis}20` : "none",
                }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, color: C.inkSoft, fontWeight: 600 }}>Day {l.day}</div>
                    <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 14, color: C.ink, fontStyle: "italic", marginTop: 2 }}>{l.action}</div>
                    <div style={{ fontSize: 10, color: C.inkMute, marginTop: 1, letterSpacing: 0.5 }}>
                      {l.bottleneck ? `Bottleneck: ${l.bottleneck}` : "General leverage"}
                    </div>
                  </div>
                  <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 16, fontWeight: 600, color: C.gold }}>
                    +AED {l.reward}
                  </div>
                </div>
              ))}
              <div style={{ marginTop: 10, padding: "10px 12px", background: `${C.oasis}10`, fontSize: 11, color: C.inkSoft, fontStyle: "italic", lineHeight: 1.5 }}>
                Each leverage action selected by Dr. Nour from your current biomarker bottleneck. Reward auto-applied across the {monthlyBreakdown.length}-partner coalition.
              </div>
            </div>
          ) : (
            <div style={{ fontSize: 12, color: C.inkMute, fontStyle: "italic", padding: "8px 0" }}>
              No leverage actions logged yet — today&apos;s action is on the home screen.
            </div>
          )}
        </div>
      </div>

      {/* Score breakdown */}
      <div style={{ padding: "0 24px 16px" }}>
        <div style={{ background: C.surface, border: `1px solid ${C.border}`, padding: "20px" }}>
          <Eyebrow color={C.inkMute}>SCORE BREAKDOWN</Eyebrow>
          <div style={{ marginTop: 12 }}>
            {[
              { l: "Strength",           v: score.strength,    max: 18, c: C.ochre },
              { l: "Activity",           v: score.activity,    max: 10, c: "#5B6FB8" },
              { l: "Sleep",              v: score.sleep,       max: 12, c: C.gold },
              { l: "Nutrition",          v: score.nutrition,   max: 12, c: C.oasisLight },
              { l: "Consistency",        v: score.consistency, max: 13, c: C.ochreDeep },
              { l: "VO₂ Max",            v: score.vo2,         max: 15, c: C.pulse },
              { l: "Labs (22 markers)",  v: score.labScore,    max: 20, c: C.oasis, locked: !state.labs.analyzed },
            ].map((s, i) => (
              <div key={i} style={{ marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <div style={{ fontSize: 11, color: C.inkSoft, fontWeight: 600 }}>{s.l}</div>
                  <div style={{ fontSize: 11, color: s.locked ? C.inkLight : C.ink, fontWeight: 700 }}>
                    {s.locked ? "unlock →" : `${s.v}/${s.max}`}
                  </div>
                </div>
                <div style={{ height: 4, background: C.borderLight, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${(s.v / s.max) * 100}%`, background: s.locked ? C.borderLight : s.c, transition: "width 1s ease" }} />
                </div>
              </div>
            ))}
            <div style={{ marginTop: 16, paddingTop: 14, borderTop: `2px solid ${C.ink}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.ink, letterSpacing: 1 }}>TOTAL</div>
              <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 32, fontWeight: 600, color: C.ink }}>
                {score.total}<span style={{ fontSize: 14, color: C.inkMute }}>/100</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-payer reward ledger */}
      <div style={{ padding: "0 24px 16px" }}>
        <div style={{ padding: "20px", background: C.ink }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
            <div>
              <Eyebrow color={C.gold}>MULTI-PAYER REWARDS · THIS MONTH</Eyebrow>
              <div style={{ fontSize: 11, color: C.inkLight, marginTop: 4, fontStyle: "italic" }}>
                4 partners funding health behaviour incentives
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 36, fontWeight: 600, color: C.gold, lineHeight: 1 }}>AED {monthlyTotal}</div>
              <div style={{ fontSize: 9, color: C.inkLight, letterSpacing: 1.5, marginTop: 4 }}>TOTAL / MONTH</div>
            </div>
          </div>
          {monthlyBreakdown.map((p, i) => (
            <div key={i} style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "10px 0", borderBottom: i < monthlyBreakdown.length - 1 ? `1px solid ${C.inkSoft}30` : "none",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 18 }} aria-hidden="true">{p.icon}</span>
                <div>
                  <div style={{ fontSize: 11, color: C.paper, fontWeight: 600 }}>{p.partner}</div>
                  <div style={{ fontSize: 9, color: C.inkLight, letterSpacing: 0.5, marginTop: 1 }}>{p.category}</div>
                </div>
              </div>
              <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18, fontWeight: 600, color: C.gold }}>
                +AED {p.amount}
              </div>
            </div>
          ))}
          <div style={{ marginTop: 14, padding: "10px 12px", background: `${C.oasis}20`, fontSize: 11, color: C.inkLight, fontStyle: "italic", lineHeight: 1.5 }}>
            Partners capture downstream savings from reduced NCD burden — your health behaviour directly funds these rewards.
          </div>
        </div>
      </div>
    </div>
  );
}
