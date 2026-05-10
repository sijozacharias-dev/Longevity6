/* ══════════════════════════════════════════════════════════════
   COLORS — Ink & Paper palette.
   inkLight darkened from #B8B0A0 → #9A9180 for WCAG AA contrast.
   ══════════════════════════════════════════════════════════════ */
export const C = {
  paper:        "#F4F0E8",
  paperWarm:    "#EBE5D7",
  ink:          "#1F1A14",
  inkSoft:      "#3A342B",
  inkMute:      "#7A7264",
  inkLight:     "#9A9180",
  ochre:        "#C4753D",
  ochreDeep:    "#8F4F22",
  ochreLight:   "#E5A86F",
  oasis:        "#1F4D3A",
  oasisLight:   "#2E6B53",
  gold:         "#B8943C",
  goldDeep:     "#8A6E2A",
  pulse:        "#A84A3F",
  surface:      "#FFFFFF",
  surfaceMute:  "#FBF7EE",
  surfaceWarm:  "#F8F2E5",
  border:       "#D9D2C2",
  borderLight:  "#E5DFD0",
} as const;

/* Status colour maps — used in lab result rendering */
export const SC: Record<string, string> = {
  optimal:    C.oasis,
  borderline: C.gold,
  concern:    C.pulse,
};

export const SL: Record<string, string> = {
  optimal:    "Optimal",
  borderline: "Borderline",
  concern:    "Concern",
};

/* Consistent tier colour assignment used in identity + tier UI */
export const TIER_COLORS: Record<string, string> = {
  DISCIPLINE: C.ochre,
  CARDIO:     C.pulse,
  CLINICAL:   C.oasis,
  LEGACY:     C.gold,
};

export const TIER_ICONS: Record<string, string> = {
  DISCIPLINE: "⚔️",
  CARDIO:     "❤️",
  CLINICAL:   "🧬",
  LEGACY:     "👑",
};
