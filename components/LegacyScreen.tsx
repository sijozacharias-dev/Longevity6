// @ts-nocheck
"use client";
import { useState } from "react";
import { useComposedState } from "@/lib/store";
import {
  getBiologicalAge, computeScore, computeFamilyHealth, computeMortalityClock,
  computePhenoAge, phenoAcceleration, phenoTier,
} from "@/lib/computations";
import { C, TIER_COLORS, TIER_ICONS } from "@/lib/colors";
import { Eyebrow, Serif, Stat } from "./ui/Primitives";

/* ══════════════════════════════════════════════════════════════
   FAMILY VIEW
   ══════════════════════════════════════════════════════════════ */
function FamilyView() {
  const state   = useComposedState();
  const fh      = computeFamilyHealth(state);
  const bioData = getBiologicalAge(state);
  const score   = computeScore(state);

  const me = { name: state.name, age: state.chronAge, bioAge: bioData.value, avatar: "👨", color: C.ink, score: score.total, relation: "You" };
  const wife = state.family.wife ? { ...state.family.wife, relation: "Wife" } : null;
  const sons = state.family.sons.map(s => ({ ...s, relation: "Son" }));
  const members = [me, ...(wife ? [wife] : []), ...sons];

  const totalProxyEarned = state.family.sons.reduce((sum, s) => sum + (parseFloat(s.projectedHealthspan) - s.age), 0);

  return (
    <div style={{ padding: "20px 24px" }}>
      {/* Hero */}
      <div style={{ background: `linear-gradient(135deg, ${C.oasis}, ${C.oasisLight})`, color: C.paper, padding: "22px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
          <div>
            <Eyebrow color={C.gold}>GENERATIONAL HEALTH SCORE</Eyebrow>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 13, color: "#FFFFFFCC", marginTop: 4, fontStyle: "italic" }}>
              The Al Mansoori family · weighted
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 54, fontWeight: 600, color: C.gold, lineHeight: 1 }}>{fh.familyScore}</div>
            <div style={{ fontSize: 9, color: "#FFFFFFAA", letterSpacing: 1.5, marginTop: 2 }}>OUT OF 100</div>
          </div>
        </div>
        <div style={{ paddingTop: 12, borderTop: "1px solid #FFFFFF25", display: "grid", gridTemplateColumns: "1fr 1fr" }}>
          <div style={{ textAlign: "center", borderRight: "1px solid #FFFFFF25" }}>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 24, fontWeight: 600, color: C.paper, lineHeight: 1 }}>
              {fh.familyHealthspan}<span style={{ fontSize: 14, color: "#FFFFFFAA" }}> yrs</span>
            </div>
            <div style={{ fontSize: 9, color: "#FFFFFFAA", letterSpacing: 1.5, marginTop: 4 }}>FAMILY HEALTHSPAN</div>
          </div>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 24, fontWeight: 600, color: C.gold, lineHeight: 1 }}>
              +{(0.4 * state.day).toFixed(1)}<span style={{ fontSize: 14, color: "#FFFFFFAA" }}> yrs</span>
            </div>
            <div style={{ fontSize: 9, color: "#FFFFFFAA", letterSpacing: 1.5, marginTop: 4 }}>ADDED TO SONS</div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 18 }}>
        <Eyebrow color={C.inkMute}>FAMILY MEMBERS</Eyebrow>
        {members.map((m, i) => (
          <div key={i} style={{ marginTop: 8, padding: "14px 16px", background: C.surface, border: `1px solid ${C.border}`, borderLeft: `3px solid ${m.color}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
              <div style={{ width: 42, height: 42, background: `${m.color}15`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }} aria-hidden="true">{m.avatar}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18, fontWeight: 600, color: C.ink, fontStyle: "italic" }}>{m.name}</div>
                <div style={{ fontSize: 11, color: C.inkMute, marginTop: 1 }}>{m.relation} · {m.age} years old</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 600, color: m.color, lineHeight: 1 }}>
                  {m.relation === "You" ? score.total : m.relation === "Wife" ? 71 : 80}
                </div>
                <div style={{ fontSize: 9, color: C.inkMute, letterSpacing: 1, marginTop: 2 }}>SCORE</div>
              </div>
            </div>
            {m.relation === "You" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", paddingTop: 10, borderTop: `1px solid ${C.borderLight}` }}>
                <Stat label="BIO AGE" value={m.bioAge.toFixed(1)} c={C.oasis} />
                <Stat label="VO₂" value={state.vo2.current.toFixed(1)} c={C.pulse} divider />
                <Stat label="STREAK" value={`${state.streak}d`} c={C.gold} divider />
              </div>
            )}
            {m.relation === "Wife" && wife && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", paddingTop: 10, borderTop: `1px solid ${C.borderLight}` }}>
                <Stat label="BIO AGE" value={wife.bioAge.toFixed(1)} c={C.oasis} />
                <Stat label="ACTIVITY" value={`${wife.activity}m/wk`} c={C.gold} divider />
              </div>
            )}
            {m.relation === "Son" && (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", paddingTop: 10, borderTop: `1px solid ${C.borderLight}` }}>
                  <Stat label="ACTIVE" value={`${m.activity}m/wk`} c={m.activity >= 150 ? C.oasis : C.ochre} />
                  <Stat label="HEALTHSPAN" value={m.projectedHealthspan} c={C.gold} divider />
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      <div style={{ marginTop: 20, padding: "16px 18px", background: C.surfaceMute, border: `1px solid ${C.borderLight}` }}>
        <Eyebrow color={C.inkMute}>HOW PROXY POINTS WORK</Eyebrow>
        <div style={{ marginTop: 8 }}>
          {[
            { icon: "👁️", t: "Pattern modelling", d: "Sons earn 0.5 pts/day for each parent maintaining a 7+ day streak" },
            { icon: "🏃", t: "Active inheritance", d: "Your Zone 2 sessions trigger family invitations they can join" },
            { icon: "📊", t: "Projection model",  d: "Family healthspan recalculates monthly based on observed habit transfer" },
          ].map((s, i) => (
            <div key={i} style={{ display: "flex", gap: 10, padding: "6px 0", fontSize: 12, color: C.inkSoft, lineHeight: 1.5 }}>
              <span style={{ fontSize: 14 }} aria-hidden="true">{s.icon}</span>
              <div><strong style={{ color: C.ink }}>{s.t}</strong> · {s.d}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   MORTALITY CLOCK VIEW
   ══════════════════════════════════════════════════════════════ */
function MortalityClockView() {
  const state = useComposedState();
  const clock = computeMortalityClock(state);

  const PATHS = [
    { label: "Excellence path",    sublabel: "Sustained optimisation — top decile biomarkers",  ...clock.excellence, delta: `+${clock.upside.toFixed(0)}`, color: C.gold,  current: false },
    { label: "Current trajectory", sublabel: "Maintained discipline at today's level",          ...clock.current,    delta: "—",                           color: C.oasis, current: true  },
    { label: "Drift path",         sublabel: "Habits lost · UAE average reversion",             ...clock.drift,      delta: `−${clock.yearsAtStake.toFixed(0)}`, color: C.pulse, current: false },
  ];

  return (
    <div style={{ padding: "20px 24px" }}>
      <div style={{ padding: "14px 16px", background: C.surfaceMute, borderLeft: `2px solid ${C.inkMute}`, marginBottom: 18 }}>
        <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 14, color: C.inkSoft, fontStyle: "italic", lineHeight: 1.6 }}>
          This is not a death prediction. It is the honest mathematics of your current trajectory — drawn from your actual biomarkers, fitness, and WHO life-expectancy data for UAE males.
        </div>
      </div>

      <div style={{ padding: "32px 22px", background: C.ink, color: C.paper, textAlign: "center" }}>
        <Eyebrow color={C.gold}>PROJECTED HEALTHSPAN · CURRENT TRAJECTORY</Eyebrow>
        <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 96, fontWeight: 600, color: C.gold, lineHeight: 0.95, letterSpacing: -3, marginTop: 14 }}>
          {Math.round(clock.current.yearsLow)}–{Math.round(clock.current.yearsHigh)}
        </div>
        <div style={{ fontSize: 11, color: C.inkLight, letterSpacing: 2, marginTop: 4 }}>YEARS · 90% RANGE</div>
        <div style={{ marginTop: 8, fontSize: 10, color: C.inkLight, fontStyle: "italic", maxWidth: 300, margin: "8px auto 0", lineHeight: 1.4 }}>
          Individual outcomes vary by ±{clock.uncertainty.toFixed(0)}y. This is your biology&apos;s current direction, not a prediction.
        </div>
        <div style={{ marginTop: 20, paddingTop: 18, borderTop: `1px solid ${C.inkSoft}`, display: "grid", gridTemplateColumns: "1fr 1fr" }}>
          <div style={{ textAlign: "center", borderRight: `1px solid ${C.inkSoft}` }}>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 24, fontWeight: 600, color: C.paper, lineHeight: 1 }}>
              {Math.round(clock.current.endAgeLow)}–{Math.round(clock.current.endAgeHigh)}
            </div>
            <div style={{ fontSize: 9, color: C.inkLight, letterSpacing: 1.5, marginTop: 4 }}>PROJECTED END-AGE RANGE</div>
          </div>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 24, fontWeight: 600, color: C.gold, lineHeight: 1 }}>~{Math.round(clock.current.healthspan)}</div>
            <div style={{ fontSize: 9, color: C.inkLight, letterSpacing: 1.5, marginTop: 4 }}>HEALTHSPAN MIDPOINT</div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 18 }}>
        <Eyebrow color={C.inkMute}>THREE PATHS FROM TODAY</Eyebrow>
        {PATHS.map((p, i) => (
          <div key={i} style={{ marginTop: 8, padding: "14px 16px", background: p.current ? `${p.color}10` : C.surface, border: `1px solid ${p.current ? p.color + "40" : C.border}`, borderLeft: `3px solid ${p.color}` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 16, fontWeight: 600, color: p.color, fontStyle: "italic" }}>
                  {p.label} {p.current && <span style={{ fontSize: 9, color: C.inkMute, letterSpacing: 1, fontStyle: "normal", marginLeft: 6, padding: "2px 6px", border: `1px solid ${C.borderLight}`, fontWeight: 700 }}>YOU</span>}
                </div>
                <div style={{ fontSize: 11, color: C.inkMute, marginTop: 2 }}>{p.sublabel}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 20, fontWeight: 600, color: p.color, lineHeight: 1 }}>
                  {Math.round(p.yearsLow)}–{Math.round(p.yearsHigh)}
                </div>
                <div style={{ fontSize: 9, color: C.inkMute, letterSpacing: 1, marginTop: 2 }}>YEARS RANGE</div>
              </div>
            </div>
            <div style={{ paddingTop: 8, borderTop: `1px solid ${p.color}20`, display: "grid", gridTemplateColumns: "1fr 1fr 1fr" }}>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 14, fontWeight: 600, color: C.ink }}>~{Math.round(p.endAge)}</div>
                <div style={{ fontSize: 9, color: C.inkMute, letterSpacing: 1, marginTop: 2 }}>END AGE</div>
              </div>
              <div style={{ textAlign: "center", borderLeft: `1px solid ${p.color}20`, borderRight: `1px solid ${p.color}20` }}>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 14, fontWeight: 600, color: p.color }}>~{Math.round(p.healthspan)}</div>
                <div style={{ fontSize: 9, color: C.inkMute, letterSpacing: 1, marginTop: 2 }}>HEALTHSPAN</div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 14, fontWeight: 600, color: p.color }}>{p.delta}</div>
                <div style={{ fontSize: 9, color: C.inkMute, letterSpacing: 1, marginTop: 2 }}>vs CURRENT</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 18, padding: "22px", background: `linear-gradient(135deg, ${C.gold}10, ${C.oasis}05)`, border: `1px solid ${C.gold}30`, borderLeft: `3px solid ${C.gold}` }}>
        <Eyebrow color={C.goldDeep}>WHAT THESE TRAJECTORIES MEAN</Eyebrow>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 10 }}>
          <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 42, fontWeight: 600, color: C.gold, lineHeight: 1 }}>~{clock.upside.toFixed(0)}</div>
          <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18, color: C.inkSoft, fontStyle: "italic" }}>additional healthspan years available with sustained excellence</div>
        </div>
        <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 14, color: C.inkSoft, lineHeight: 1.65, marginTop: 14, fontStyle: "italic" }}>
          The difference between dancing at your sons&apos; weddings and watching from a chair. Between picking up your grandchildren and being picked up from. Between travelling in your seventies and managing medications.
        </p>
        <div style={{ marginTop: 14, padding: "10px 12px", background: C.surface, fontSize: 11, color: C.inkSoft, lineHeight: 1.6 }}>
          <strong style={{ color: C.ink }}>Both directions are real.</strong> Drift loses about <strong style={{ color: C.pulse }}>{clock.yearsAtStake.toFixed(0)} years</strong>. Excellence adds about <strong style={{ color: C.gold }}>{clock.upside.toFixed(0)} years</strong>. Each carries ±{clock.uncertainty.toFixed(0)} years individual variance — trajectories, not predictions.
        </div>
      </div>

      <div style={{ marginTop: 18, padding: "14px 16px", background: C.surface, border: `1px solid ${C.borderLight}` }}>
        <Eyebrow color={C.inkMute}>METHODOLOGY</Eyebrow>
        <div style={{ marginTop: 8, fontSize: 11, color: C.inkSoft, lineHeight: 1.7 }}>
          Composite of <strong style={{ color: C.ink }}>Levine PhenoAge</strong> (Aging 2018), <strong style={{ color: C.ink }}>Mandsager VO₂ 5.04×</strong> (JAMA 2018), <strong style={{ color: C.ink }}>WHO 2024</strong> UAE male life expectancy 78.7.
        </div>
        <div style={{ marginTop: 8, fontSize: 10, color: C.inkMute, fontStyle: "italic", lineHeight: 1.5 }}>
          Updates with every lab, every Zone 2 session, every night of sleep. Recomputed daily from actual biomarkers.
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   IDENTITY VIEW
   ══════════════════════════════════════════════════════════════ */
function IdentityView() {
  const state      = useComposedState();
  const earned     = state.identities.filter(i => i.earned);
  const inProgress = state.identities.filter(i => !i.earned).sort((a, b) => (b.progress || 0) - (a.progress || 0));
  const tiers      = ["DISCIPLINE", "CARDIO", "CLINICAL", "LEGACY"] as const;

  return (
    <div style={{ padding: "20px 24px" }}>
      <div style={{ background: C.ink, color: C.paper, padding: "22px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <Eyebrow color={C.gold}>YOUR IDENTITY</Eyebrow>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, color: C.paper, fontStyle: "italic", marginTop: 8, lineHeight: 1.3 }}>
              {earned.length > 0 ? `A man of ${earned.length} earned title${earned.length === 1 ? "" : "s"}` : "Your titles will be earned here"}
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 48, fontWeight: 600, color: C.gold, lineHeight: 1 }}>
              {earned.length}<span style={{ fontSize: 18, color: C.inkLight }}>/{state.identities.length}</span>
            </div>
            <div style={{ fontSize: 9, color: C.inkLight, letterSpacing: 1.5, marginTop: 4 }}>EARNED</div>
          </div>
        </div>
      </div>

      {earned.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <Eyebrow color={C.gold}>✦ EARNED TITLES</Eyebrow>
          <div style={{ marginTop: 8, display: "grid", gap: 6 }}>
            {earned.map(id => (
              <div key={id.id} style={{ padding: "14px 16px", background: `linear-gradient(135deg, ${id.color}15, ${id.color}05)`, border: `1px solid ${id.color}40`, borderLeft: `3px solid ${id.color}`, display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 24 }} aria-hidden="true">{TIER_ICONS[id.tier]}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 17, fontWeight: 600, color: id.color, fontStyle: "italic", lineHeight: 1.2 }}>{id.name}</div>
                  <div style={{ fontSize: 10, color: C.inkMute, marginTop: 3, letterSpacing: 1 }}>{id.tier} · EARNED DAY {id.earnedDay}</div>
                </div>
                <span style={{ color: id.color, fontSize: 18 }}>✓</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ marginTop: 20 }}>
        <Eyebrow color={C.inkMute}>EN ROUTE · {inProgress.length} TITLES</Eyebrow>
        {tiers.map(tier => {
          const items = inProgress.filter(i => i.tier === tier);
          if (items.length === 0) return null;
          const tc = TIER_COLORS[tier];
          return (
            <div key={tier} style={{ marginTop: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6, paddingBottom: 6, borderBottom: `1px solid ${tc}25` }}>
                <span style={{ fontSize: 14 }} aria-hidden="true">{TIER_ICONS[tier]}</span>
                <Eyebrow color={tc}>{tier}</Eyebrow>
              </div>
              {items.map(id => (
                <div key={id.id} style={{ padding: "10px 12px", borderBottom: `1px solid ${C.borderLight}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
                    <div>
                      <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 15, fontWeight: 600, color: C.ink, fontStyle: "italic" }}>{id.name}</div>
                      <div style={{ fontSize: 10, color: C.inkMute, marginTop: 2 }}>{id.desc}</div>
                    </div>
                    <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 14, fontWeight: 600, color: id.color }}>{Math.round((id.progress || 0) * 100)}%</div>
                  </div>
                  <div style={{ height: 3, background: C.borderLight, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${(id.progress || 0) * 100}%`, background: id.color }} />
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 20, padding: "18px 20px", background: `linear-gradient(135deg, ${C.oasis}10, ${C.gold}05)`, border: `1px solid ${C.oasis}30` }}>
        <Eyebrow color={C.oasisLight}>WHO YOU ARE BECOMING</Eyebrow>
        <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 16, color: C.inkSoft, fontStyle: "italic", lineHeight: 1.65, marginTop: 10 }}>
          &ldquo;{state.name} is the man whose sons inherit a different biology. He has held the line for <strong style={{ color: C.oasis, fontStyle: "normal" }}>{state.streak} days</strong>. The titles will compound.&rdquo;
        </p>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   PROJECTION VIEW — 30-year biological age trajectory
   ══════════════════════════════════════════════════════════════ */
function ProjectionView() {
  const state   = useComposedState();
  const bioData = getBiologicalAge(state);
  const fh      = computeFamilyHealth(state);
  const baseAge = state.chronAge;
  const baseBio = bioData.value;

  const years = Array.from({ length: 31 }, (_, y) => ({
    year: y,
    chronAge: baseAge + y,
    maintained: baseBio + y * 0.85,
    drift: baseBio + y * 1.0 + (y > 8 ? (y - 8) * 0.2 : 0),
    excellence: baseBio + y * 0.7 - (y > 0 ? Math.min(3, y * 0.1) : 0),
  }));

  const yMin = baseBio - 5;
  const yMax = baseBio + 32;

  return (
    <div style={{ padding: "20px 24px" }}>
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <Eyebrow color={C.oasis}>YEAR 30 · YOU AT {baseAge + 30}</Eyebrow>
        <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 90, fontWeight: 600, color: C.ink, lineHeight: 1, letterSpacing: -3, marginTop: 8 }}>
          {years[30].maintained.toFixed(0)}
        </div>
        <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 15, color: C.oasis, fontStyle: "italic", marginTop: 4 }}>
          biological years · if you maintain the practice
        </div>
        <div style={{ fontSize: 11, color: C.inkMute, marginTop: 6 }}>
          {(baseAge + 30 - years[30].maintained).toFixed(1)} years younger than peers
        </div>
      </div>

      <div style={{ padding: "18px 16px", background: C.surface, border: `1px solid ${C.border}` }}>
        <Eyebrow color={C.inkMute}>30-YEAR BIOLOGICAL AGE TRAJECTORY</Eyebrow>
        <svg width="100%" height="200" viewBox="0 0 320 200" preserveAspectRatio="none" aria-label="Biological age projection chart">
          <defs>
            <linearGradient id="excgr" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={C.gold} stopOpacity="0.2" />
              <stop offset="100%" stopColor={C.gold} stopOpacity="0" />
            </linearGradient>
          </defs>
          {[40, 50, 60, 70, 80].map((v, i) => {
            const y = 180 - ((v - yMin) / (yMax - yMin)) * 170;
            return (
              <g key={i}>
                <line x1="30" y1={y} x2="310" y2={y} stroke={C.borderLight} strokeWidth="1" />
                <text x="22" y={y + 3} fontSize="9" fill={C.inkMute} textAnchor="end">{v}</text>
              </g>
            );
          })}
          {[0, 10, 20, 30].map((y, i) => (
            <text key={i} x={30 + (y / 30) * 280} y="195" fontSize="9" fill={C.inkMute} textAnchor="middle">+{y}y</text>
          ))}
          <polyline points={years.map((d, i) => `${30 + (i / 30) * 280},${180 - ((d.chronAge - yMin) / (yMax - yMin)) * 170}`).join(" ")} fill="none" stroke={C.inkMute} strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
          <polyline points={years.map((d, i) => `${30 + (i / 30) * 280},${180 - ((d.drift - yMin) / (yMax - yMin)) * 170}`).join(" ")} fill="none" stroke={C.pulse} strokeWidth="2" opacity="0.8" />
          <polyline points={years.map((d, i) => `${30 + (i / 30) * 280},${180 - ((d.maintained - yMin) / (yMax - yMin)) * 170}`).join(" ")} fill="none" stroke={C.oasis} strokeWidth="2.5" />
          <path d={`M ${years.map((d, i) => `${30 + (i / 30) * 280} ${180 - ((d.excellence - yMin) / (yMax - yMin)) * 170}`).join(" L ")} L 310 180 L 30 180 Z`} fill="url(#excgr)" />
          <polyline points={years.map((d, i) => `${30 + (i / 30) * 280},${180 - ((d.excellence - yMin) / (yMax - yMin)) * 170}`).join(" ")} fill="none" stroke={C.gold} strokeWidth="2.5" />
          <circle cx="30" cy={180 - ((baseBio - yMin) / (yMax - yMin)) * 170} r="5" fill={C.ink} />
        </svg>
        <div style={{ marginTop: 12, paddingTop: 10, borderTop: `1px solid ${C.borderLight}` }}>
          {[
            { label: "Excellence path", end: years[30].excellence, c: C.gold },
            { label: "Maintained",       end: years[30].maintained, c: C.oasis },
            { label: "Drift",            end: years[30].drift,      c: C.pulse },
          ].map((t, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 14, height: 2, background: t.c }} aria-hidden="true" />
                <span style={{ color: C.inkSoft }}>{t.label}</span>
              </div>
              <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 14, fontWeight: 600, color: t.c }}>{t.end.toFixed(0)} yrs</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ marginTop: 18 }}>
        <Eyebrow color={C.oasisLight}>YOUR SONS IN 30 YEARS</Eyebrow>
        {state.family.sons.map((s, i) => (
          <div key={i} style={{ marginTop: 8, padding: "14px 16px", background: C.surface, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 42, height: 42, background: `${s.color}15`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }} aria-hidden="true">{s.avatar}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 17, fontWeight: 600, color: C.ink, fontStyle: "italic" }}>{s.name} · age {s.age + 30}</div>
              <div style={{ fontSize: 11, color: C.inkMute, marginTop: 2 }}>Projected biological age: <strong style={{ color: s.color }}>{(s.age + 24).toFixed(0)} yrs</strong></div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18, fontWeight: 600, color: s.color, lineHeight: 1 }}>{s.projectedHealthspan}</div>
              <div style={{ fontSize: 9, color: C.inkMute, letterSpacing: 1, marginTop: 2 }}>HEALTHSPAN</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 20, padding: "22px", background: C.ink, color: C.paper }}>
        <Eyebrow color={C.gold}>WHAT THIS REALLY MEANS</Eyebrow>
        <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 17, color: C.paper, fontStyle: "italic", lineHeight: 1.6, marginTop: 12 }}>
          At 73 chronologically, you&apos;ll move through the world with the body of a {years[30].maintained.toFixed(0)}-year-old. Your sons — {state.family.sons[0]?.age + 30} and {state.family.sons[1]?.age + 30} — will see this as normal. <span style={{ color: C.gold }}>Their children will inherit it as default.</span>
        </p>
        <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 14, color: C.inkLight, fontStyle: "italic", lineHeight: 1.6, marginTop: 14, paddingTop: 14, borderTop: `1px solid ${C.inkSoft}` }}>
          This is not a fitness goal. This is the genetic memory you are writing into your line.
        </p>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   LEGACY SCREEN — Tab shell
   ══════════════════════════════════════════════════════════════ */
export function LegacyScreen() {
  const [sub, setSub] = useState<"family" | "clock" | "identity" | "projection">("family");

  const TABS = [
    { id: "family"     as const, label: "Family",   icon: "👨‍👩‍👦‍👦" },
    { id: "clock"      as const, label: "Clock",     icon: "⏳" },
    { id: "identity"   as const, label: "Identity",  icon: "⚜️" },
    { id: "projection" as const, label: "30 Years",  icon: "📈" },
  ];

  return (
    <div style={{ background: C.paper, display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ borderBottom: `1px solid ${C.border}`, flexShrink: 0, background: C.paper }}>
        <div style={{ padding: "20px 24px 12px" }}>
          <Eyebrow color={C.oasis}>YOUR LEGACY</Eyebrow>
          <Serif size={26}>The men your sons<br /><em style={{ fontStyle: "italic", color: C.oasis }}>will become</em></Serif>
        </div>
        <div style={{ display: "flex", overflowX: "auto" }}>
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setSub(t.id)}
              style={{
                flex: "1 0 auto", padding: "12px 8px", background: "transparent", border: "none",
                borderBottom: sub === t.id ? `2px solid ${C.oasis}` : "2px solid transparent",
                color: sub === t.id ? C.ink : C.inkMute,
                fontSize: 10, fontWeight: 700, letterSpacing: 1.2, fontFamily: "inherit",
                cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 5, whiteSpace: "nowrap",
              }}
              aria-label={`${t.label} sub-tab`}
            >
              <span aria-hidden="true">{t.icon}</span>{t.label.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      <div style={{ flex: 1, overflowY: "auto", paddingBottom: 80 }}>
        {sub === "family"     && <FamilyView />}
        {sub === "clock"      && <MortalityClockView />}
        {sub === "identity"   && <IdentityView />}
        {sub === "projection" && <ProjectionView />}
      </div>
    </div>
  );
}
