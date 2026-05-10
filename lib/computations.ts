import type { Labs, VO2, Score, Tier, TierStatus, BioAgeResult, FamilyHealth, ComposedState } from "./types";
import { C } from "./colors";
import { CONFIG, VO2_PERCENTILES_M_40_49, BMS, LEVERAGE_LIBRARY } from "./config";

/* ── VO2 FUNCTIONS ────────────────────────────────────────── */
export function vo2Percentile(vo2: number): number {
  for (const p of VO2_PERCENTILES_M_40_49) if (vo2 >= p.val) return p.pct;
  return 1;
}

export function vo2Tier(pct: number) {
  if (pct >= 90) return { name: "Superior",  color: C.gold,    range: "Top 10%" };
  if (pct >= 75) return { name: "Excellent", color: C.oasis,   range: "Top 25%" };
  if (pct >= 50) return { name: "Good",      color: "#5B6FB8", range: "Top 50%" };
  if (pct >= 25) return { name: "Fair",      color: C.ochre,   range: "Below avg" };
  return               { name: "Poor",      color: C.pulse,   range: "Bottom 25%" };
}

export function cardioAge(vo2: number, chronAge: number): number {
  const pct = vo2Percentile(vo2);
  if (pct >= 95) return chronAge - 10;
  if (pct >= 90) return chronAge - 8;
  if (pct >= 75) return chronAge - 5;
  if (pct >= 50) return chronAge - 2;
  if (pct >= 25) return chronAge + 2;
  if (pct >= 10) return chronAge + 6;
  return chronAge + 12;
}

export function computeVO2Score(vo2: number): number {
  const pct = vo2Percentile(vo2);
  if (pct >= 90) return 15;
  if (pct >= 75) return 12;
  if (pct >= 50) return 9;
  if (pct >= 25) return 6;
  if (pct >= 10) return 3;
  return 1;
}

export function vo2FromCooper(meters: number): number {
  return Math.max(0, (meters - 504.9) / 44.73);
}

/* ── BIOMARKER HELPERS ────────────────────────────────────── */
export function getStatus(bm: typeof BMS[number], val: number): "optimal" | "borderline" | "concern" {
  const v = parseFloat(String(val));
  if (v >= bm.r.optimal[0] && v < bm.r.optimal[1]) return "optimal";
  if (v >= bm.r.borderline[0] && v < bm.r.borderline[1]) return "borderline";
  return "concern";
}

/* ── HOMA-IR ──────────────────────────────────────────────── */
export function computeHOMAIR(glucose: number, insulin: number): number {
  return (glucose * 18 * insulin) / 405;
}

/* ── LEVINE PHENOAGE (Aging 2018) ─────────────────────────── */
export function computePhenoAge(p: Labs, chronAge: number): number {
  const xb =
    -19.907
    - 0.0336 * p.albumin
    + 0.0095 * p.creatinine
    + 0.1953 * p.glucose
    + 0.0954 * Math.log(Math.max(p.crp / 10, 0.001))
    - 0.0120 * p.lymphPct
    + 0.0268 * p.mcv
    + 0.3306 * p.rdw
    + 0.00188 * p.alp
    + 0.0554 * p.wbc
    + 0.0804 * chronAge;
  const mortScore = 1 - Math.exp(-Math.exp(xb) * (Math.exp(0.0076927 * 120) - 1) / 0.0076927);
  const phenoAge = 141.50225 + Math.log(-0.00553 * Math.log(1 - mortScore)) / 0.090165;
  return Math.max(20, Math.min(120, phenoAge));
}

export function phenoAcceleration(phenoAge: number, chronAge: number): number {
  return phenoAge - chronAge;
}

export function phenoTier(delta: number) {
  if (delta <= -8) return { name:"Exceptional",  color:C.gold,      desc:"Top 5% — biology of someone much younger" };
  if (delta <= -4) return { name:"Optimal",       color:C.oasis,     desc:"Aging notably slower than peers" };
  if (delta <= -1) return { name:"Healthy",       color:C.oasisLight,desc:"On the right side of the curve" };
  if (delta <=  2) return { name:"Average",       color:"#5B6FB8",   desc:"Aging at expected pace" };
  if (delta <=  5) return { name:"Accelerated",   color:C.ochre,     desc:"Aging faster — interventions matter" };
  return                  { name:"Concerning",    color:C.pulse,     desc:"Significant biological aging" };
}

/* ── LAB SCORE ────────────────────────────────────────────── */
export function computeLabScore(labs: Labs): number {
  if (!labs.analyzed) return 0;
  let score = 0;
  let total = 0;
  for (const bm of BMS) {
    const val = (labs as unknown as Record<string, unknown>)[bm.id];
    if (typeof val !== "number") continue;
    total++;
    const st = getStatus(bm as typeof BMS[number], val);
    if (st === "optimal") score += 1;
    else if (st === "borderline") score += 0.5;
  }
  return total > 0 ? Math.round((score / total) * 20) : 0;
}

/* ── COMPOSITE SCORE ──────────────────────────────────────── */
export function computeScore(state: ComposedState): Score {
  const strengthScore = Math.min(18, (state.strengthSessionsWeek || 0) * 6);
  const stepsScore = state.steps >= 10000 ? 10 : state.steps >= 7500 ? 8 : state.steps >= 5000 ? 5 : 2;
  const sleepScore = state.sleepHours >= 8.0 ? 12 : state.sleepHours >= 7.5 ? 10 : state.sleepHours >= 7.0 ? 8 : state.sleepHours >= 6.5 ? 5 : 2;
  const nutritionScore = Math.round((state.nutritionAdherence / 100) * 12);
  const consistencyScore = state.consistency >= 90 ? 13 : state.consistency >= 80 ? 11 : state.consistency >= 70 ? 9 : state.consistency >= 60 ? 7 : 5;
  const vo2Score = computeVO2Score(state.vo2.current);
  const labScore = state.labs.analyzed ? (state.labs.score || computeLabScore(state.labs)) : 0;
  const total = strengthScore + stepsScore + sleepScore + nutritionScore + consistencyScore + vo2Score + labScore;
  return {
    total: Math.min(100, total),
    strength: strengthScore,
    activity: stepsScore,
    sleep: sleepScore,
    nutrition: nutritionScore,
    consistency: consistencyScore,
    vo2: vo2Score,
    labScore,
  };
}

/* ── BIOLOGICAL AGE ───────────────────────────────────────── */
export function getBiologicalAge(state: ComposedState): BioAgeResult {
  const labs = state.labs;
  const chronAge = state.chronAge;
  const uncertainty = CONFIG.MORTALITY.PHENOAGE_UNCERTAINTY_YEARS;
  if (labs?.analyzed) {
    const pa = computePhenoAge(labs, chronAge);
    return { value: pa, method: "phenoage", low: pa - uncertainty, high: pa + uncertainty };
  }
  const scoreAdj = (computeScore(state).total - 50) / 50;
  const estimate = chronAge - scoreAdj * 4;
  return { value: estimate, method: "estimate", low: estimate - uncertainty, high: estimate + uncertainty };
}

/* ── TIER ─────────────────────────────────────────────────── */
export function getTier(score: number): Tier {
  if (score >= CONFIG.TIERS.LONGEVITY) return { name:"Longevity", reward:CONFIG.REWARDS.TIER_LONGEVITY, color:C.gold,    next:null,        nextPts:0 };
  if (score >= CONFIG.TIERS.RESILIENT) return { name:"Resilient", reward:CONFIG.REWARDS.TIER_RESILIENT, color:C.oasis,   next:"Longevity", nextPts:CONFIG.TIERS.LONGEVITY - score };
  if (score >= CONFIG.TIERS.ACTIVE)    return { name:"Active",    reward:CONFIG.REWARDS.TIER_ACTIVE,    color:"#5B6FB8", next:"Resilient", nextPts:CONFIG.TIERS.RESILIENT - score };
  return                                      { name:"Starter",   reward:CONFIG.REWARDS.TIER_STARTER,   color:C.inkMute, next:"Active",    nextPts:CONFIG.TIERS.ACTIVE - score };
}

/* ── TIER STATUS (for streak protection UI) ───────────────── */
export function computeTierStatus(state: ComposedState): TierStatus {
  const score = computeScore(state);
  const current = getTier(score.total);
  const below = state.lowScoreDays || 0;
  const demotion = CONFIG.BEHAVIOR.DEMOTION_THRESHOLD_DAYS;
  const warning  = CONFIG.BEHAVIOR.WARNING_THRESHOLD_DAYS;
  if (below >= demotion) return { status:"demoted",  current, daysRemaining:0,            monthlyLoss: Math.max(0, current.reward - CONFIG.REWARDS.TIER_STARTER) };
  if (below >= warning)  return { status:"at_risk",  current, daysRemaining:demotion - below, monthlyLoss: Math.max(0, current.reward - CONFIG.REWARDS.TIER_STARTER) };
  return                        { status:"stable",   current, daysRemaining:demotion,      monthlyLoss:0 };
}

export function streakProtectionAvailable(state: ComposedState): number {
  const tier = getTier(computeScore(state).total);
  if (tier.name === "Starter") return 0;
  return state.freezeDaysUsed != null ? Math.max(0, 1 - state.freezeDaysUsed) : 1;
}

/* ── FAMILY HEALTH ────────────────────────────────────────── */
export function computeFamilyHealth(state: ComposedState): FamilyHealth {
  const score = computeScore(state);
  const bioData = getBiologicalAge(state);
  const myProjectedHealthspan = 75 + (state.chronAge - bioData.value) * 1.6;
  const fhs = score.total * 0.35 +
    (state.family.wife?.age ? 71 : 71) * 0.25 +
    state.family.sons.reduce((sum: number) => sum + 85, 0) / Math.max(1, state.family.sons.length) * 0.40;
  const familyHealthspan = (myProjectedHealthspan + 
    (state.family.wife ? state.family.wife.bioAge + 40 : 80) + 
    state.family.sons.reduce((sum: number, s) => sum + parseFloat(s.projectedHealthspan), 0) / Math.max(1, state.family.sons.length)
  ) / 3;
  return {
    familyScore: Math.round(fhs),
    familyHealthspan: Math.round(familyHealthspan * 10) / 10,
  };
}

/* ── MORTALITY CLOCK ──────────────────────────────────────── */
export function computeMortalityClock(state: ComposedState) {
  const bioData = getBiologicalAge(state);
  const chronAge = state.chronAge;
  const baseLE = CONFIG.MORTALITY.UAE_MALE_LIFE_EXPECTANCY;
  const uncertainty = CONFIG.MORTALITY.PHENOAGE_UNCERTAINTY_YEARS;
  const morbidityGap = CONFIG.MORTALITY.HEALTHSPAN_GAP_YEARS;
  const phenoAdvantage = chronAge - bioData.value;
  const currentRemaining = (baseLE - chronAge) + phenoAdvantage;
  const currentEnd = chronAge + currentRemaining;
  const driftRemaining = (baseLE - chronAge) - 2.8;
  const driftEnd = chronAge + driftRemaining;
  const excellenceRemaining = (baseLE - chronAge) + Math.min(8, phenoAdvantage + 5);
  const excellenceEnd = chronAge + excellenceRemaining;
  return {
    current:  { years:currentRemaining,   yearsLow:currentRemaining - uncertainty,   yearsHigh:currentRemaining + uncertainty,   endAge:currentEnd,   endAgeLow:currentEnd - uncertainty,   endAgeHigh:currentEnd + uncertainty,   healthspan:currentEnd - morbidityGap },
    drift:    { years:driftRemaining,     yearsLow:driftRemaining - uncertainty,     yearsHigh:driftRemaining + uncertainty,     endAge:driftEnd,     healthspan:driftEnd - (morbidityGap + 4) },
    excellence:{ years:excellenceRemaining, yearsLow:excellenceRemaining - uncertainty, yearsHigh:excellenceRemaining + uncertainty, endAge:excellenceEnd, healthspan:excellenceEnd - (morbidityGap - 3) },
    yearsAtStake: currentRemaining - driftRemaining,
    upside: excellenceRemaining - currentRemaining,
    uncertainty,
    method: bioData.method,
  };
}

/* ── DAILY LEVERAGE ───────────────────────────────────────── */
export function getDailyLeverage(state: ComposedState) {
  const labs = state.labs;
  if (!labs?.analyzed) {
    return {
      bottleneck: null,
      icon: "💓",
      title: "Walk 10 minutes after your largest meal",
      why: "Post-prandial walking is the single highest-leverage action available before any lab data — it improves BP, glucose response, and metabolic flexibility simultaneously.",
      expectedImpact: "Builds the foundation for every other intervention.",
      duration: "10 minutes",
      tier: "beginner",
      microReward: Math.round(CONFIG.REWARDS.TIER_STARTER * CONFIG.REWARDS.MICRO_LEVERAGE_PCT),
    };
  }
  const priorityOrder = ["systolicBP", "apoB", "crp", "fastingInsulin", "vitaminD", "omega3Index", "homocysteine", "testosterone"];
  for (const id of priorityOrder) {
    const labVal = (labs as unknown as Record<string, unknown>)[id];
    if (typeof labVal !== "number") continue;
    const bm = BMS.find(b => b.id === id);
    if (!bm) continue;
    const status = getStatus(bm as typeof BMS[number], labVal);
    if (status === "concern" || status === "borderline") {
      const leverage = LEVERAGE_LIBRARY[id];
      if (leverage) {
        const tier = getTier(computeScore(state).total);
        return {
          ...leverage,
          bottleneck: { id, name: bm.name, value: labVal, unit: bm.unit, status },
          microReward: Math.round(tier.reward * CONFIG.REWARDS.MICRO_LEVERAGE_PCT),
        };
      }
    }
  }
  const tier = getTier(computeScore(state).total);
  return {
    bottleneck: null,
    icon: "✦",
    title: "Maintenance day — keep the practice",
    why: "All your priority biomarkers are in optimal range. Today's leverage is consistency itself.",
    expectedImpact: "Sustained excellence is the rarest biomarker movement of all.",
    duration: "Whatever you do every day",
    tier: "advanced",
    microReward: Math.round(tier.reward * CONFIG.REWARDS.MICRO_LEVERAGE_PCT),
  };
}

/* ── PERSONALISED INSIGHT ─────────────────────────────────── */
export function generatePersonalisedInsight(state: ComposedState) {
  const labs = state.labs;
  const day = state.day;
  if (day < 30) {
    return { ready: false, daysToFirst: 30 - day, message: "Dr. Nour is collecting your baseline. First insights surface around Day 30 once enough data accumulates." };
  }
  if (labs?.analyzed) {
    const candidates = [
      { id:"crp",       val:labs.crp,      optimal:CONFIG.CLINICAL.CRP_OPTIMAL,  name:"hs-CRP",    unit:"mg/L",  reverse:false,
        lever:"omega-3 intake + sleep timing", mechanism:"Omega-3 reduces CRP via the resolvin pathway; consistent sleep before midnight stabilises cortisol-driven inflammation.", gap:0, gapPct:0 },
      { id:"apoB",      val:labs.apoB,     optimal:CONFIG.CLINICAL.APOB_OPTIMAL, name:"ApoB",      unit:"mg/dL", reverse:false,
        lever:"soluble fibre + reduced saturated fat", mechanism:"Soluble fibre binds bile acids; the liver compensates by pulling LDL particles from circulation.", gap:0, gapPct:0 },
      { id:"vitaminD",  val:labs.vitaminD, optimal:CONFIG.CLINICAL.VITD_OPTIMAL, name:"Vitamin D", unit:"nmol/L",reverse:true,
        lever:"D3 supplementation with K2", mechanism:"K2 directs absorbed calcium to bone matrix rather than arterial wall — the safer way to raise D.", gap:0, gapPct:0 },
    ];
    candidates.forEach(c => {
      c.gap = c.reverse ? Math.max(0, c.optimal - c.val) : Math.max(0, c.val - c.optimal);
      c.gapPct = c.gap / c.optimal;
    });
    const top = candidates.sort((a, b) => b.gapPct - a.gapPct)[0];
    if (top.gap > 0) {
      return {
        ready: true, bottleneck: top.id, icon: "🔮",
        headline: `Your ${top.name} at ${top.val.toFixed(1)} ${top.unit} is your highest-leverage gap right now`,
        detail: `Among your measured markers, this one sits furthest from longevity-optimal (target ${top.reverse ? `>${top.optimal}` : `<${top.optimal}`}). The intervention with the strongest evidence base is ${top.lever}.`,
        mechanism: top.mechanism, cta: `Build ${top.name} protocol`, color: C.oasis,
      };
    }
    return {
      ready: true, bottleneck: null, icon: "✦",
      headline: "All your priority markers are in longevity-optimal range",
      detail: "This is rare. Remaining levers are at the maintenance edge — sleep architecture, training periodisation, social connection, stress recovery.",
      mechanism: "Once primary biomarkers are optimal, returns shift from biological correction to functional maintenance.",
      cta: "Talk to Dr. Nour", color: C.gold,
    };
  }
  if (state.streak >= 14) {
    return {
      ready: true, bottleneck: null, icon: "🌿",
      headline: `${state.streak} day streak — your behaviour is consolidating into identity`,
      detail: "The 14-day mark is where habits transition from effortful to automatic. Adding a single biomarker measurement (home BP cuff, fasting lipid panel) gives Dr. Nour the data to personalise from here forward.",
      mechanism: "Behavioural automaticity (Lally et al. 2010) typically emerges at 18-66 days depending on complexity.",
      cta: "Order home BP cuff", color: C.oasis,
    };
  }
  return {
    ready: false, daysToFirst: Math.max(0, 14 - state.streak),
    message: `Dr. Nour will surface your first personalised insight after ${Math.max(0, 14 - state.streak)} more days of consistent practice or after your first lab upload.`,
  };
}
