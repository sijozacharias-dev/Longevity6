/* ══════════════════════════════════════════════════════════════
   TYPES — shared interfaces across all slices and components.
   ══════════════════════════════════════════════════════════════ */

export type CacheStatus = "idle" | "loading" | "success" | "error";

export interface CacheEntry<T> {
  data: T;
  status: CacheStatus;
  error: string | null;
  lastFetched: number | null;
}

/* ── Labs ── */
export interface Labs {
  /* Vitals */
  systolicBP: number;
  diastolicBP: number;
  restingHR: number;
  /* Advanced CV */
  apoB: number;
  lpa: number;
  /* Advanced metabolic */
  fastingInsulin: number;
  homaIR: number;
  /* Lipids */
  ldl: number;
  hdl: number;
  triglycerides: number;
  /* Metabolic */
  hba1c: number;
  glucose: number;
  /* Inflammation & methylation */
  crp: number;
  homocysteine: number;
  omega3Index: number;
  /* Hormones */
  vitaminD: number;
  testosterone: number;
  /* Liver */
  ggt: number;
  alp: number;
  /* PhenoAge panel */
  albumin: number;
  creatinine: number;
  lymphPct: number;
  mcv: number;
  rdw: number;
  wbc: number;
  /* Analysis results — populated after Dr. Nour analyses the panel */
  analyzed: boolean;
  grade?: string;
  summary?: string;
  priorities?: string[];
  markers?: Record<string, { status: string; insight: string; action: string }>;
  protocol?: string;
  score?: number;
  source?: string;
  pdfName?: string | null;
}

/* ── VO2 ── */
export interface CooperTest {
  date: string;
  distance: number;
  vo2: number;
}

export interface VO2History {
  day: number;
  value: number;
}

export interface VO2 {
  current: number;
  source: string;
  lastUpdated: string | null;
  cooperTests: CooperTest[];
  history: VO2History[];
}

/* ── Family ── */
export interface Son {
  name: string;
  age: number;
  avatar: string;
  color: string;
  activity: number;
  unit: string;
  projectedHealthspan: string;
  trend: string;
}

export interface FamilyMember {
  name: string;
  age: number;
  bioAge: number;
  risk: string;
  color: string;
  avatar: string;
  activity: number;
  unit: string;
  sleepScore: number;
}

export interface Family {
  wife: FamilyMember;
  sons: Son[];
}

/* ── Identities ── */
export interface Identity {
  id: string;
  name: string;
  desc: string;
  tier: "DISCIPLINE" | "CARDIO" | "CLINICAL" | "LEGACY";
  color: string;
  earned: boolean;
  progress: number;
  earnedDay?: number;
}

/* ── Authorization Queue ── */
export type AuthStatus =
  | "pending_physician_review"
  | "physician_authorized"
  | "physician_declined"
  | "physician_modified";

export interface AuthQueueItem {
  id: string;
  type: string;
  item: string;
  requestedDay: number;
  requestedBy: string;
  rationale?: string;
  status: AuthStatus;
  reviewedBy?: string;
  reviewedDay?: number;
  reviewNote?: string;
  modifiedItem?: string;
}

/* ── Completed Actions ── */
export interface CompletedAction {
  day: number;
  type: string;
  item: string;
  status: string;
  source: string;
  authorizedBy?: string;
}

/* ── Reward ── */
export interface RewardPartner {
  partner: string;
  category: string;
  amount: number;
  icon: string;
}

/* ── Physician ── */
export interface Physician {
  name: string;
  specialty: string;
  facility: string;
  license: string;
  nextAppt: string | null;
}

/* ── Nour Memory ── */
export interface NourNote {
  day: number;
  type: "observation" | "preference" | "concern";
  text: string;
}

export interface NourMemory {
  notes: NourNote[];
  lastReviewDay: number;
  sessionsCount: number;
}

/* ── Leverage ── */
export interface LeverageEntry {
  day: number;
  bottleneck: string;
  action: string;
  reward: number;
  completed: boolean;
}

/* ── Chat ── */
export interface ChatMessage {
  r: "u" | "a";
  t: string;
  error?: boolean;
  retryText?: string;
}

/* ── Computed helpers ── */
export interface Tier {
  name: string;
  reward: number;
  color: string;
  next: string | null;
  nextPts: number;
}

export interface TierStatus {
  status: "stable" | "at_risk" | "demoted";
  current: Tier;
  daysRemaining: number;
  monthlyLoss: number;
}

export interface BioAgeResult {
  value: number;
  method: "phenoage" | "estimate";
  low: number;
  high: number;
}

export interface Score {
  total: number;
  strength: number;
  activity: number;
  sleep: number;
  nutrition: number;
  consistency: number;
  vo2: number;
  labScore: number;
}

export interface FamilyHealth {
  familyScore: number;
  familyHealthspan: number;
}

/* ── Tab ── */
export type TabId = "today" | "fitness" | "legacy" | "nour" | "impact";

/* ── Store shape — composed facade ── */
export interface ComposedState {
  /* Identity */
  name: string;
  chronAge: number;
  sex: string;
  day: number;
  /* Unwrapped server data */
  labs: Labs;
  vo2: VO2;
  family: Family;
  identities: Identity[];
  nourMemory: NourMemory;
  authorizationQueue: AuthQueueItem[];
  completedActions: CompletedAction[];
  monthlyRewardBreakdown: RewardPartner[];
  carePhysician: Physician;
  /* UI */
  activeTab: TabId;
  dismissedInsights: string[];
  /* User activity */
  todaySleep: boolean;
  todaySteps: boolean;
  todayZone2: boolean;
  todayNutrition: boolean;
  strengthSessionsWeek: number;
  steps: number;
  sleepHours: number;
  nutritionAdherence: number;
  consistency: number;
  streak: number;
  lowScoreDays: number;
  freezeDaysUsed: number;
  lifetimeFreezesAvailable: number;
  lifeHappensPausesUsed: number;
  todayLeverageCompleted: boolean;
  leverageHistory: LeverageEntry[];
  /* Cache status — for components that need to render loading/error states */
  _status: {
    labs: CacheStatus;
    vo2: CacheStatus;
    authorizationQueue: CacheStatus;
  };
}
