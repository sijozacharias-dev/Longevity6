"use client";
import { useState } from "react";
import { useComposedState, useStoreActions } from "@/lib/store";
import { C } from "@/lib/colors";
import { Eyebrow, Serif } from "./ui/Primitives";

export function NourCare() {
  const state   = useComposedState();
  const actions = useStoreActions();
  const [activeAction, setActiveAction] = useState<string | null>(null);

  const memory    = state.nourMemory;
  const queue     = state.authorizationQueue;
  const completed = state.completedActions;
  const physician = state.carePhysician;

  const pending    = queue.filter(a => a.status === "pending_physician_review");
  const authorized = queue.filter(a => a.status === "physician_authorized");
  const modified   = queue.filter(a => a.status === "physician_modified");
  const declined   = queue.filter(a => a.status === "physician_declined");

  const requestAuth = (item: { type: string; item: string; rationale: string }) => {
    actions.requestAuthorization({ ...item, requestedDay: state.day });
    setActiveAction(null);
  };

  const demoApprove = (id: string) => {
    actions.approveAuthorization(id, `${physician.name} (${physician.license})`, state.day, "Approved as recommended.");
  };

  const CAPABILITIES = [
    { id: "order_labs",    icon: "🧪", title: "Quarterly bloodwork panel",   desc: "22-marker longevity panel · M42 Cleveland Clinic", color: C.oasis },
    { id: "dispatch_supp", icon: "💊", title: "OTC supplement protocol",     desc: "Evidence-based categories at standard ranges",     color: C.gold },
    { id: "book_cpet",     icon: "🏥", title: "Clinical CPET booking",       desc: "Gold-standard VO₂ max test",                      color: C.pulse },
    { id: "escalate",      icon: "👨‍⚕️", title: "Direct physician consult", desc: `Schedule a session with ${physician.name}`,       color: C.ochreDeep },
  ];

  return (
    <div style={{ padding: "20px 24px", background: C.paper }}>
      {/* Governance header */}
      <div style={{ padding: "14px 16px", background: C.surface, border: `1px solid ${C.oasis}30`, borderLeft: `3px solid ${C.oasis}`, marginBottom: 18 }}>
        <Eyebrow color={C.oasis}>CLINICAL ANALYST · SUPERVISED PHYSICIAN MODEL</Eyebrow>
        <div style={{ fontSize: 12, color: C.inkSoft, lineHeight: 1.5, marginTop: 6 }}>
          Dr. Nour explains and suggests — never prescribes independently. Every clinical action is countersigned by <strong style={{ color: C.ink }}>{physician.name}</strong> · {physician.specialty}
        </div>
        <div style={{ fontSize: 10, color: C.inkMute, marginTop: 3 }}>{physician.facility} · License {physician.license}</div>
      </div>

      {/* Capabilities */}
      <Eyebrow color={C.inkMute}>ACTIONS YOU CAN PREPARE</Eyebrow>
      <div style={{ fontSize: 11, color: C.inkMute, marginTop: 4, marginBottom: 8, fontStyle: "italic", lineHeight: 1.5 }}>
        Each item below is a request for {physician.name}&apos;s sign-off — not an order.
      </div>
      <div style={{ marginTop: 8, marginBottom: 18, display: "grid", gap: 6 }}>
        {CAPABILITIES.map(cap => (
          <button
            key={cap.id}
            onClick={() => setActiveAction(cap.id)}
            style={{
              padding: "14px 16px", background: C.surface,
              border: `1px solid ${C.border}`, borderLeft: `3px solid ${cap.color}`,
              display: "flex", alignItems: "center", gap: 14,
              cursor: "pointer", fontFamily: "inherit", textAlign: "left", width: "100%",
            }}
            aria-label={`Prepare ${cap.title} for physician review`}
          >
            <span style={{ fontSize: 22 }} aria-hidden="true">{cap.icon}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 15, fontWeight: 600, color: C.ink, fontStyle: "italic" }}>{cap.title}</div>
              <div style={{ fontSize: 11, color: C.inkMute, marginTop: 2 }}>{cap.desc}</div>
            </div>
            <span style={{ color: cap.color, fontSize: 16 }} aria-hidden="true">→</span>
          </button>
        ))}
      </div>

      {/* Pending */}
      {pending.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <Eyebrow color={C.ochre}>⌛ AWAITING {physician.name.toUpperCase()}&apos;S REVIEW · {pending.length}</Eyebrow>
          <div style={{ marginTop: 8 }}>
            {pending.map(a => (
              <div key={a.id} style={{ padding: "14px 16px", background: `${C.ochre}10`, border: `1px solid ${C.ochre}40`, borderLeft: `3px solid ${C.ochre}`, marginBottom: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 14, fontWeight: 600, color: C.ink, fontStyle: "italic" }}>{a.item}</div>
                    <div style={{ fontSize: 10, color: C.inkMute, marginTop: 3 }}>Requested Day {a.requestedDay} · {a.requestedBy}</div>
                    {a.rationale && (
                      <div style={{ marginTop: 8, padding: "8px 10px", background: C.surface, fontSize: 11, color: C.inkSoft, lineHeight: 1.5, fontStyle: "italic", borderLeft: `2px solid ${C.ochre}` }}>
                        <strong style={{ color: C.ochreDeep, fontStyle: "normal", letterSpacing: 1, fontSize: 9 }}>RATIONALE · </strong>{a.rationale}
                      </div>
                    )}
                  </div>
                  <span style={{ fontSize: 9, color: C.ochreDeep, letterSpacing: 1.5, fontWeight: 700, padding: "3px 8px", background: `${C.ochre}25`, whiteSpace: "nowrap" }}>PENDING</span>
                </div>
                <button onClick={() => demoApprove(a.id)} style={{
                  marginTop: 10, width: "100%", background: "transparent", color: C.inkMute,
                  border: `1px dashed ${C.borderLight}`, padding: "8px",
                  fontSize: 9, letterSpacing: 1.5, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
                }}>
                  ⓘ DEMO — SIMULATE PHYSICIAN APPROVAL
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Authorized */}
      {authorized.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <Eyebrow color={C.oasisLight}>✓ AUTHORISED BY PHYSICIAN · {authorized.length}</Eyebrow>
          <div style={{ marginTop: 8 }}>
            {authorized.map(a => (
              <div key={a.id} style={{ padding: "12px 14px", background: C.surface, border: `1px solid ${C.borderLight}`, borderLeft: `3px solid ${C.oasis}`, marginBottom: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 14, fontWeight: 600, color: C.ink, fontStyle: "italic" }}>{a.item}</div>
                    <div style={{ fontSize: 10, color: C.inkMute, marginTop: 2 }}>Authorised Day {a.reviewedDay} by {a.reviewedBy}</div>
                    {a.reviewNote && <div style={{ marginTop: 6, fontSize: 11, color: C.inkSoft, fontStyle: "italic" }}>&ldquo;{a.reviewNote}&rdquo;</div>}
                  </div>
                  <span style={{ fontSize: 9, color: C.oasis, letterSpacing: 1.5, fontWeight: 700, padding: "3px 8px", background: `${C.oasis}15` }}>AUTHORISED</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Declined */}
      {declined.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <Eyebrow color={C.pulse}>✗ DECLINED · {declined.length}</Eyebrow>
          <div style={{ marginTop: 8 }}>
            {declined.map(a => (
              <div key={a.id} style={{ padding: "12px 14px", background: C.surface, border: `1px solid ${C.borderLight}`, borderLeft: `3px solid ${C.pulse}`, marginBottom: 6 }}>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 14, fontWeight: 600, color: C.ink, fontStyle: "italic", opacity: 0.85 }}>{a.item}</div>
                <div style={{ fontSize: 10, color: C.inkMute, marginTop: 2 }}>Declined Day {a.reviewedDay} by {a.reviewedBy}</div>
                {a.reviewNote && <div style={{ fontSize: 11, color: C.inkSoft, marginTop: 6, fontStyle: "italic" }}>&ldquo;{a.reviewNote}&rdquo;</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Completed history */}
      {completed.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <Eyebrow color={C.oasisLight}>✓ COMPLETED · {completed.length}</Eyebrow>
          <div style={{ marginTop: 8 }}>
            {completed.map((a, i) => (
              <div key={i} style={{ padding: "12px 14px", background: C.surface, border: `1px solid ${C.borderLight}`, borderLeft: `3px solid ${C.oasis}`, marginBottom: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 14, fontWeight: 600, color: C.ink, fontStyle: "italic" }}>{a.item}</div>
                    <div style={{ fontSize: 10, color: C.inkMute, marginTop: 2 }}>Day {a.day} · {a.source}{a.authorizedBy ? ` · authorised by ${a.authorizedBy}` : ""}</div>
                  </div>
                  <span style={{ fontSize: 10, color: C.oasis, letterSpacing: 1, fontWeight: 700 }}>{a.status.toUpperCase()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clinical memory */}
      <Eyebrow color={C.inkMute}>🧠 CLINICAL MEMORY · {memory.notes.length} ENTRIES</Eyebrow>
      <div style={{ fontSize: 11, color: C.inkMute, marginTop: 4, marginBottom: 8, fontStyle: "italic" }}>
        Persistent notes Dr. Nour maintains across all sessions · audit-logged · reviewable by {physician.name}
      </div>
      <div style={{ marginBottom: 18 }}>
        {memory.notes.map((n, i) => (
          <div key={i} style={{ padding: "12px 14px", background: C.surface, border: `1px solid ${C.borderLight}`, marginBottom: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
              <span style={{ fontSize: 9, color: C.inkMute, letterSpacing: 1.5, fontWeight: 700, padding: "2px 6px", background: C.surfaceMute }}>{n.type.toUpperCase()}</span>
              <span style={{ fontSize: 9, color: C.inkMute, letterSpacing: 1 }}>DAY {n.day}</span>
            </div>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 14, color: C.inkSoft, lineHeight: 1.5, fontStyle: "italic" }}>{n.text}</div>
          </div>
        ))}
      </div>

      {/* Governance */}
      <div style={{ padding: "14px 16px", background: C.surfaceMute, border: `1px solid ${C.borderLight}` }}>
        <Eyebrow color={C.inkMute}>⚖️ CLINICAL GOVERNANCE</Eyebrow>
        <div style={{ fontSize: 11, color: C.inkSoft, lineHeight: 1.6, marginTop: 6 }}>
          Dr. Nour is a Clinical Analyst — not a prescriber. Every clinical action is reviewed and signed off by {physician.name} ({physician.license}) before execution. PHI redacted before AI processing. Audit trail retained per UAE PDPL Federal Decree-Law 45/2021.
        </div>
      </div>

      {/* ── Action modals ──────────────────────────────────────── */}
      {activeAction && (
        <div
          onClick={() => setActiveAction(null)}
          style={{ position: "fixed", inset: 0, background: "rgba(31,26,20,0.6)", zIndex: 100, display: "flex", alignItems: "flex-end", justifyContent: "center" }}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{ background: C.paper, maxWidth: 460, width: "100%", padding: "24px 24px 32px", borderTop: `3px solid ${C.ink}`, maxHeight: "85vh", overflowY: "auto" }}
          >
            {activeAction === "order_labs" && (
              <>
                <Eyebrow color={C.oasis}>🧪 PREPARE LAB ORDER FOR REVIEW</Eyebrow>
                <Serif size={22}><em style={{ fontStyle: "italic", color: C.ochreDeep }}>Quarterly longevity panel</em></Serif>
                <p style={{ fontSize: 13, color: C.inkSoft, lineHeight: 1.6, marginTop: 10 }}>22 markers including ApoB, Lp(a), HOMA-IR, Omega-3 Index, PhenoAge panel. If authorised by {physician.name}, drawn at M42 Cleveland Clinic with results in 48 hours.</p>
                <div style={{ marginTop: 10, padding: "12px 14px", background: C.surface, border: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 12, color: C.inkSoft }}>Cost (Resilient tier)</span>
                  <span style={{ fontSize: 12, color: C.ink, fontWeight: 700 }}>AED 1,200 · 70% covered</span>
                </div>
                <button
                  onClick={() => requestAuth({ type: "lab_order", item: "Quarterly 22-marker longevity panel", rationale: "90 days since last panel. Standard cadence for biomarker response tracking." })}
                  style={{ width: "100%", marginTop: 16, background: C.ink, color: C.paper, border: "none", padding: "16px", fontSize: 13, fontWeight: 700, letterSpacing: 1.5, cursor: "pointer", fontFamily: "inherit" }}
                >
                  SEND TO {physician.name.toUpperCase()} FOR AUTHORISATION
                </button>
              </>
            )}

            {activeAction === "dispatch_supp" && (
              <>
                <Eyebrow color={C.gold}>💊 PREPARE SUPPLEMENT PROTOCOL FOR REVIEW</Eyebrow>
                <Serif size={22}><em style={{ fontStyle: "italic", color: C.ochreDeep }}>OTC supplement categories</em></Serif>
                <p style={{ fontSize: 13, color: C.inkSoft, lineHeight: 1.6, marginTop: 10 }}>Dr. Nour recommends these categories based on your panel. {physician.name} will confirm brands and dosing before dispatch.</p>
                <div style={{ marginTop: 14 }}>
                  {[
                    { name: "Omega-3 EPA+DHA", target: "Omega-3 Index 5.8% → 8%", price: "AED 145" },
                    { name: "Vitamin D3 + K2",  target: "Vit D 52 → 100 nmol/L",  price: "AED 85"  },
                    { name: "Magnesium Glycinate", target: "Sleep + recovery",     price: "AED 95"  },
                  ].map((s, i) => (
                    <div key={i} style={{ padding: "10px 12px", background: C.surface, border: `1px solid ${C.border}`, marginBottom: 6, display: "flex", justifyContent: "space-between" }}>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: C.ink }}>{s.name}</div>
                        <div style={{ fontSize: 10, color: C.inkMute, marginTop: 2, fontStyle: "italic" }}>{s.target}</div>
                      </div>
                      <div style={{ fontSize: 12, color: C.ink, fontWeight: 700 }}>{s.price}</div>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => requestAuth({ type: "supplement_request", item: "OTC supplement protocol — Omega-3 + D3+K2 + Magnesium", rationale: "Vit D 52 (target >100), Omega-3 Index 5.8% (target >8%), Mg supports sleep architecture." })}
                  style={{ width: "100%", marginTop: 14, background: C.gold, color: C.paper, border: "none", padding: "16px", fontSize: 13, fontWeight: 700, letterSpacing: 1.5, cursor: "pointer", fontFamily: "inherit" }}
                >
                  SEND TO {physician.name.toUpperCase()} FOR AUTHORISATION
                </button>
              </>
            )}

            {activeAction === "book_cpet" && (
              <>
                <Eyebrow color={C.pulse}>🏥 PREPARE CPET BOOKING FOR REVIEW</Eyebrow>
                <Serif size={22}><em style={{ fontStyle: "italic", color: C.ochreDeep }}>Cleveland Clinic Abu Dhabi</em></Serif>
                <p style={{ fontSize: 13, color: C.inkSoft, lineHeight: 1.6, marginTop: 10 }}>60-minute cardiopulmonary exercise test. Mask-based gas exchange — gold standard at ±3% accuracy. {physician.name} reviews indication before booking.</p>
                <button
                  onClick={() => requestAuth({ type: "cpet_booking", item: "Clinical CPET — Cleveland Clinic Abu Dhabi", rationale: "Cooper field test carries ±10% error. Lab CPET provides AT/RER data unavailable from Cooper." })}
                  style={{ width: "100%", marginTop: 16, background: C.ink, color: C.paper, border: "none", padding: "16px", fontSize: 13, fontWeight: 700, letterSpacing: 1.5, cursor: "pointer", fontFamily: "inherit" }}
                >
                  SEND TO {physician.name.toUpperCase()} FOR AUTHORISATION
                </button>
              </>
            )}

            {activeAction === "escalate" && (
              <>
                <Eyebrow color={C.pulse}>👨‍⚕️ REQUEST DIRECT CONSULTATION</Eyebrow>
                <Serif size={22}><em style={{ fontStyle: "italic", color: C.ochreDeep }}>{physician.name}</em></Serif>
                <p style={{ fontSize: 13, color: C.inkSoft, lineHeight: 1.6, marginTop: 10 }}>{physician.specialty} · {physician.facility}</p>
                <button
                  onClick={() => requestAuth({ type: "physician_consult", item: `Consultation with ${physician.name}`, rationale: "Patient-initiated escalation." })}
                  style={{ width: "100%", marginTop: 14, background: C.pulse, color: C.paper, border: "none", padding: "16px", fontSize: 13, fontWeight: 700, letterSpacing: 1.5, cursor: "pointer", fontFamily: "inherit" }}
                >
                  REQUEST CONSULTATION SLOT
                </button>
              </>
            )}

            <button onClick={() => setActiveAction(null)} style={{ width: "100%", marginTop: 6, background: "transparent", color: C.inkMute, border: "none", padding: "10px", fontSize: 12, fontFamily: "inherit", cursor: "pointer" }} aria-label="Close">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
