"use client";
import { useState } from "react";
import { useComposedState } from "@/lib/store";
import { C } from "@/lib/colors";
import { NourChat }   from "./NourChat";
import { NourCare }   from "./NourCare";
import { LabReport }  from "./LabReport";

export function NourScreen() {
  const [sub, setSub] = useState<"chat" | "care" | "labs">("chat");
  const state         = useComposedState();
  const labs          = state.labs;
  const physician     = state.carePhysician;
  const pendingCount  = state.authorizationQueue.filter(a => a.status === "pending_physician_review").length;

  const TABS = [
    { id: "chat" as const, label: "Chat",                                     icon: "💬", badge: 0 },
    { id: "care" as const, label: "Care",                                     icon: "🩺", badge: pendingCount },
    { id: "labs" as const, label: labs.analyzed ? `Labs · ${labs.grade}` : "Labs", icon: "🧪", badge: 0 },
  ];

  return (
    <div style={{ background: C.paper, display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ padding: "16px 24px 0", borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, paddingBottom: 12 }}>
          <div style={{ width: 42, height: 42, background: `linear-gradient(135deg,${C.oasis},${C.oasisLight})`, color: C.paper, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }} aria-hidden="true">🌿</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 20, fontWeight: 600, color: C.ink, fontStyle: "italic" }}>Dr. Nour</div>
            <div style={{ fontSize: 10, color: C.inkMute }}>Clinical Analyst · supervised by {physician.name} · {state.nourMemory.sessionsCount} sessions</div>
          </div>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: C.oasis }} aria-hidden="true" />
        </div>
        {/* Sub-tabs */}
        <div style={{ display: "flex" }}>
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setSub(t.id)}
              style={{
                flex: 1, padding: "10px 0", background: "transparent", border: "none",
                borderBottom: sub === t.id ? `2px solid ${C.ochre}` : "2px solid transparent",
                color: sub === t.id ? C.ink : C.inkMute, fontSize: 11, fontWeight: 700,
                letterSpacing: 1, fontFamily: "inherit", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6, position: "relative",
              }}
              aria-label={`${t.label} sub-tab${t.badge ? `, ${t.badge} pending` : ""}`}
            >
              <span aria-hidden="true">{t.icon}</span>{t.label.toUpperCase()}
              {t.badge > 0 && (
                <span style={{
                  position: "absolute", top: 6, right: "calc(50% - 28px)",
                  width: 14, height: 14, borderRadius: "50%", background: C.pulse,
                  color: C.paper, fontSize: 8, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700,
                }}>
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
      <div style={{ flex: 1, overflowY: "auto" }}>
        {sub === "chat" && <NourChat />}
        {sub === "care" && <NourCare />}
        {sub === "labs" && <LabReport />}
      </div>
    </div>
  );
}
