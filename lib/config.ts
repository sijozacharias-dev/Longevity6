import type { Labs, VO2, Family, Identity, AuthQueueItem, CompletedAction, RewardPartner, Physician, NourMemory, LeverageEntry } from "./types";
import { C } from "./colors";

export const STATE_VERSION = 3;

/* ══════════════════════════════════════════════════════════════
   CONFIG — single source of truth for all thresholds, weights,
   reward economics, tier cutoffs, and clinical targets.
   In production this is hot-reloadable from a remote config
   service so threshold updates require no code release.
   ══════════════════════════════════════════════════════════════ */
export const CONFIG = {
  CLINICAL: {
    APOB_OPTIMAL: 70,
    APOB_BORDERLINE: 100,
    HBA1C_OPTIMAL: 5.4,
    HBA1C_BORDERLINE: 5.7,
    VITD_OPTIMAL: 100,
    VITD_BORDERLINE: 75,
    CRP_OPTIMAL: 0.7,
    CRP_BORDERLINE: 3.0,
    BP_SYS_OPTIMAL: 120,
    BP_SYS_BORDERLINE: 130,
    BP_DIA_OPTIMAL: 80,
    BP_DIA_BORDERLINE: 85,
  },
  MORTALITY: {
    UAE_MALE_LIFE_EXPECTANCY: 78.7,
    PHENOAGE_UNCERTAINTY_YEARS: 5.0,
    HEALTHSPAN_GAP_YEARS: 8,
  },
  REWARDS: {
    TIER_LONGEVITY: 200,
    TIER_RESILIENT: 100,
    TIER_ACTIVE: 60,
    TIER_STARTER: 30,
    MICRO_LEVERAGE_PCT: 0.04,
  },
  TIERS: {
    LONGEVITY: 90,
    RESILIENT: 75,
    ACTIVE: 58,
  },
  BEHAVIOR: {
    DEMOTION_THRESHOLD_DAYS: 21,
    WARNING_THRESHOLD_DAYS: 14,
    LIFE_HAPPENS_PAUSES_PER_YEAR: 2,
  },
} as const;

/* ── VO2 MAX REFERENCE ────────────────────────────────────── */
export const VO2_PERCENTILES_M_40_49 = [
  { pct: 99, val: 60 }, { pct: 95, val: 54 }, { pct: 90, val: 50 },
  { pct: 80, val: 47 }, { pct: 75, val: 44 }, { pct: 60, val: 41 },
  { pct: 50, val: 38 }, { pct: 40, val: 35 }, { pct: 25, val: 32 },
  { pct: 10, val: 28 }, { pct: 5,  val: 25 },
];

/* ── BIOMARKER CONFIG ─────────────────────────────────────── */
export const BMS = [
  { id:"systolicBP", name:"Systolic BP", unit:"mmHg", min:90, max:180, step:1, dp:0, icon:"💓", group:"vitals", advanced:true,
    r:{ optimal:[0, CONFIG.CLINICAL.BP_SYS_OPTIMAL], borderline:[CONFIG.CLINICAL.BP_SYS_OPTIMAL, CONFIG.CLINICAL.BP_SYS_BORDERLINE], concern:[CONFIG.CLINICAL.BP_SYS_BORDERLINE,999] },
    why:"Single largest modifiable mortality driver · home cuff 2×/wk" },
  { id:"diastolicBP", name:"Diastolic BP", unit:"mmHg", min:50, max:120, step:1, dp:0, icon:"💓", group:"vitals", advanced:true,
    r:{ optimal:[0, CONFIG.CLINICAL.BP_DIA_OPTIMAL], borderline:[CONFIG.CLINICAL.BP_DIA_OPTIMAL, CONFIG.CLINICAL.BP_DIA_BORDERLINE], concern:[CONFIG.CLINICAL.BP_DIA_BORDERLINE,999] },
    why:"Diastolic component · paired with systolic for true risk" },
  { id:"restingHR", name:"Resting HR", unit:"bpm", min:40, max:100, step:1, dp:0, icon:"💗", group:"vitals", advanced:true,
    r:{ optimal:[0,65], borderline:[65,75], concern:[75,999] },
    why:"Cardiac efficiency marker · wearable-captured" },
  { id:"apoB", name:"ApoB", unit:"mg/dL", min:40, max:160, step:1, dp:0, icon:"💔", group:"advanced_cv", advanced:true,
    r:{ optimal:[0, CONFIG.CLINICAL.APOB_OPTIMAL], borderline:[CONFIG.CLINICAL.APOB_OPTIMAL, CONFIG.CLINICAL.APOB_BORDERLINE], concern:[CONFIG.CLINICAL.APOB_BORDERLINE,999] },
    why:"PRIMARY cardiovascular marker · ESC 2024 · target <70" },
  { id:"lpa", name:"Lp(a)", unit:"nmol/L", min:5, max:300, step:1, dp:0, icon:"🧬", group:"advanced_cv", advanced:true,
    r:{ optimal:[0,75], borderline:[75,125], concern:[125,999] }, why:"Genetic CVD risk · test once in life" },
  { id:"fastingInsulin", name:"Fasting Insulin", unit:"mIU/L", min:1, max:25, step:0.1, dp:1, icon:"🔑", group:"advanced_metabolic", advanced:true,
    r:{ optimal:[2,6], borderline:[6,10], concern:[10,999] }, why:"Earliest insulin resistance signal" },
  { id:"homaIR", name:"HOMA-IR", unit:"ratio", min:0.3, max:6.0, step:0.1, dp:2, icon:"⚖️", group:"advanced_metabolic", advanced:true, computed:true,
    r:{ optimal:[0,1.5], borderline:[1.5,2.5], concern:[2.5,999] }, why:"Insulin resistance index · auto-computed" },
  { id:"homocysteine", name:"Homocysteine", unit:"µmol/L", min:4, max:25, step:0.1, dp:1, icon:"🧠", group:"advanced_inflam", advanced:true,
    r:{ optimal:[0,8], borderline:[8,12], concern:[12,999] }, why:"Methylation marker · cardio + cognitive risk" },
  { id:"omega3Index", name:"Omega-3 Index", unit:"%", min:2, max:14, step:0.1, dp:1, icon:"🐟", group:"advanced_inflam", advanced:true,
    r:{ optimal:[8,999], borderline:[4,8], concern:[0,4] }, why:"Cell membrane EPA+DHA · target >8%" },
  { id:"ggt", name:"GGT", unit:"U/L", min:5, max:80, step:1, dp:0, icon:"🟢", group:"advanced_liver", advanced:true,
    r:{ optimal:[0,20], borderline:[20,35], concern:[35,999] }, why:"Liver stress · oxidative load" },
  { id:"hba1c", name:"HbA1c", unit:"%", min:4.0, max:9.0, step:0.1, dp:1, icon:"🩸", group:"metabolic",
    r:{ optimal:[0, CONFIG.CLINICAL.HBA1C_OPTIMAL], borderline:[CONFIG.CLINICAL.HBA1C_OPTIMAL, CONFIG.CLINICAL.HBA1C_BORDERLINE], concern:[CONFIG.CLINICAL.HBA1C_BORDERLINE,999] }, why:"3-month glucose · longevity-optimal <5.4" },
  { id:"glucose", name:"Fasting Glucose", unit:"mmol/L", min:3.0, max:10.0, step:0.1, dp:1, icon:"💉", group:"metabolic", phenoAge:true,
    r:{ optimal:[0,5.6], borderline:[5.6,7.0], concern:[7.0,999] }, why:"Used in PhenoAge" },
  { id:"ldl", name:"LDL", unit:"mmol/L", min:0.5, max:7.0, step:0.1, dp:1, icon:"❤️", group:"lipids",
    r:{ optimal:[0,2.6], borderline:[2.6,3.4], concern:[3.4,999] }, why:"Superseded by ApoB" },
  { id:"hdl", name:"HDL", unit:"mmol/L", min:0.5, max:3.0, step:0.1, dp:1, icon:"💚", group:"lipids",
    r:{ optimal:[1.55,999], borderline:[1.0,1.55], concern:[0,1.0] }, why:"Good cholesterol" },
  { id:"triglycerides", name:"Triglycerides", unit:"mmol/L", min:0.3, max:6.0, step:0.1, dp:1, icon:"🔥", group:"lipids",
    r:{ optimal:[0,1.7], borderline:[1.7,2.3], concern:[2.3,999] }, why:"Diet & exercise quality" },
  { id:"vitaminD", name:"Vitamin D", unit:"nmol/L", min:10, max:200, step:1, dp:0, icon:"☀️", group:"hormones",
    r:{ optimal:[CONFIG.CLINICAL.VITD_OPTIMAL,9999], borderline:[CONFIG.CLINICAL.VITD_BORDERLINE, CONFIG.CLINICAL.VITD_OPTIMAL], concern:[0, CONFIG.CLINICAL.VITD_BORDERLINE] }, why:"Longevity-optimal >100 · UAE deficiency endemic" },
  { id:"testosterone", name:"Testosterone", unit:"nmol/L", min:3, max:35, step:0.1, dp:1, icon:"⚡", group:"hormones",
    r:{ optimal:[16,999], borderline:[10,16], concern:[0,10] }, why:"Vitality, muscle, mood" },
  { id:"crp", name:"hs-CRP", unit:"mg/L", min:0.1, max:10.0, step:0.1, dp:1, icon:"🔴", group:"inflammation", phenoAge:true,
    r:{ optimal:[0, CONFIG.CLINICAL.CRP_OPTIMAL], borderline:[CONFIG.CLINICAL.CRP_OPTIMAL, CONFIG.CLINICAL.CRP_BORDERLINE], concern:[CONFIG.CLINICAL.CRP_BORDERLINE,999] }, why:"Inflammation · longevity-optimal <0.7" },
  { id:"albumin", name:"Albumin", unit:"g/L", min:30, max:55, step:0.1, dp:1, icon:"🧪", group:"phenoage", phenoAge:true,
    r:{ optimal:[42,999], borderline:[38,42], concern:[0,38] }, why:"Liver protein · PhenoAge" },
  { id:"creatinine", name:"Creatinine", unit:"µmol/L", min:40, max:150, step:1, dp:0, icon:"🫘", group:"phenoage", phenoAge:true,
    r:{ optimal:[60,100], borderline:[100,115], concern:[115,999] }, why:"Kidney function · PhenoAge" },
  { id:"lymphPct", name:"Lymphocyte %", unit:"%", min:10, max:55, step:0.1, dp:1, icon:"🛡️", group:"phenoage", phenoAge:true,
    r:{ optimal:[30,45], borderline:[20,30], concern:[0,20] }, why:"Immune capacity · PhenoAge" },
  { id:"mcv", name:"MCV", unit:"fL", min:75, max:105, step:0.1, dp:1, icon:"🔵", group:"phenoage", phenoAge:true,
    r:{ optimal:[85,93], borderline:[93,98], concern:[98,999] }, why:"Red cell size · PhenoAge" },
  { id:"rdw", name:"RDW", unit:"%", min:10, max:20, step:0.1, dp:1, icon:"📊", group:"phenoage", phenoAge:true,
    r:{ optimal:[0,13.0], borderline:[13.0,14.5], concern:[14.5,999] }, why:"Mortality · PhenoAge" },
  { id:"alp", name:"Alk Phosphatase", unit:"U/L", min:30, max:200, step:1, dp:0, icon:"🦴", group:"phenoage", phenoAge:true,
    r:{ optimal:[40,90], borderline:[90,115], concern:[115,999] }, why:"Liver/bone · PhenoAge" },
  { id:"wbc", name:"WBC", unit:"10⁹/L", min:3.0, max:12.0, step:0.1, dp:1, icon:"⚪", group:"phenoage", phenoAge:true,
    r:{ optimal:[4.5,6.5], borderline:[6.5,8.5], concern:[8.5,999] }, why:"Inflammation · PhenoAge" },
] as const;

/* ── LEVERAGE LIBRARY ─────────────────────────────────────── */
export const LEVERAGE_LIBRARY: Record<string, {
  icon: string;
  title: string;
  why: string;
  expectedImpact: string;
  duration: string;
  tier: string;
}> = {
  systolicBP: {
    icon: "💓",
    title: "10-minute walk after lunch",
    why: "Post-prandial walks reduce systolic BP 5-8 mmHg in trials (Buffey 2022, Sports Medicine).",
    expectedImpact: "Predicted ~3% reduction in weekly average systolic BP.",
    duration: "10 minutes", tier: "beginner",
  },
  apoB: {
    icon: "🌾",
    title: "10g soluble fibre today",
    why: "Soluble fibre binds bile acids, forcing hepatic LDL receptor upregulation.",
    expectedImpact: "Sustained 12-week intake drops ApoB 10-15% (Brown 1999 meta-analysis).",
    duration: "Built into meals", tier: "beginner",
  },
  crp: {
    icon: "🐟",
    title: "2g EPA+DHA + sleep before midnight",
    why: "Omega-3 EPA reduces CRP via resolvin pathway; sleep before midnight stabilises cortisol rhythm.",
    expectedImpact: "90 days drops CRP 15-20% (Li 2014, Atherosclerosis).",
    duration: "Supplement + earlier bedtime", tier: "intermediate",
  },
  fastingInsulin: {
    icon: "🚶",
    title: "45-min Zone 2 session today",
    why: "Zone 2 increases GLUT4 expression and mitochondrial density.",
    expectedImpact: "Single session improves insulin sensitivity for 48 hours.",
    duration: "45 minutes", tier: "intermediate",
  },
  vitaminD: {
    icon: "☀️",
    title: "4000 IU D3 + K2 with breakfast",
    why: "UAE indoor lifestyle produces population-wide deficiency. K2 directs calcium to bones, not arteries.",
    expectedImpact: "8 weeks lifts Vit D 20-30 nmol/L on average.",
    duration: "Daily supplement", tier: "beginner",
  },
  omega3Index: {
    icon: "🐟",
    title: "2g EPA+DHA daily for 90 days",
    why: "Omega-3 Index <4% triples sudden cardiac death risk (Harris 2017).",
    expectedImpact: "90 days at 2g/day raises index by ~3 percentage points.",
    duration: "Daily supplement", tier: "beginner",
  },
  homocysteine: {
    icon: "🥬",
    title: "Methylated B-complex + leafy greens",
    why: "Methylation cycle clears homocysteine via folate, B12, B6.",
    expectedImpact: "12 weeks typically drops homocysteine 20-30%.",
    duration: "Daily supplement + meal swap", tier: "intermediate",
  },
  testosterone: {
    icon: "🏋️",
    title: "Compound lift session — squat or deadlift",
    why: "Heavy compound lifts acutely raise testosterone; sleep before midnight optimises diurnal peak.",
    expectedImpact: "Sustained 12-week programme raises total T 10-20% in low-normal men.",
    duration: "45-60 minutes", tier: "advanced",
  },
};

/* ── IDENTITIES ───────────────────────────────────────────── */
export const IDENTITIES: Identity[] = [
  { id:"iron_discipline_30", tier:"DISCIPLINE", name:"Iron Discipline 30", desc:"30 unbroken days", color:"#C4753D", earned:true, earnedDay:14, progress:1 },
  { id:"iron_discipline_90", tier:"DISCIPLINE", name:"Iron Discipline 90", desc:"90 unbroken days", color:"#8F4F22", earned:false, progress:0.16 },
  { id:"iron_discipline_365", tier:"DISCIPLINE", name:"Iron Discipline 365", desc:"One full year", color:"#1F1A14", earned:false, progress:0.04 },
  { id:"zone2_centurion", tier:"CARDIO", name:"Zone 2 Centurion", desc:"100 lifetime sessions", color:"#A84A3F", earned:false, progress:0.42 },
  { id:"vo2_excellent", tier:"CARDIO", name:"Excellent VO₂", desc:"VO₂ max ≥ 47", color:"#1F4D3A", earned:false, progress:0.94 },
  { id:"vo2_superior", tier:"CARDIO", name:"Superior VO₂", desc:"VO₂ max ≥ 50", color:"#B8943C", earned:false, progress:0.88 },
  { id:"phenoage_younger", tier:"CLINICAL", name:"Younger Than Time", desc:"PhenoAge ≥ 4 yrs younger", color:"#1F4D3A", earned:true, earnedDay:14, progress:1 },
  { id:"apob_optimal", tier:"CLINICAL", name:"Clean Arteries", desc:"ApoB < 70 mg/dL", color:"#A84A3F", earned:false, progress:0.79 },
  { id:"protector_sons", tier:"LEGACY", name:"Protector of Sons", desc:"Sons sustain >150min/wk for 30d", color:"#1F4D3A", earned:true, earnedDay:14, progress:1 },
  { id:"father_who_stayed", tier:"LEGACY", name:"The Father Who Stayed", desc:"Healthspan ≥ 90 yrs", color:"#B8943C", earned:false, progress:0.71 },
  { id:"generational_legacy", tier:"LEGACY", name:"Generational Legacy", desc:"Family Score ≥ 80", color:"#8F4F22", earned:false, progress:0.93 },
];

/* ── INITIAL DATA ─────────────────────────────────────────── */
export const INITIAL_LABS: Labs = {
  systolicBP:122, diastolicBP:78, restingHR:62,
  apoB:88, lpa:42, fastingInsulin:6.4, homaIR:1.45,
  homocysteine:9.2, omega3Index:5.8, ggt:24,
  hba1c:5.4, glucose:5.1, ldl:2.8, hdl:1.3,
  triglycerides:1.4, vitaminD:52, crp:1.8, testosterone:14.2,
  albumin:44.2, creatinine:82, lymphPct:34, mcv:89.5,
  rdw:12.8, alp:68, wbc:5.8,
  analyzed:false, score:0,
};

export const INITIAL_VO2: VO2 = {
  current: 44.0,
  source: "applewatch",
  lastUpdated: "2 hours ago",
  history: [
    { day: 1, value: 41.2 }, { day: 4, value: 41.8 },
    { day: 7, value: 42.5 }, { day: 10, value: 43.2 },
    { day: 14, value: 44.0 },
  ],
  cooperTests: [
    { date: "Day 1", distance: 2350, vo2: 41.3 },
    { date: "Day 14", distance: 2473, vo2: 44.0 },
  ],
};

export const INITIAL_FAMILY: Family = {
  wife: { name:"Aisha", age:39, bioAge:36.4, risk:"Low", color:"#5B6FB8", avatar:"👩‍🦱", activity:150, unit:"min/wk", sleepScore:82 },
  sons: [
    { name:"Yusuf",  age:12, avatar:"👦", color:"#C4753D", activity:220, unit:"min/wk", projectedHealthspan:"91.2 yrs", trend:"↑" },
    { name:"Khalid", age:9,  avatar:"🧒", color:"#B8943C", activity:280, unit:"min/wk", projectedHealthspan:"92.4 yrs", trend:"↑" },
  ],
};

export const INITIAL_NOUR_MEMORY: NourMemory = {
  notes: [
    { day: 3,  type: "observation", text: "Mohammed prefers training before Fajr. Schedule Zone 2 at 5:30am." },
    { day: 7,  type: "preference",  text: "Allergic to shellfish — exclude from all dietary recommendations." },
    { day: 11, type: "concern",     text: "Reported afternoon energy crashes around 3pm. Investigating insulin pattern." },
    { day: 32, type: "observation", text: "HRV pattern suggests caffeine sensitivity after 2pm — testing this Day 60." },
    { day: 48, type: "preference",  text: "Yusuf joined Zone 2 sessions twice this week — leverage father-son training." },
  ],
  lastReviewDay: 48,
  sessionsCount: 23,
};

export const INITIAL_AUTH_QUEUE: AuthQueueItem[] = [
  {
    id: "auth-demo-001",
    type: "supplement_request",
    item: "Vitamin D3 4000 IU + K2 100mcg",
    requestedDay: 12,
    requestedBy: "Dr. Nour (Clinical Analyst)",
    rationale: "Vitamin D 52 nmol/L — below longevity-optimal of 100 nmol/L. UAE indoor-lifestyle deficiency endemic.",
    status: "physician_authorized",
    reviewedBy: "Dr. Sarah Al-Hashimi (MOH-CV-2384)",
    reviewedDay: 12,
    reviewNote: "Approved as recommended. Retest in 8 weeks.",
  },
];

export const INITIAL_COMPLETED_ACTIONS: CompletedAction[] = [
  { day: 11, type: "lab_order",    item: "Quarterly CMP + Advanced Lipid Panel",  status: "completed", source: "M42 Cleveland Clinic" },
  { day: 12, type: "supplement",   item: "Vitamin D3 4000 IU + K2 100mcg",        status: "delivered", source: "Aster Pharmacy", authorizedBy: "Dr. Sarah Al-Hashimi" },
  { day: 28, type: "supplement",   item: "Omega-3 EPA+DHA 2g · 90-day supply",    status: "delivered", source: "Aster Pharmacy", authorizedBy: "Dr. Sarah Al-Hashimi" },
  { day: 45, type: "cpet_booking", item: "Clinical CPET — Cleveland Clinic",      status: "completed", source: "M42" },
];

export const INITIAL_REWARD_BREAKDOWN: RewardPartner[] = [
  { partner:"Abu Dhabi Distribution Co.", category:"Utility credit", amount:40, icon:"⚡" },
  { partner:"Carrefour UAE",              category:"Grocery rebate", amount:30, icon:"🛒" },
  { partner:"Salik / Darb",              category:"Transit credit", amount:20, icon:"🛣️" },
  { partner:"Daman",                      category:"Premium reduction", amount:10, icon:"🛡️" },
];

export const INITIAL_PHYSICIAN: Physician = {
  name: "Dr. Sarah Al-Hashimi",
  specialty: "Preventive Cardiology",
  facility: "M42 Cleveland Clinic Abu Dhabi",
  license: "MOH-CV-2384",
  nextAppt: null,
};

export const INITIAL_LEVERAGE_HISTORY: LeverageEntry[] = [
  { day: 58, bottleneck: "apoB",      action: "10g soluble fibre",              reward: 8, completed: true },
  { day: 59, bottleneck: "crp",       action: "2g EPA+DHA + sleep before midnight", reward: 8, completed: true },
  { day: 60, bottleneck: "vitaminD",  action: "4000 IU D3 + K2",               reward: 8, completed: true },
  { day: 61, bottleneck: "apoB",      action: "10g soluble fibre",              reward: 8, completed: true },
];

/* Demo analysis — shown when API is unreachable in demo mode */
export const DEMO_ANALYSIS = {
  grade: "B+",
  summary: "Mohammed's metabolic core is strong with optimal HOMA-IR and excellent fasting insulin. ApoB at 88 is the priority lever, and Vitamin D + Omega-3 Index need lifting.",
  priorities: [
    "Reduce ApoB from 88 → <70 via soluble fibre escalation and saturated fat reduction",
    "Raise Omega-3 Index from 5.8% → >8% with 2g EPA+DHA daily for 90 days",
    "Lift Vitamin D from 52 → >100 nmol/L with D3 4000 IU + K2",
  ],
  markers: {
    apoB:          { status:"borderline", insight:"88 mg/dL exceeds longevity-optimal <70. ESC 2024 makes this the primary lipid target.", action:"Increase soluble fibre to 10g/day; reduce saturated fat to <7% of calories for 90 days." },
    lpa:           { status:"optimal",    insight:"42 nmol/L is below the 75 nmol/L threshold — no Lp(a)-driven risk to address.",       action:"Test once more in 5 years. No intervention required." },
    fastingInsulin:{ status:"borderline", insight:"6.4 mIU/L is at the borderline threshold. Early insulin resistance pattern.",          action:"Zone 2 training 4×/week for 12 weeks — the strongest evidence-based intervention." },
    vitaminD:      { status:"concern",    insight:"52 nmol/L is below sufficiency. UAE indoor lifestyle produces this pattern widely.",   action:"Recommend physician review for Vitamin D3 4000 IU + K2 protocol." },
    omega3Index:   { status:"concern",    insight:"5.8% is below the 8% longevity target. Sudden cardiac death risk elevation below 4%.", action:"Recommend physician review for Omega-3 EPA+DHA 2g/day protocol." },
    crp:           { status:"borderline", insight:"1.8 mg/L is above longevity-optimal <0.7. Mild systemic inflammation.",               action:"Omega-3 supplementation + consistent sleep before midnight; re-test in 90 days." },
  },
  protocol: "Priority order: ApoB correction via fibre, then Omega-3 Index and Vitamin D via physician-authorised supplementation. Re-test in 90 days to verify biomarker movement. All specific supplement doses require Dr. Al-Hashimi's authorisation before dispatch.",
};
