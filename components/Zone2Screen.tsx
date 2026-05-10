"use client";
import { useState, useEffect, useRef } from "react";
import { useComposedState } from "@/lib/store";
import { C } from "@/lib/colors";
import { Eyebrow, Serif } from "./ui/Primitives";

const Z2_MODALITIES = [
  { id: "incline_walk", name: "Incline Walk",      icon: "🚶", desc: "Treadmill at 12% grade, conversational pace", duration: 45, rpe: "5-6 / 10", coach: "Coach Hamad", setup: "Treadmill incline 10-15%, speed 4.5-5.5 km/h", why: "Lowest impact entry to Zone 2. Perfect for desk workers. Targets glute medius and posterior chain.", cue: "If you can sing — increase. If you can't speak in sentences — slow down.", color: "#5B6FB8" },
  { id: "indoor_cycle", name: "Indoor Cycle",      icon: "🚴", desc: "Steady spin at moderate resistance",          duration: 45, rpe: "5-6 / 10", coach: "Coach Aisha", setup: "Resistance level 6-8, cadence 80-90 rpm", why: "Highest mitochondrial density gain per minute. Joint-friendly. Easy to monitor HR.", cue: "Quiet legs. Smooth cadence. Hold the breath rhythm.", color: "#1F4D3A" },
  { id: "jog_walk",     name: "Jog-Walk Ladder",   icon: "🏃", desc: "4 min jog, 1 min walk × 9 cycles",           duration: 45, rpe: "5-7 / 10", coach: "Coach Omar", setup: "Outdoor or treadmill. Jog 8-9 km/h, walk 5 km/h", why: "For Zone 2 transitioners. Walk breaks let lactate clear before threshold.", cue: "The jog should feel easy. The walk is recovery, not stop.", color: "#C4753D" },
  { id: "swim",         name: "Swim Continuous",   icon: "🏊", desc: "Steady freestyle, no rest",                   duration: 45, rpe: "5-6 / 10", coach: "Coach Layla", setup: "Pool. Freestyle. 30-second rest only every 400m if needed.", why: "Total-body Zone 2. Best recovery on training days for joints.", cue: "Long strokes. Bilateral breathing. Rhythm over speed.", color: "#2E6B53" },
] as const;

const WEEKLY_MINUTES = 95;
const WEEKLY_TARGET  = 150;

export function Zone2Screen() {
  const state = useComposedState();
  const chronAge = state.chronAge;

  const [view, setView]               = useState<"dashboard" | "session">("dashboard");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [phase, setPhase]             = useState<"warmup" | "main" | "cooldown" | "done">("warmup");
  const [elapsed, setElapsed]         = useState(0);
  const [hr, setHr]                   = useState(72);
  const [zone, setZone]               = useState<"warmup" | "main" | "cooldown">("warmup");
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const modality   = Z2_MODALITIES[selectedIdx];
  const maxHR      = 220 - chronAge;
  const z2Lower    = Math.round(maxHR * 0.60);
  const z2Upper    = Math.round(maxHR * 0.70);
  const totalSecs  = modality.duration * 60;
  const warmupSecs = 5 * 60;
  const cooldownSecs = 5 * 60;
  const mainSecs   = totalSecs - warmupSecs - cooldownSecs;

  const startSession = () => {
    setView("session");
    setPhase("warmup");
    setElapsed(0);
    setHr(72);
    timerRef.current = setInterval(() => {
      setElapsed(prev => {
        const next = prev + 1;
        if (next < warmupSecs) {
          setZone("warmup");
          setHr(h => Math.min(z2Lower - 5, h + 0.5));
        } else if (next < warmupSecs + mainSecs) {
          setZone("main");
          setHr(h => {
            const target = (z2Lower + z2Upper) / 2;
            const drift = (Math.random() - 0.5) * 2;
            return Math.max(z2Lower - 3, Math.min(z2Upper + 3, h + (target - h) * 0.05 + drift));
          });
        } else if (next < totalSecs) {
          setZone("cooldown");
          setHr(h => Math.max(85, h - 0.4));
        } else {
          clearInterval(timerRef.current!);
          setPhase("done");
          return totalSecs;
        }
        return next;
      });
    }, 1000);
  };

  const stopSession = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setView("dashboard");
    setPhase("warmup");
  };

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  const inZ2     = zone === "main" && hr >= z2Lower && hr <= z2Upper;
  const remaining = totalSecs - elapsed;
  const progress  = (elapsed / totalSecs) * 100;

  /* ── Session done ─────────────────────────────────────── */
  if (view === "session" && phase === "done") return (
    <div style={{ padding: "40px 24px", background: C.paper, minHeight: "100%", textAlign: "center" }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>🌿</div>
      <Eyebrow color={C.oasis}>SESSION COMPLETE</Eyebrow>
      <Serif size={32} italic color={C.oasis} style={{ marginTop: 8 }}>{modality.duration} minutes</Serif>
      <div style={{ fontSize: 13, color: C.inkMute, marginTop: 6, fontStyle: "italic" }}>{modality.name} · {modality.coach}</div>
      <div style={{ marginTop: 24, padding: "18px 20px", background: C.surface, border: `1px solid ${C.oasis}30` }}>
        <Eyebrow color={C.oasis}>WHAT JUST HAPPENED IN YOUR BODY</Eyebrow>
        <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 15, color: C.inkSoft, lineHeight: 1.7, marginTop: 10, fontStyle: "italic", textAlign: "left" }}>
          Your mitochondria received the PGC-1α signal to multiply. Fat oxidation enzymes upregulated. Your heart&apos;s stroke volume increased. Insulin sensitivity improved for the next 48 hours.
        </p>
      </div>
      <div style={{ marginTop: 14, padding: "14px 16px", background: `${C.gold}10`, borderLeft: `2px solid ${C.gold}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 11, color: C.inkSoft, fontWeight: 600 }}>Score earned today</div>
          <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 24, fontWeight: 600, color: C.goldDeep }}>+18 pts</div>
        </div>
      </div>
      <button onClick={() => { setView("dashboard"); setPhase("warmup"); }} style={{ width: "100%", marginTop: 24, background: C.ink, color: C.paper, border: "none", padding: "16px", fontSize: 13, fontWeight: 700, letterSpacing: 1.5, cursor: "pointer", fontFamily: "inherit" }}>
        RETURN TO DASHBOARD
      </button>
    </div>
  );

  /* ── Active session ───────────────────────────────────── */
  if (view === "session") return (
    <div style={{ background: C.paper, minHeight: "100%", display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "16px 20px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 9, color: zone === "main" ? C.oasis : C.ochre, letterSpacing: 2, fontWeight: 700 }}>{zone.toUpperCase()}</div>
          <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 14, color: C.ink, fontStyle: "italic" }}>{modality.name}</div>
        </div>
        <button onClick={stopSession} style={{ background: "transparent", border: `1px solid ${C.border}`, padding: "6px 12px", fontSize: 10, letterSpacing: 1, color: C.inkMute, fontFamily: "inherit", cursor: "pointer" }}>END</button>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "30px 20px" }}>
        <div style={{ position: "relative", width: 240, height: 240 }}>
          <svg width="240" height="240" viewBox="0 0 240 240">
            <circle cx="120" cy="120" r="100" fill="none" stroke={C.borderLight} strokeWidth="6" />
            <circle cx="120" cy="120" r="100" fill="none"
              stroke={inZ2 ? C.oasis : (zone === "warmup" || zone === "cooldown") ? C.ochre : C.pulse}
              strokeWidth="6"
              strokeDasharray={`${(progress / 100) * 628} 628`}
              strokeLinecap="round"
              transform="rotate(-90 120 120)"
              style={{ transition: "stroke-dasharray 1s linear, stroke 0.3s" }}
            />
          </svg>
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <div style={{ fontSize: 9, color: inZ2 ? C.oasis : C.ochre, letterSpacing: 2, fontWeight: 700 }}>HEART RATE</div>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 80, fontWeight: 600, color: C.ink, lineHeight: 1, marginTop: 4 }}>{Math.round(hr)}</div>
            <div style={{ fontSize: 11, color: C.inkMute, letterSpacing: 2, marginTop: 2 }}>BPM</div>
            <div style={{ marginTop: 14, padding: "4px 12px", background: inZ2 ? C.oasis : zone === "main" ? (hr < z2Lower ? C.ochre : C.pulse) : C.surfaceMute, color: (zone === "main" || inZ2) ? C.paper : C.inkMute, fontSize: 9, letterSpacing: 1.5, fontWeight: 700 }}>
              {zone === "warmup" ? "WARMING UP" : zone === "cooldown" ? "COOLING DOWN" : inZ2 ? "✓ ZONE 2 — PERFECT" : hr < z2Lower ? "↑ INCREASE PACE" : "↓ EASE OFF"}
            </div>
          </div>
        </div>
        <div style={{ marginTop: 24, fontFamily: "'Cormorant Garamond', serif", fontSize: 14, color: C.inkSoft, fontStyle: "italic", textAlign: "center" }}>
          Target: <strong style={{ color: C.oasis, fontStyle: "normal" }}>{z2Lower}–{z2Upper} bpm</strong>
        </div>
      </div>

      <div style={{ padding: "14px 20px", background: `${modality.color}08`, borderTop: `1px solid ${C.borderLight}`, borderBottom: `1px solid ${C.borderLight}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 26, height: 26, borderRadius: "50%", background: modality.color, color: C.paper, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700 }}>
            {modality.coach.split(" ")[1][0]}
          </div>
          <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 14, color: C.inkSoft, fontStyle: "italic", lineHeight: 1.4 }}>
            &ldquo;{modality.cue}&rdquo;
          </div>
        </div>
      </div>

      <div style={{ padding: "20px", background: C.surfaceMute }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div>
            <div style={{ fontSize: 9, color: C.inkMute, letterSpacing: 1.5, fontWeight: 700 }}>ELAPSED</div>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 24, fontWeight: 600, color: C.ink }}>
              {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 9, color: C.inkMute, letterSpacing: 1.5, fontWeight: 700 }}>REMAINING</div>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 24, fontWeight: 600, color: C.inkMute }}>
              {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}
            </div>
          </div>
        </div>
        <div style={{ height: 3, background: C.borderLight, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${progress}%`, background: zone === "main" ? C.oasis : C.ochre, transition: "width 1s linear" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, fontSize: 9, color: C.inkMute }}>
          <span>Warmup 5&apos;</span><span>Main {Math.round(mainSecs / 60)}&apos;</span><span>Cooldown 5&apos;</span>
        </div>
      </div>
    </div>
  );

  /* ── Dashboard ──────────────────────────────────────────── */
  return (
    <div style={{ background: C.paper, paddingBottom: 30 }}>
      <div style={{ padding: "24px 24px 12px" }}>
        <Eyebrow>ZONE 2 TRAINING</Eyebrow>
        <Serif size={24}>The intervention that<br /><em style={{ fontStyle: "italic", color: C.ochreDeep }}>builds your VO₂ max</em></Serif>
        <p style={{ fontSize: 12, color: C.inkSoft, marginTop: 10, lineHeight: 1.6, fontStyle: "italic", fontFamily: "'Cormorant Garamond', serif" }}>
          Sustained aerobic effort at lactate threshold 1. The single most evidence-backed longevity intervention.
        </p>
      </div>

      {/* Weekly progress */}
      <div style={{ padding: "0 24px 16px" }}>
        <div style={{ padding: "16px 18px", background: C.surface, border: `1px solid ${C.border}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
            <div>
              <Eyebrow color={C.oasis}>THIS WEEK · ZONE 2 MINUTES</Eyebrow>
              <div style={{ fontSize: 11, color: C.inkMute, marginTop: 4, fontStyle: "italic" }}>Target: {WEEKLY_TARGET} min/week</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 32, fontWeight: 600, color: WEEKLY_MINUTES >= WEEKLY_TARGET ? C.oasis : C.ochre, lineHeight: 1 }}>
                {WEEKLY_MINUTES}<span style={{ fontSize: 14, color: C.inkMute }}>/{WEEKLY_TARGET}</span>
              </div>
              <div style={{ fontSize: 9, color: C.inkMute, letterSpacing: 1, marginTop: 2 }}>MINUTES</div>
            </div>
          </div>
          <div style={{ height: 5, background: C.borderLight, overflow: "hidden", borderRadius: 2.5 }}>
            <div style={{ height: "100%", width: `${Math.min(100, (WEEKLY_MINUTES / WEEKLY_TARGET) * 100)}%`, background: WEEKLY_MINUTES >= WEEKLY_TARGET ? C.oasis : C.ochre, transition: "width 1s ease", borderRadius: 2.5 }} />
          </div>
          {WEEKLY_MINUTES < WEEKLY_TARGET && (
            <div style={{ marginTop: 8, fontSize: 11, color: C.inkSoft, fontStyle: "italic" }}>
              {WEEKLY_TARGET - WEEKLY_MINUTES} minutes to weekly target — one 45-min session does it.
            </div>
          )}
        </div>
      </div>

      {/* Zone numbers */}
      <div style={{ padding: "0 24px 16px" }}>
        <div style={{ background: C.ink, color: C.paper, padding: "18px 20px" }}>
          <Eyebrow color={C.gold}>YOUR ZONE 2 ZONE</Eyebrow>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", marginTop: 12, paddingTop: 12, borderTop: `1px solid ${C.inkSoft}` }}>
            {[
              { l: "TARGET HR", v: `${z2Lower}–${z2Upper}`, u: "BPM", c: C.gold },
              { l: "MAX HR",    v: `${maxHR}`,               u: "BPM", c: C.paper },
              { l: "DURATION",  v: "45-90",                  u: "MIN", c: C.paper },
            ].map((s, i) => (
              <div key={i} style={{ textAlign: "center", borderRight: i < 2 ? `1px solid ${C.inkSoft}` : "none", padding: "0 6px" }}>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 600, color: s.c, lineHeight: 1 }}>{s.v}</div>
                <div style={{ fontSize: 9, color: C.inkLight, marginTop: 3, letterSpacing: 1 }}>{s.u}</div>
                <div style={{ fontSize: 9, color: C.inkLight, marginTop: 3, letterSpacing: 1 }}>{s.l}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12, padding: "8px 10px", background: `${C.oasis}25`, fontSize: 13, color: C.paper, fontFamily: "'Cormorant Garamond', serif", fontStyle: "italic", lineHeight: 1.5 }}>
            &ldquo;Conversational pace. Hold a full sentence. If you can&apos;t speak — slow down. If you can sing — speed up.&rdquo;
          </div>
        </div>
      </div>

      {/* Modality picker */}
      <div style={{ padding: "0 24px 16px" }}>
        <Eyebrow color={C.inkMute}>CHOOSE YOUR MODALITY</Eyebrow>
        <div style={{ marginTop: 8 }}>
          {Z2_MODALITIES.map((m, i) => (
            <button key={m.id} onClick={() => setSelectedIdx(i)} style={{
              width: "100%", marginBottom: 6, padding: "14px 16px",
              background: selectedIdx === i ? `${m.color}10` : C.surface,
              border: `1px solid ${selectedIdx === i ? m.color : C.border}`, borderLeft: `3px solid ${m.color}`,
              cursor: "pointer", fontFamily: "inherit", textAlign: "left",
              display: "flex", alignItems: "center", gap: 14,
            }}>
              <span style={{ fontSize: 24 }} aria-hidden="true">{m.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 16, fontWeight: 600, color: C.ink, fontStyle: "italic" }}>{m.name}</div>
                <div style={{ fontSize: 11, color: C.inkMute, marginTop: 2 }}>{m.desc}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 11, color: m.color, fontWeight: 700 }}>{m.duration} min</div>
                <div style={{ fontSize: 9, color: C.inkMute, marginTop: 2, letterSpacing: 0.5 }}>RPE {m.rpe}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Selected modality detail */}
      <div style={{ padding: "0 24px 16px" }}>
        <div style={{ padding: "18px 20px", background: `${modality.color}08`, border: `1px solid ${modality.color}30` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <div style={{ width: 32, height: 32, borderRadius: "50%", background: modality.color, color: C.paper, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700 }}>
              {modality.coach.split(" ")[1][0]}
            </div>
            <div>
              <div style={{ fontSize: 9, color: C.inkMute, letterSpacing: 1, fontWeight: 700 }}>YOUR COACH</div>
              <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 14, color: C.ink, fontStyle: "italic" }}>{modality.coach}</div>
            </div>
          </div>
          <div style={{ padding: "10px 12px", background: C.surface, marginBottom: 8 }}>
            <div style={{ fontSize: 9, color: C.inkMute, letterSpacing: 1, fontWeight: 700, marginBottom: 4 }}>SETUP</div>
            <div style={{ fontSize: 12, color: C.inkSoft, lineHeight: 1.5 }}>{modality.setup}</div>
          </div>
          <div style={{ padding: "10px 12px", background: C.surface }}>
            <div style={{ fontSize: 9, color: C.inkMute, letterSpacing: 1, fontWeight: 700, marginBottom: 4 }}>WHY THIS MODALITY</div>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 13, color: C.inkSoft, fontStyle: "italic", lineHeight: 1.5 }}>{modality.why}</div>
          </div>
        </div>
      </div>

      <div style={{ padding: "0 24px" }}>
        <button onClick={startSession} style={{ width: "100%", background: C.ochre, color: C.paper, border: "none", padding: "18px", fontSize: 13, fontWeight: 700, letterSpacing: 1.5, cursor: "pointer", fontFamily: "inherit" }}>
          BEGIN {modality.duration}-MINUTE SESSION
        </button>
        <div style={{ marginTop: 8, fontSize: 10, color: C.inkMute, textAlign: "center", fontStyle: "italic" }}>
          Includes 5-min warmup · {modality.duration - 10}-min main set · 5-min cooldown
        </div>
      </div>
    </div>
  );
}
