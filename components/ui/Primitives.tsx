"use client";
import type { CSSProperties, ReactNode } from "react";
import { C } from "@/lib/colors";

/* ── Eyebrow ─────────────────────────────────────────────── */
export function Eyebrow({
  children,
  color = C.ochre,
}: {
  children: ReactNode;
  color?: string;
}) {
  return (
    <div
      style={{
        fontSize: 9,
        fontWeight: 700,
        letterSpacing: 2,
        color,
        textTransform: "uppercase",
      }}
    >
      {children}
    </div>
  );
}

/* ── Serif ───────────────────────────────────────────────── */
export function Serif({
  children,
  size = 26,
  color = C.ink,
  italic,
  style = {},
}: {
  children: ReactNode;
  size?: number;
  color?: string;
  italic?: boolean;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        fontFamily: "'Cormorant Garamond', serif",
        fontSize: size,
        fontWeight: 600,
        color,
        lineHeight: 1.2,
        fontStyle: italic ? "italic" : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/* ── RichText ────────────────────────────────────────────── */
/* Converts *asterisk-wrapped* text to bold spans. Dr. Nour
   uses this convention in her responses. */
export function RichText({
  text,
  boldColor = C.oasis,
}: {
  text: string;
  boldColor?: string;
}) {
  if (!text) return null;
  const parts = text.split(/(\*[^*]+\*)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("*") && part.endsWith("*")) {
          return (
            <strong key={i} style={{ color: boldColor, fontWeight: 700 }}>
              {part.slice(1, -1)}
            </strong>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

/* ── Stat ─────────────────────────────────────────────────── */
export function Stat({
  label,
  value,
  c,
  divider,
}: {
  label: string;
  value: string | number;
  c?: string;
  divider?: boolean;
}) {
  return (
    <div
      style={{
        textAlign: "center",
        paddingRight: divider ? 16 : 0,
        borderRight: divider ? `1px solid ${C.border}` : undefined,
      }}
    >
      <div
        style={{
          fontFamily: "'Cormorant Garamond', serif",
          fontSize: 28,
          fontWeight: 600,
          color: c || C.ink,
          lineHeight: 1,
        }}
      >
        {value}
      </div>
      <div style={{ fontSize: 9, color: C.inkMute, letterSpacing: 1.5, marginTop: 4 }}>
        {label}
      </div>
    </div>
  );
}
