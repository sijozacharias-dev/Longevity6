"use client";
import { useComposedState, useStoreActions, useLongevityStore } from "@/lib/store";
import {
  computeScore, getTier, getBiologicalAge,
  computePhenoAge, phenoAcceleration, phenoTier,
  vo2Percentile, vo2Tier, computeFamilyHealth,
  getDailyLeverage, computeTierStatus, streakProtectionAvailable,
  generatePersonalisedInsight,
} from "@/lib/computations";
import { C } from "@/lib/colors";
import { Eyebrow, Serif } from "./ui/Primitives";
import type { TabId } from "@/lib/types";

/* ── DailyLeverage ─────────────────────────────────────────── */
function DailyLeverage() {
  const state   = useComposedState();
  const actions = useStoreActions();
  const leverage   = getDailyLeverage(state);
  const completed  = state.todayLeverageCompleted;

  const complete = () => {
    actions.completeLeverage({
      day: state.day,
      bottleneck: leverage.bottleneck?.id || "general",
      action: leverage.title,
      reward: leverage.microReward,
      completed: true,
    });
  };

  return (
    <div style={{
      padding: "18px 20px",
      background: completed ? `${C.oasis}10` : C.surface,
      border: `1px solid ${completed ? C.oasis + "40" : C.border}`,
      borderLeft: `3px solid ${completed ? C.oasis : C.ochre}`,
    }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <span style={{ fontSize: 22, flexShrink: 0 }} aria-hidden="true">{leverage.icon}</span>
        <div style={{ flex: 1 }}>
          <Eyebrow color={completed ? C.oasis : C.ochre}>
            {leverage.bottleneck ? `TODAY'S LEVERAGE · ${leverage.bottleneck.name.toUpperCase()} BOTTLENECK` : "TODAY'S LEVERAGE"}
          </Eyebrow>
          <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18, fontWeight: 600, color: C.ink, marginTop: 6, lineHeight: 1.3 }}>
            {leverage.title}
          </div>
          <p style={{ fontSize: 12, color: C.inkSoft, lineHeight: 1.6, marginTop: 6 }}>{leverage.why}</p>
          <div style={{ marginTop: 8, padding: "8px 10px", background: C.surfaceMute, borderLeft: `2px solid ${C.ochre}`, fontSize: 11, color: C.inkSoft, lineHeight: 1.5 }}>
            <strong style={{ color: C.ochreDeep, letterSpacing: 1, fontSize: 9 }}>EXPECTED IMPACT · </strong>{leverage.expectedImpact}
          </div>
          {leverage.bottleneck && (
            <div style={{ marginTop: 8, display: "flex", gap: 6 }}>
              <span style={{ padding: "3px 8px", background: `${C.ochre}15`, fontSize: 10, color: C.ochreDeep, fontWeight: 600, letterSpacing: 1 }}>
                {leverage.bottleneck.name} {leverage.bottleneck.value} {leverage.bottleneck.unit}
              </span>
              <span style={{ padding: "3px 8px", background: `${C.pulse}10`, fontSize: 10, color: C.pulse, fontWeight: 600, letterSpacing: 1 }}>
                {leverage.bottleneck.status.toUpperCase()}
              </span>
            </div>
          )}
          <div style={{ marginTop: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: 10, color: C.inkMute }}>{leverage.duration}</div>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 16, fontWeight: 600, color: C.gold }}>
              +AED {leverage.microReward}
            </div>
          </div>
          {!completed ? (
            <button
              onClick={complete}
              style={{
                width: "100%", marginTop: 12, background: C.ink, color: C.paper,
                border: "none", padding: "12px", fontSize: 11, fontWeight: 700,
                letterSpacing: 1.5, cursor: "pointer", fontFamily: "inherit",
              }}
            >
              MARK COMPLETE · CLAIM +AED {leverage.microReward}
            </button>
          ) : (
            <div style={{ marginTop: 12, padding: "10px", background: `${C.oasis}15`, fontSize: 11, color: C.oasis, fontWeight: 700, letterSpacing: 1, textAlign: "center" }}>
              ✓ COMPLETED · +AED {leverage.microReward} EARNED
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── TierProtection ────────────────────────────────────────── */
function TierProtection() {
  const state   = useComposedState();
  const actions = useStoreActions();
  const status     = computeTierStatus(state);
  const freezesLeft = streakProtectionAvailable(state);

  if (status.status === "stable") {
    return (
      <div style={{ padding: "14px 16px", background: `${C.oasis}06`, border: `1px solid ${C.oasis}25`, borderLeft: `3px solid ${C.oasis}` }}>
        <Eyebrow color={C.oasis}>🛡️ TIER STATUS · PROTECTED</Eyebrow>
        <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 14, color: C.inkSoft, fontStyle: "italic", marginTop: 6, lineHeight: 1.5 }}>
          {status.current.name} tier secure · AED {status.current.reward}/mo locked in · <strong style={{ color: C.oasis, fontStyle: "normal" }}>{freezesLeft} freeze-day</strong> available
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: "16px 18px", background: `linear-gradient(135deg, ${C.ochre}15, ${C.pulse}08)`, border: `2px solid ${C.ochre}`, borderLeft: `4px solid ${C.pulse}` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
        <span style={{ fontSize: 18 }} aria-hidden="true">⚠️</span>
        <Eyebrow color={C.pulse}>TIER AT RISK · ACT NOW</Eyebrow>
      </div>
      <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 16, color: C.ink, fontStyle: "italic", lineHeight: 1.4, marginBottom: 10 }}>
        {status.daysRemaining} days until you lose <strong style={{ color: C.pulse, fontStyle: "normal" }}>{status.current.name}</strong> tier.
      </div>
      <div style={{ padding: "10px 12px", background: C.surface, border: `1px solid ${C.pulse}30`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontSize: 11, color: C.inkSoft }}>Monthly reward at risk</div>
        <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18, fontWeight: 600, color: C.pulse }}>−AED {status.monthlyLoss}/mo</div>
      </div>
      {freezesLeft > 0 && (
        <button
          onClick={() => actions.useFreeze()}
          style={{ width: "100%", marginTop: 10, background: C.ink, color: C.paper, border: "none", padding: "12px", fontSize: 11, fontWeight: 700, letterSpacing: 1.5, cursor: "pointer", fontFamily: "inherit" }}
        >
          🛡️ USE FREEZE-DAY · {freezesLeft} REMAINING
        </button>
      )}
    </div>
  );
}

/* ── SurpriseInsightCard ───────────────────────────────────── */
function SurpriseInsightCard() {
  const state   = useComposedState();
  const actions = useStoreActions();
  const insight  = generatePersonalisedInsight(state);
  const dismissed = state.dismissedInsights;
  const insightId = insight.ready ? (insight.bottleneck || "general") : "__pending";

  if (!insight.ready) {
    return (
      <div style={{ padding: "14px 16px", background: C.surfaceMute, border: `1px dashed ${C.borderLight}`, display: "flex", alignItems: "center", gap: 12 }}>
        <span style={{ fontSize: 20 }} aria-hidden="true">🔮</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 11, color: C.inkMute, letterSpacing: 1.5, fontWeight: 700 }}>DR. NOUR INSIGHT — PENDING</div>
          <div style={{ fontSize: 11, color: C.inkSoft, marginTop: 3, fontStyle: "italic" }}>{insight.message}</div>
        </div>
      </div>
    );
  }

  if (dismissed.includes(insightId)) return null;

  const i = insight as { icon: string; color: string; headline: string; detail: string; mechanism: string; cta: string };

  return (
    <div style={{ padding: "18px 20px", background: `linear-gradient(135deg, ${i.color}15, ${i.color}05)`, border: `1px solid ${i.color}40`, borderLeft: `3px solid ${i.color}` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <span style={{ fontSize: 18 }} aria-hidden="true">{i.icon}</span>
        <Eyebrow color={i.color}>DR. NOUR INSIGHT · DERIVED FROM YOUR DATA</Eyebrow>
      </div>
      <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18, fontWeight: 600, color: C.ink, lineHeight: 1.3, fontStyle: "italic" }}>
        &ldquo;{i.headline}&rdquo;
      </div>
      <p style={{ fontSize: 13, color: C.inkSoft, lineHeight: 1.65, marginTop: 10 }}>{i.detail}</p>
      <div style={{ marginTop: 12, padding: "10px 12px", background: C.surface, borderLeft: `2px solid ${i.color}`, fontSize: 11, color: C.inkSoft, lineHeight: 1.55, fontStyle: "italic" }}>
        <strong style={{ color: i.color, fontStyle: "normal", letterSpacing: 1, fontSize: 9 }}>MECHANISM · </strong>{i.mechanism}
      </div>
      <div style={{ marginTop: 12, padding: "8px 10px", background: C.surfaceMute, fontSize: 10, color: C.inkMute, fontStyle: "italic", lineHeight: 1.5 }}>
        Educational analysis. Any clinical action requires physician authorisation before execution.
      </div>
      <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
        <button
          onClick={() => {
            actions.dismissInsight(insightId);
            actions.requestAuthorization({ type: "insight_protocol", item: i.cta, rationale: `Derived from: ${i.headline}. Mechanism: ${i.mechanism}`, requestedDay: state.day });
          }}
          style={{ flex: 1, background: i.color, color: C.paper, border: "none", padding: "12px", fontSize: 11, fontWeight: 700, letterSpacing: 1.5, cursor: "pointer", fontFamily: "inherit" }}
        >
          REQUEST PHYSICIAN SIGN-OFF
        </button>
        <button
          onClick={() => actions.dismissInsight(insightId)}
          style={{ background: "transparent", color: C.inkMute, border: `1px solid ${C.border}`, padding: "12px 16px", fontSize: 10, letterSpacing: 1, cursor: "pointer", fontFamily: "inherit" }}
          aria-label="Dismiss insight"
        >
          NOT NOW
        </button>
      </div>
    </div>
  );
}

/* ── TodayScreen ───────────────────────────────────────────── */
export function TodayScreen() {
  const state   = useComposedState();
  const actions = useStoreActions();
  const setTab  = useLongevityStore(s => s.setActiveTab);
  const score   = computeScore(state);
  const tier    = getTier(score.total);
  const bioData = getBiologicalAge(state);
  const bioAge  = bioData.value;
  const phenoDelta = phenoAcceleration(bioAge, state.chronAge);
  const phenoT = phenoTier(phenoDelta);
  const isPhenoAge = bioData.method === "phenoage";
  const vo2    = state.vo2.current;
  const vo2T   = vo2Tier(vo2Percentile(vo2));
  const fh     = computeFamilyHealth(state);
  const monthlyTotal = state.monthlyRewardBreakdown.reduce((s, p) => s + p.amount, 0);

  const ACTIONS = [
    { id: "todaySleep",     label: "Sleep ≥ 7.5 hours",        icon: "🌙", points: 12 },
    { id: "todaySteps",     label: "10,000 steps",             icon: "👟", points: 10 },
    { id: "todayZone2",     label: "Zone 2 cardio",            icon: "🫀", points: 8  },
    { id: "todayNutrition", label: "Nutrition adherence",      icon: "🥗", points: 12 },
  ];

  return (
    <div style={{ background: C.paper, paddingBottom: 100 }}>
      {/* ── Score hero ──────────────────────────────────────── */}
      <div style={{ padding: "24px 24px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
          <div>
            <Eyebrow>DAY {state.day} · CONSISTENCY SCORE</Eyebrow>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 72, fontWeight: 600, color: C.ink, lineHeight: 1, marginTop: 4 }}>
              {score.total}<span style={{ fontSize: 20, color: C.inkMute }}>/100</span>
            </div>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 15, color: tier.color, fontStyle: "italic", marginTop: 4 }}>
              {tier.name} tier · AED {tier.reward}/month
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 42, fontWeight: 600, color: phenoT.color, lineHeight: 1 }}>
              {bioAge.toFixed(1)}
            </div>
            <div style={{ fontSize: 10, color: C.inkMute, letterSpacing: 1, marginTop: 2 }}>
              {isPhenoAge ? "PHENOAGE" : "EST. BIO AGE"}
            </div>
            <div style={{ fontSize: 9, color: phenoDelta < 0 ? C.oasis : C.pulse, marginTop: 2 }}>
              {phenoDelta > 0 ? "+" : ""}{phenoDelta.toFixed(1)}y vs chronological
            </div>
          </div>
        </div>

        {/* Tier progress bar */}
        {tier.next && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: C.inkMute, marginBottom: 4 }}>
              <span>{tier.name}</span>
              <span>{tier.nextPts} pts to {tier.next}</span>
            </div>
            <div style={{ height: 4, background: C.borderLight, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${Math.max(0, 100 - (tier.nextPts / 25) * 100)}%`, background: tier.color, transition: "width 1s ease" }} />
            </div>
          </div>
        )}

        {/* Reward coalition */}
        <div style={{ padding: "14px 16px", background: C.ink, marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <Eyebrow color={C.gold}>MONTHLY REWARD COALITION</Eyebrow>
              <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 32, fontWeight: 600, color: C.gold, lineHeight: 1, marginTop: 4 }}>
                AED {monthlyTotal}
              </div>
              <div style={{ fontSize: 10, color: C.inkLight, marginTop: 4 }}>4 partners · {tier.name} tier</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {state.monthlyRewardBreakdown.map((p, i) => (
                <div key={i} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <span style={{ fontSize: 12 }}>{p.icon}</span>
                  <span style={{ fontSize: 9, color: C.inkLight }}>{p.partner.split(" ")[0]}</span>
                  <span style={{ fontSize: 9, color: C.gold, fontWeight: 700 }}>+{p.amount}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Above-fold priorities ────────────────────────────── */}
      <div style={{ padding: "0 24px 20px" }}>
        <DailyLeverage />
        <div style={{ marginTop: 10 }}><TierProtection /></div>
        <div style={{ marginTop: 10 }}><SurpriseInsightCard /></div>
      </div>

      {/* ── Editorial divider ────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "0 24px", marginBottom: 16 }}>
        <div style={{ flex: 1, height: 1, background: C.border }} />
        <Eyebrow color={C.inkLight}>DAILY PRACTICE</Eyebrow>
        <div style={{ flex: 1, height: 1, background: C.border }} />
      </div>

      {/* ── Four action toggles ──────────────────────────────── */}
      <div style={{ padding: "0 24px", marginBottom: 20 }}>
        <div style={{ background: C.surface, border: `1px solid ${C.border}`, padding: "0 16px" }}>
          {ACTIONS.map((a, i) => {
            const checked = state[a.id as keyof typeof state] as boolean;
            return (
              <button
                key={a.id}
                onClick={() => actions.toggleAction(a.id as "todaySleep" | "todaySteps" | "todayZone2" | "todayNutrition")}
                style={{
                  width: "100%", display: "flex", alignItems: "center", gap: 14,
                  padding: "14px 0", borderBottom: i < 3 ? `1px solid ${C.borderLight}` : "none",
                  background: "transparent", border: "none", cursor: "pointer",
                  fontFamily: "inherit", textAlign: "left",
                }}
                aria-label={`Toggle ${a.label}`}
                aria-pressed={checked}
              >
                <div style={{ width: 22, height: 22, border: `2px solid ${checked ? C.oasis : C.border}`, background: checked ? C.oasis : "transparent", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {checked && <span style={{ color: C.paper, fontSize: 13, fontWeight: 700 }}>✓</span>}
                </div>
                <span style={{ fontSize: 16, flexShrink: 0 }} aria-hidden="true">{a.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: checked ? C.ink : C.inkSoft, fontWeight: checked ? 600 : 400 }}>{a.label}</div>
                </div>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 14, fontWeight: 600, color: checked ? C.oasis : C.inkMute }}>+{a.points}pts</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Quick stats ──────────────────────────────────────── */}
      <div style={{ padding: "0 24px", display: "flex", gap: 12, marginBottom: 20 }}>
        {[
          { label: "STREAK", value: `${state.streak}d`, c: C.ochre },
          { label: "VO₂ MAX", value: `${vo2}`, c: vo2T.color },
          { label: "FAM. HEALTHSPAN", value: `${fh.familyHealthspan}y`, c: C.gold },
        ].map((s, i) => (
          <div key={i} style={{ flex: 1, padding: "12px", background: C.surface, border: `1px solid ${C.border}`, textAlign: "center" }}>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 24, fontWeight: 600, color: s.c }}>{s.value}</div>
            <div style={{ fontSize: 9, color: C.inkMute, letterSpacing: 1.5, marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* ── CTA ─────────────────────────────────────────────── */}
      <div style={{ padding: "0 24px" }}>
        <button
          onClick={() => setTab("nour" as TabId)}
          style={{ width: "100%", padding: "16px", background: C.oasis, color: C.paper, border: "none", fontFamily: "inherit", fontSize: 13, fontWeight: 700, letterSpacing: 1.5, cursor: "pointer" }}
        >
          ASK DR. NOUR →
        </button>
      </div>
    </div>
  );
}
