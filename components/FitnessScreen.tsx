"use client";
import { useState } from "react";
import { C } from "@/lib/colors";
import { VO2Screen }   from "./VO2Screen";
import { Zone2Screen } from "./Zone2Screen";

export function FitnessScreen() {
  const [sub, setSub] = useState<"vo2" | "zone2">("vo2");

  const TABS = [
    { id: "vo2"   as const, label: "VO₂ Max", icon: "⚡" },
    { id: "zone2" as const, label: "Zone 2",  icon: "❤️" },
  ];

  return (
    <div style={{ background: C.paper, display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ borderBottom: `1px solid ${C.border}`, flexShrink: 0, background: C.paper }}>
        <div style={{ display: "flex" }}>
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setSub(t.id)}
              style={{
                flex: 1, padding: "16px 0", background: "transparent", border: "none",
                borderBottom: sub === t.id ? `2px solid ${C.ochre}` : "2px solid transparent",
                color: sub === t.id ? C.ink : C.inkMute,
                fontSize: 11, fontWeight: 700, letterSpacing: 1.5, fontFamily: "inherit",
                cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              }}
              aria-label={`${t.label} sub-tab`}
            >
              <span aria-hidden="true">{t.icon}</span>{t.label.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      <div style={{ flex: 1, overflowY: "auto", paddingBottom: 80 }}>
        {sub === "vo2"   && <VO2Screen />}
        {sub === "zone2" && <Zone2Screen />}
      </div>
    </div>
  );
}
