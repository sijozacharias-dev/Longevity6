"use client";
/* ══════════════════════════════════════════════════════════════
   STORE — Zustand with three logical slices, replacing the
   useReducer triple from the prototype. Migration path to
   React Query is mechanical: each serverData slice maps 1:1
   to a useQuery('sliceName') call.

   CLIENT ONLY: Zustand's create() uses browser state.
   ══════════════════════════════════════════════════════════════ */
import { create } from "zustand";
import { computeHOMAIR, computeLabScore } from "./computations";
import {
  INITIAL_LABS,
  INITIAL_VO2,
  INITIAL_FAMILY,
  IDENTITIES,
  INITIAL_NOUR_MEMORY,
  INITIAL_AUTH_QUEUE,
  INITIAL_COMPLETED_ACTIONS,
  INITIAL_REWARD_BREAKDOWN,
  INITIAL_PHYSICIAN,
  INITIAL_LEVERAGE_HISTORY,
} from "./config";
import type {
  Labs, VO2, AuthQueueItem, CompletedAction, LeverageEntry,
  TabId, AuthStatus, ComposedState,
} from "./types";

/* ── Identity (static for demo, would be a server fetch in prod) */
interface IdentitySlice {
  name: string;
  chronAge: number;
  sex: string;
  day: number;
}

/* ── Server data — cache-shaped for React Query migration */
interface ServerDataSlice {
  labs: Labs;
  labsStatus: "idle" | "loading" | "success" | "error";
  vo2: VO2;
  vo2Status: "idle" | "loading" | "success" | "error";
  authorizationQueue: AuthQueueItem[];
  authQueueStatus: "idle" | "loading" | "success" | "error";
  completedActions: CompletedAction[];
  monthlyRewardBreakdown: typeof INITIAL_REWARD_BREAKDOWN;
  carePhysician: typeof INITIAL_PHYSICIAN;
  nourMemory: typeof INITIAL_NOUR_MEMORY;
  family: typeof INITIAL_FAMILY;
  identities: typeof IDENTITIES;
}

/* ── UI state */
interface UISlice {
  activeTab: TabId;
  modalOpen: string | null;
  dismissedInsights: string[];
  expandedSections: Record<string, boolean>;
}

/* ── User activity */
interface UserActivitySlice {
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
}

/* ── Actions */
interface Actions {
  /* Server data actions */
  updateLabValue: (key: keyof Labs, value: number) => void;
  applyLabAnalysis: (data: Partial<Labs>, source: string, pdfName: string | null) => void;
  setLabsError: (error: string) => void;
  updateVO2: (data: Partial<VO2>) => void;
  requestAuthorization: (item: Omit<AuthQueueItem, "id" | "status" | "requestedBy">) => void;
  approveAuthorization: (id: string, reviewedBy: string, day: number, note: string) => void;
  declineAuthorization: (id: string, reviewedBy: string, day: number, note: string) => void;
  modifyAuthorization: (id: string, reviewedBy: string, day: number, note: string, modifiedItem: string) => void;
  completeAction: (action: CompletedAction) => void;
  /* UI actions */
  setActiveTab: (tab: TabId) => void;
  openModal: (id: string) => void;
  closeModal: () => void;
  dismissInsight: (id: string) => void;
  toggleSection: (id: string) => void;
  /* User activity actions */
  toggleAction: (key: "todaySleep" | "todaySteps" | "todayZone2" | "todayNutrition") => void;
  completeLeverage: (entry: LeverageEntry) => void;
  useFreeze: () => void;
  useLifeHappensPause: () => void;
  /* Read helper */
  getComposedState: () => ComposedState;
}

type Store = IdentitySlice & ServerDataSlice & UISlice & UserActivitySlice & Actions;

export const useLongevityStore = create<Store>((set, get) => ({
  /* ── Identity ── */
  name: "Mohammed",
  chronAge: 43,
  sex: "male",
  day: 62,

  /* ── Server data ── */
  labs: INITIAL_LABS,
  labsStatus: "success",
  vo2: INITIAL_VO2,
  vo2Status: "success",
  authorizationQueue: INITIAL_AUTH_QUEUE,
  authQueueStatus: "success",
  completedActions: INITIAL_COMPLETED_ACTIONS,
  monthlyRewardBreakdown: INITIAL_REWARD_BREAKDOWN,
  carePhysician: INITIAL_PHYSICIAN,
  nourMemory: INITIAL_NOUR_MEMORY,
  family: INITIAL_FAMILY,
  identities: IDENTITIES,

  /* ── UI ── */
  activeTab: "today",
  modalOpen: null,
  dismissedInsights: [],
  expandedSections: {},

  /* ── User activity ── */
  todaySleep: true,
  todaySteps: true,
  todayZone2: true,
  todayNutrition: true,
  strengthSessionsWeek: 3,
  steps: 8247,
  sleepHours: 7.7,
  nutritionAdherence: 88,
  consistency: 94,
  streak: 42,
  lowScoreDays: 0,
  freezeDaysUsed: 0,
  lifetimeFreezesAvailable: 1,
  lifeHappensPausesUsed: 0,
  todayLeverageCompleted: false,
  leverageHistory: INITIAL_LEVERAGE_HISTORY,

  /* ── Actions ── */

  updateLabValue: (key, value) =>
    set(s => {
      const newLabs = { ...s.labs, [key]: value };
      /* Auto-compute HOMA-IR when its inputs change */
      if (key === "glucose" || key === "fastingInsulin") {
        newLabs.homaIR = parseFloat(computeHOMAIR(newLabs.glucose, newLabs.fastingInsulin).toFixed(2));
      }
      return { labs: newLabs };
    }),

  applyLabAnalysis: (data, source, pdfName) =>
    set(s => {
      const merged: Labs = { ...s.labs, ...data, analyzed: true, source, pdfName };
      merged.homaIR = parseFloat(computeHOMAIR(merged.glucose, merged.fastingInsulin).toFixed(2));
      merged.score = computeLabScore(merged);
      return { labs: merged, labsStatus: "success" };
    }),

  setLabsError: (error) => set({ labsStatus: "error" }),

  updateVO2: (data) =>
    set(s => ({ vo2: { ...s.vo2, ...data } })),

  requestAuthorization: (item) =>
    set(s => ({
      authorizationQueue: [
        ...s.authorizationQueue,
        {
          id: `auth-${Date.now()}`,
          status: "pending_physician_review" as AuthStatus,
          requestedBy: "Dr. Nour (Clinical Analyst)",
          ...item,
        },
      ],
    })),

  approveAuthorization: (id, reviewedBy, day, note) =>
    set(s => ({
      authorizationQueue: s.authorizationQueue.map(a =>
        a.id === id
          ? { ...a, status: "physician_authorized" as AuthStatus, reviewedBy, reviewedDay: day, reviewNote: note }
          : a
      ),
    })),

  declineAuthorization: (id, reviewedBy, day, note) =>
    set(s => ({
      authorizationQueue: s.authorizationQueue.map(a =>
        a.id === id
          ? { ...a, status: "physician_declined" as AuthStatus, reviewedBy, reviewedDay: day, reviewNote: note }
          : a
      ),
    })),

  modifyAuthorization: (id, reviewedBy, day, note, modifiedItem) =>
    set(s => ({
      authorizationQueue: s.authorizationQueue.map(a =>
        a.id === id
          ? { ...a, status: "physician_modified" as AuthStatus, reviewedBy, reviewedDay: day, reviewNote: note, modifiedItem }
          : a
      ),
    })),

  completeAction: (action) =>
    set(s => ({ completedActions: [...s.completedActions, action] })),

  setActiveTab: (tab) => set({ activeTab: tab }),
  openModal: (id) => set({ modalOpen: id }),
  closeModal: () => set({ modalOpen: null }),

  dismissInsight: (id) =>
    set(s => ({ dismissedInsights: [...s.dismissedInsights, id] })),

  toggleSection: (id) =>
    set(s => ({ expandedSections: { ...s.expandedSections, [id]: !s.expandedSections[id] } })),

  toggleAction: (key) =>
    set(s => ({ [key]: !s[key] })),

  completeLeverage: (entry) =>
    set(s => ({
      todayLeverageCompleted: true,
      leverageHistory: [...s.leverageHistory, entry],
    })),

  useFreeze: () =>
    set(s => ({ freezeDaysUsed: s.freezeDaysUsed + 1, lowScoreDays: 0 })),

  useLifeHappensPause: () =>
    set(s => ({ lifeHappensPausesUsed: s.lifeHappensPausesUsed + 1 })),

  /* Composes the full read-facade that components consume.
     Each field maps to where it lives in the three slices. */
  getComposedState: (): ComposedState => {
    const s = get();
    return {
      name: s.name,
      chronAge: s.chronAge,
      sex: s.sex,
      day: s.day,
      labs: s.labs,
      vo2: s.vo2,
      family: s.family,
      identities: s.identities,
      nourMemory: s.nourMemory,
      authorizationQueue: s.authorizationQueue,
      completedActions: s.completedActions,
      monthlyRewardBreakdown: s.monthlyRewardBreakdown,
      carePhysician: s.carePhysician,
      activeTab: s.activeTab,
      dismissedInsights: s.dismissedInsights,
      todaySleep: s.todaySleep,
      todaySteps: s.todaySteps,
      todayZone2: s.todayZone2,
      todayNutrition: s.todayNutrition,
      strengthSessionsWeek: s.strengthSessionsWeek,
      steps: s.steps,
      sleepHours: s.sleepHours,
      nutritionAdherence: s.nutritionAdherence,
      consistency: s.consistency,
      streak: s.streak,
      lowScoreDays: s.lowScoreDays,
      freezeDaysUsed: s.freezeDaysUsed,
      lifetimeFreezesAvailable: s.lifetimeFreezesAvailable,
      lifeHappensPausesUsed: s.lifeHappensPausesUsed,
      todayLeverageCompleted: s.todayLeverageCompleted,
      leverageHistory: s.leverageHistory,
      _status: {
        labs: s.labsStatus,
        vo2: s.vo2Status,
        authorizationQueue: s.authQueueStatus,
      },
    };
  },
}));

/* Convenience selector hooks — use these in components instead of the full store */
export const useComposedState = () => useLongevityStore(s => s.getComposedState());

export const useStoreActions = () =>
  useLongevityStore(s => ({
    updateLabValue:         s.updateLabValue,
    applyLabAnalysis:       s.applyLabAnalysis,
    setLabsError:           s.setLabsError,
    updateVO2:              s.updateVO2,
    requestAuthorization:   s.requestAuthorization,
    approveAuthorization:   s.approveAuthorization,
    declineAuthorization:   s.declineAuthorization,
    modifyAuthorization:    s.modifyAuthorization,
    completeAction:         s.completeAction,
    setActiveTab:           s.setActiveTab,
    openModal:              s.openModal,
    closeModal:             s.closeModal,
    dismissInsight:         s.dismissInsight,
    toggleSection:          s.toggleSection,
    toggleAction:           s.toggleAction,
    completeLeverage:       s.completeLeverage,
    useFreeze:              s.useFreeze,
    useLifeHappensPause:    s.useLifeHappensPause,
  }));
