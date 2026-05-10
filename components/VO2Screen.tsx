"use client";
import { useState, useEffect, useRef } from "react";
import { useComposedState, useStoreActions } from "@/lib/store";
import { vo2Percentile, vo2Tier, cardioAge, vo2FromCooper } from "@/lib/computations";
import { C } from "@/lib/colors";
import { Eyebrow, Serif } from "./ui/Primitives";

export function VO2Screen() {
  const state   = useComposedState();
  const actions = useStoreActions();
  const vo2    = state.vo2;
  const current = vo2.current;
  const pct    = vo2Percentile(current);
  const tier   = vo2Tier(pct);
  const cAge   = cardioAge(current, state.chronAge);

  const [view, setView]             = useState<"dashboard" | "cooper">("dashboard");
  const [cooperPhase, setCooperPhase] = useState<"ready" | "running" | "input">("ready");
  const [elapsed, setElapsed]       = useState(0);
  const [distance, setDistance]     = useState("");
  const [bookingCpet, setBookingCpet] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startCooper = () => {
    setCooperPhase("running");
    setElapsed(0);
    timerRef.current = setInterval(() => {
      setElapsed(p => {
        if (p >= 720) { clearInterval(timerRef.current!); setCooperPhase("input"); return 720; }
        return p + 1;
      });
    }, 1000);
  };

  const stopCooper = () => { clearInterval(timerRef.current!); setCooperPhase("input"); };

  const submitCooper = () => {
    const m = parseFloat(distance);
    if (!m || m < 100) return;
    const newVo2 = parseFloat(vo2FromCooper(m).toFixed(1));
    actions.updateVO2({
      current: newVo2,
      source: "cooper",
      lastUpdated: "Just now",
      cooperTests: [...vo2.cooperTests, { date: `Day ${state.day}`, distance: m, vo2: newVo2 }],
      history: [...vo2.history, { day: state.day, value: newVo2 }],
    });
    setView("dashboard");
    setCooperPhase("ready");
    setDistance("");
    setElapsed(0);
  };

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  /* ── Cooper views ───────────────────────────────────────── */
  if (view === "cooper") {
    const remaining = 720 - elapsed;
    const mins = Math.floor(remaining / 60);
    const secs = remaining % 60;

    if (cooperPhase === "ready") return (
      <div style={{ padding: "32px 24px", background: C.paper, minHeight: "100%" }}>
        <button onClick={() => setView("dashboard")} style={{ background: "transparent", border: "none", color: C.inkMute, fontSize: 13, fontFamily: "inherit", cursor: "pointer", marginBottom: 20 }}>← Back</button>
        <Eyebrow>COOPER TEST · 12 MINUTES</Eyebrow>
        <Serif size={28}><em style={{ fontStyle: "italic", color: C.ochreDeep }}>Run as far as you can</em><br />in 12 minutes.</Serif>
        <div style={{ marginTop: 20, padding: "16px 18px", background: C.surface, border: `1px solid ${C.border}` }}>
          <div style={{ fontSize: 11, color: C.inkMute, letterSpacing: 1.5, fontWeight: 700, marginBottom: 10 }}>BEFORE YOU START</div>
          {["Use a 400m track or treadmill", "Warm up 5 min at easy pace", "Maintain steady, sustainable effort", "Record total distance in meters"].map((t, i) => (
            <div key={i} style={{ display: "flex", gap: 10, padding: "6px 0", fontSize: 13, color: C.inkSoft }}>
              <span style={{ color: C.ochre, fontWeight: 700 }}>{i + 1}.</span> {t}
            </div>
          ))}
        </div>
        <button onClick={startCooper} style={{ width: "100%", marginTop: 24, background: C.ochre, color: C.paper, border: "none", padding: "18px", fontSize: 13, fontWeight: 700, letterSpacing: 1.5, cursor: "pointer", fontFamily: "inherit" }}>
          BEGIN 12-MINUTE TEST
        </button>
      </div>
    );

    if (cooperPhase === "running") return (
      <div style={{ padding: "60px 24px", background: C.paper, minHeight: "100%", textAlign: "center" }}>
        <Eyebrow color={C.pulse}>COOPER TEST · ACTIVE</Eyebrow>
        <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 120, fontWeight: 600, color: C.ink, lineHeight: 1, letterSpacing: -3, marginTop: 20 }}>
          {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
        </div>
        <div style={{ fontSize: 12, color: C.inkMute, letterSpacing: 2, marginTop: 8 }}>REMAINING</div>
        <div style={{ marginTop: 30, height: 4, background: C.borderLight, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${(elapsed / 720) * 100}%`, background: C.ochre, transition: "width 1s linear" }} />
        </div>
        <button onClick={stopCooper} style={{ marginTop: 40, background: "transparent", color: C.inkMute, border: `1px solid ${C.border}`, padding: "12px 28px", fontSize: 11, fontWeight: 700, letterSpacing: 1.5, cursor: "pointer", fontFamily: "inherit" }}>
          STOP EARLY
        </button>
      </div>
    );

    if (cooperPhase === "input") {
      const m = parseFloat(distance) || 0;
      const liveVO2 = m > 100 ? vo2FromCooper(m).toFixed(1) : "—";
      const liveTier = m > 100 ? vo2Tier(vo2Percentile(parseFloat(liveVO2))) : null;
      return (
        <div style={{ padding: "40px 24px", background: C.paper, minHeight: "100%" }}>
          <Eyebrow color={C.oasis}>TEST COMPLETE · ENTER DISTANCE</Eyebrow>
          <Serif size={26}><em style={{ fontStyle: "italic" }}>How far did you go?</em></Serif>
          <div style={{ marginTop: 24, padding: "24px 20px", background: C.surface, border: `1px solid ${C.border}`, textAlign: "center" }}>
            <input
              type="number" value={distance} onChange={e => setDistance(e.target.value)} placeholder="2400"
              style={{ width: "100%", fontSize: 48, fontFamily: "'Cormorant Garamond', serif", fontWeight: 600, color: C.ink, textAlign: "center", border: "none", outline: "none", background: "transparent" }}
              aria-label="Distance in meters"
            />
            <div style={{ fontSize: 11, color: C.inkMute, letterSpacing: 2, marginTop: 4 }}>METERS</div>
          </div>
          {liveTier && m > 100 && (
            <div style={{ marginTop: 16, padding: "18px 20px", background: liveTier.color + "08", border: `1px solid ${liveTier.color}30`, textAlign: "center" }}>
              <Eyebrow color={liveTier.color}>YOUR VO₂ MAX</Eyebrow>
              <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 48, fontWeight: 600, color: liveTier.color, lineHeight: 1, marginTop: 6 }}>{liveVO2}</div>
              <div style={{ marginTop: 10, fontFamily: "'Cormorant Garamond', serif", fontSize: 16, color: liveTier.color, fontStyle: "italic" }}>{liveTier.name}</div>
            </div>
          )}
          <button onClick={submitCooper} disabled={m < 100} style={{ width: "100%", marginTop: 24, background: m < 100 ? C.border : C.oasis, color: C.paper, border: "none", padding: "18px", fontSize: 13, fontWeight: 700, letterSpacing: 1.5, cursor: m < 100 ? "default" : "pointer", fontFamily: "inherit" }}>
            SAVE RESULT
          </button>
        </div>
      );
    }
  }

  /* ── Dashboard ──────────────────────────────────────────── */
  return (
    <div style={{ background: C.paper, paddingBottom: 30 }}>
      <div style={{ padding: "24px 24px 16px", textAlign: "center" }}>
        <Eyebrow color={tier.color}>VO₂ MAX · YOUR ENGINE</Eyebrow>
        <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 110, fontWeight: 600, color: C.ink, lineHeight: 1, letterSpacing: -3, marginTop: 6 }}>{current.toFixed(1)}</div>
        <div style={{ fontSize: 11, color: C.inkMute, letterSpacing: 2, marginTop: 4 }}>ml/kg/min</div>
        <div style={{ marginTop: 10, display: "inline-block", padding: "4px 14px", border: `1px solid ${tier.color}50`, fontSize: 10, color: tier.color, letterSpacing: 2, fontWeight: 700 }}>
          {tier.name.toUpperCase()} · {tier.range.toUpperCase()}
        </div>
      </div>

      <div style={{ padding: "0 24px 16px" }}>
        <div style={{ padding: "16px 18px", background: C.ink, color: C.paper, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <Eyebrow color={C.gold}>CARDIOVASCULAR AGE</Eyebrow>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 13, color: C.inkLight, marginTop: 4, fontStyle: "italic" }}>
              Your heart belongs to a {cAge}-year-old
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 42, fontWeight: 600, color: C.gold, lineHeight: 1 }}>{cAge}</div>
            <div style={{ fontSize: 10, color: C.inkLight, marginTop: 4 }}>
              {state.chronAge - cAge >= 0 ? `−${state.chronAge - cAge}` : `+${cAge - state.chronAge}`} yr
            </div>
          </div>
        </div>
      </div>

      <div style={{ padding: "0 24px 16px" }}>
        <div style={{ padding: "18px 20px", background: `${tier.color}08`, border: `1px solid ${tier.color}30`, borderLeft: `3px solid ${tier.color}` }}>
          <Eyebrow color={tier.color}>MORTALITY ADVANTAGE</Eyebrow>
          <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 15, color: C.inkSoft, lineHeight: 1.6, marginTop: 8, fontStyle: "italic" }}>
            At your VO₂ max, you have <strong style={{ color: tier.color, fontStyle: "normal" }}>5.04× lower all-cause mortality</strong> than someone in the bottom quintile.
          </p>
          <div style={{ marginTop: 10, fontSize: 10, color: C.inkMute, fontStyle: "italic" }}>Source: Mandsager et al., JAMA 2018 (n=122,007)</div>
        </div>
      </div>

      <div style={{ padding: "0 24px 16px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <button
          onClick={() => { setView("cooper"); setCooperPhase("ready"); }}
          style={{ background: C.ochre, color: C.paper, border: "none", padding: "16px 12px", cursor: "pointer", fontFamily: "inherit" }}
        >
          <div style={{ fontSize: 9, letterSpacing: 1.5, opacity: 0.85, fontWeight: 700, marginBottom: 4 }}>SELF TEST</div>
          <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 16, fontWeight: 600, fontStyle: "italic" }}>Cooper 12-min</div>
        </button>
        <button
          onClick={() => setBookingCpet(true)}
          style={{ background: C.ink, color: C.paper, border: "none", padding: "16px 12px", cursor: "pointer", fontFamily: "inherit" }}
        >
          <div style={{ fontSize: 9, letterSpacing: 1.5, opacity: 0.85, fontWeight: 700, marginBottom: 4 }}>CLINICAL</div>
          <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 16, fontWeight: 600, fontStyle: "italic" }}>Book CPET</div>
        </button>
      </div>

      {/* History chart */}
      {vo2.history.length > 1 && (
        <div style={{ padding: "0 24px 16px" }}>
          <div style={{ padding: "16px 18px", background: C.surface, border: `1px solid ${C.border}` }}>
            <Eyebrow color={C.inkMute}>VO₂ TREND · {vo2.history.length} READINGS</Eyebrow>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 4, marginTop: 12, height: 60 }}>
              {vo2.history.map((h, i) => {
                const maxV = Math.max(...vo2.history.map(x => x.value));
                const minV = Math.min(...vo2.history.map(x => x.value));
                const range = maxV - minV || 1;
                const height = 12 + ((h.value - minV) / range) * 48;
                return (
                  <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                    <div style={{ width: "100%", height, background: i === vo2.history.length - 1 ? C.oasis : `${C.oasis}40` }} />
                    <div style={{ fontSize: 8, color: C.inkMute }}>D{h.day}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {bookingCpet && (
        <div onClick={() => setBookingCpet(false)} style={{ position: "fixed", inset: 0, background: "rgba(31,26,20,0.6)", zIndex: 100, display: "flex", alignItems: "flex-end", justifyContent: "center" }} role="dialog" aria-modal="true">
          <div onClick={e => e.stopPropagation()} style={{ background: C.paper, maxWidth: 460, width: "100%", padding: "24px 24px 32px", borderTop: `3px solid ${C.ink}` }}>
            <Eyebrow>CLINICAL CPET BOOKING</Eyebrow>
            <Serif size={22}><em style={{ fontStyle: "italic", color: C.ochreDeep }}>Cleveland Clinic Abu Dhabi</em></Serif>
            <p style={{ fontSize: 13, color: C.inkSoft, lineHeight: 1.6, marginTop: 10 }}>60-minute CPET. Mask-based gas exchange. ±3% accuracy. Book via the Care tab for physician sign-off.</p>
            <button onClick={() => setBookingCpet(false)} style={{ width: "100%", marginTop: 16, background: C.ink, color: C.paper, border: "none", padding: "16px", fontSize: 13, fontWeight: 700, letterSpacing: 1.5, cursor: "pointer", fontFamily: "inherit" }}>
              GO TO CARE TAB →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
