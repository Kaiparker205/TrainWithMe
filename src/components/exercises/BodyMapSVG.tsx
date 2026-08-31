"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { MuscleGroup } from "@/constants/exerciseData";

interface BodyMapSVGProps {
  activeMuscle: MuscleGroup | null;
  onMuscleClick: (muscle: MuscleGroup) => void;
  highlightPrimary?: MuscleGroup | null;
  highlightSecondary?: MuscleGroup[];
  readOnly?: boolean;
}

const FRONT_SVG_MAP: Record<string, MuscleGroup> = {
  chest: "chest",
  abdominals: "abs",
  obliques: "obliques",
  "front-shoulders": "shoulders",
  biceps: "biceps",
  forearms: "forearms",
  quads: "quads",
  calves: "calves",
  traps: "traps",
};

const BACK_SVG_MAP: Record<string, MuscleGroup> = {
  traps: "traps",
  "traps-middle": "traps",
  "rear-shoulders": "shoulders",
  lats: "lats",
  lowerback: "back",
  triceps: "triceps",
  forearms: "forearms",
  hamstrings: "hamstrings",
  glutes: "glutes",
  calves: "calves",
};

const COLOR = {
  inactive:  "#5a7296",   // visible slate-blue on dark bg
  hovered:   "#fe5b7f",   // MuscleWiki-style warm red snap
  active:    "hsl(var(--primary))",
  primary:   "hsl(var(--primary))",
  secondary: "hsl(var(--primary) / 0.60)",
};

const FILTER_HOVER  = "muscle-glow-hover";
const FILTER_ACTIVE = "muscle-glow-active";
const ANIM_CLASS    = "mw-injected-anim";

// ── helpers ──────────────────────────────────────────────────────────────────

/** Create a namespaced SVG element */
const svgEl = (tag: string) =>
  document.createElementNS("http://www.w3.org/2000/svg", tag);

/** Inject both SVG filters once into <defs> */
function injectFilters(svg: Element) {
  let defs = svg.querySelector("defs") as SVGDefsElement | null;
  if (!defs) {
    defs = svgEl("defs") as SVGDefsElement;
    svg.prepend(defs);
  }
  if (defs.querySelector(`#${FILTER_HOVER}`)) return;

  // Static hover glow
  defs.innerHTML += `
    <filter id="${FILTER_HOVER}" x="-40%" y="-40%" width="180%" height="180%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="b1"/>
      <feGaussianBlur in="SourceGraphic" stdDeviation="7"   result="b2"/>
      <feFlood flood-color="hsl(var(--primary))" flood-opacity="0.9"  result="c1"/>
      <feFlood flood-color="hsl(var(--primary))" flood-opacity="0.45" result="c2"/>
      <feComposite in="c1" in2="b1" operator="in" result="g1"/>
      <feComposite in="c2" in2="b2" operator="in" result="g2"/>
      <feMerge><feMergeNode in="g2"/><feMergeNode in="g1"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>`;

  // Animated active glow — blur radius AND flood-opacity both pulse via SMIL
  defs.innerHTML += `
    <filter id="${FILTER_ACTIVE}" x="-55%" y="-55%" width="210%" height="210%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="b1">
        <animate attributeName="stdDeviation" values="3;6;3"   dur="1.8s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1" keyTimes="0;0.5;1"/>
      </feGaussianBlur>
      <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="b2">
        <animate attributeName="stdDeviation" values="9;16;9"  dur="1.8s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1" keyTimes="0;0.5;1"/>
      </feGaussianBlur>
      <feFlood flood-color="hsl(var(--primary))" flood-opacity="1" result="c1"/>
      <feFlood flood-color="hsl(var(--primary))" flood-opacity="0.5" result="c2">
        <animate attributeName="flood-opacity" values="0.5;0.85;0.5" dur="1.8s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1" keyTimes="0;0.5;1"/>
      </feFlood>
      <feComposite in="c1" in2="b1" operator="in" result="g1"/>
      <feComposite in="c2" in2="b2" operator="in" result="g2"/>
      <feMerge><feMergeNode in="g2"/><feMergeNode in="g1"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>`;
}

/** Inject a SMIL opacity-pulse animation into a muscle <g> */
function injectOpacityAnim(el: SVGGElement) {
  removeInjectedAnims(el);
  const anim = svgEl("animate") as SVGAnimateElement;
  anim.setAttribute("attributeName", "opacity");
  anim.setAttribute("values",        "1;0.60;1");
  anim.setAttribute("dur",           "1.8s");
  anim.setAttribute("repeatCount",   "indefinite");
  anim.setAttribute("calcMode",      "spline");
  anim.setAttribute("keySplines",    "0.4 0 0.6 1;0.4 0 0.6 1");
  anim.setAttribute("keyTimes",      "0;0.5;1");
  anim.classList.add(ANIM_CLASS);
  el.appendChild(anim);
}

/** Remove previously injected SMIL animations from a <g> */
function removeInjectedAnims(el: Element) {
  el.querySelectorAll(`.${ANIM_CLASS}`).forEach((a) => a.remove());
}

// ─────────────────────────────────────────────────────────────────────────────

export default function BodyMapSVG({
  activeMuscle,
  onMuscleClick,
  highlightPrimary,
  highlightSecondary = [],
  readOnly = false,
}: BodyMapSVGProps) {
  const [view, setView]               = useState<"front" | "back">("front");
  const [hoveredMuscle, setHoveredMuscle] = useState<MuscleGroup | null>(null);
  const hoveredRef    = useRef<MuscleGroup | null>(null);
  const containerRef  = useRef<HTMLDivElement>(null);
  const currentMap = view === "front" ? FRONT_SVG_MAP : BACK_SVG_MAP;

  const getMuscleColor = useCallback(
    (muscle: MuscleGroup) => {
      if (highlightPrimary === muscle) return COLOR.primary;
      if (highlightSecondary.includes(muscle)) return COLOR.secondary;
      if (activeMuscle === muscle) return COLOR.active;
      return COLOR.inactive;
    },
    [activeMuscle, highlightPrimary, highlightSecondary]
  );

  const isLit = useCallback(
    (muscle: MuscleGroup) =>
      highlightPrimary === muscle ||
      highlightSecondary.includes(muscle) ||
      activeMuscle === muscle,
    [activeMuscle, highlightPrimary, highlightSecondary]
  );

  // Always-current refs — event handlers inside useEffect([view]) read these
  // so they never hold stale closures across activeMuscle/prop changes.
  const isLitRef          = useRef(isLit);
  const getMuscleColorRef = useRef(getMuscleColor);
  const onMuscleClickRef  = useRef(onMuscleClick);
  isLitRef.current          = isLit;
  getMuscleColorRef.current = getMuscleColor;
  onMuscleClickRef.current  = onMuscleClick;

  // Apply colors, SVG filters, and SMIL animations to every muscle <g>
  const applyColors = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    Object.entries(currentMap).forEach(([svgId, muscle]) => {
      const el = container.querySelector<SVGGElement>(`#${svgId}`);
      if (!el) return;

      const lit = isLit(muscle);
      const hov = !lit && hoveredRef.current === muscle;

      el.style.color      = hov ? COLOR.hovered : getMuscleColor(muscle);
      el.style.transition = lit ? "color 0.25s ease, filter 0.25s ease" : "none";
      el.style.opacity    = "";
      if (!readOnly) el.style.cursor = "pointer";

      if (lit) {
        el.style.filter = `url(#${FILTER_ACTIVE})`;
        injectOpacityAnim(el);
      } else {
        el.style.filter = "none";
        removeInjectedAnims(el);
      }
    });

    // Body outline — light on the dark card
    const bodyGroup = container.querySelector<SVGGElement>("#body");
    if (bodyGroup) {
      bodyGroup.querySelectorAll("path, line").forEach((p) => {
        (p as SVGElement).style.stroke = "rgba(148,163,184,0.30)";
      });
    }

    // Joint dots
    ["shoulders","elbow","wrist","hips","knees","ankles"].forEach((id) => {
      const g = container.querySelector<SVGGElement>(`#${id}`);
      if (!g) return;
      g.querySelectorAll("ellipse").forEach((el) => {
        (el as SVGElement).style.fill   = "rgba(148,163,184,0.20)";
        (el as SVGElement).style.stroke = "rgba(148,163,184,0.35)";
      });
    });
  }, [currentMap, getMuscleColor, isLit, readOnly]);

  // Load SVG, inject, wire interactivity
  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = "";

    fetch(`/assets/svg/${view}.svg`)
      .then((r) => r.text())
      .then((raw) => {
        if (cancelled || !container) return;

        container.innerHTML = raw.replace(/\sdata--h-bstatus="[^"]*"/g, "");

        const svg = container.querySelector("svg");
        if (svg) {
          svg.removeAttribute("width");
          svg.removeAttribute("height");
          svg.style.width   = "100%";
          svg.style.height  = "auto";
          svg.style.display = "block";
          svg.style.color   = COLOR.inactive;
          injectFilters(svg);
        }

        container.querySelectorAll("[id^='hover']").forEach((el) => el.remove());
        applyColors();

        if (!readOnly) {
          Object.entries(currentMap).forEach(([svgId, muscle]) => {
            const el = container.querySelector<SVGGElement>(`#${svgId}`);
            if (!el) return;

            // Use refs so handlers always see the latest callbacks,
            // even after activeMuscle / props change without re-wiring.
            el.addEventListener("click", () => onMuscleClickRef.current(muscle));

            el.addEventListener("mouseenter", () => {
              hoveredRef.current = muscle;
              setHoveredMuscle(muscle);
              if (!isLitRef.current(muscle)) {
                el.style.transition = "none";
                el.style.color      = COLOR.hovered;
                el.style.filter     = "none";
              }
            });

            el.addEventListener("mouseleave", () => {
              hoveredRef.current = null;
              setHoveredMuscle(null);
              if (!isLitRef.current(muscle)) {
                el.style.transition = "none";
                el.style.color      = getMuscleColorRef.current(muscle);
                el.style.filter     = "none";
              }
            });
          });
        }
      });

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  useEffect(() => { applyColors(); }, [applyColors]);

  return (
    <div className="flex flex-col items-center gap-3 select-none">

      {/* Front / Back toggle */}
      <div
        className="flex gap-1 rounded-full p-1"
        style={{ background: "rgba(15,23,42,0.7)", border: "1px solid rgba(99,102,241,0.20)" }}
      >
        {(["front", "back"] as const).map((v) => (
          <motion.button
            key={v}
            onClick={() => setView(v)}
            whileTap={{ scale: 0.92 }}
            className={`relative px-4 py-1 rounded-full text-xs font-semibold capitalize transition-colors duration-200 ${
              view === v ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {view === v && (
              <motion.span
                layoutId="view-pill"
                className="absolute inset-0 rounded-full bg-primary shadow-md shadow-primary/30"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
              />
            )}
            <span className="relative z-10">{v}</span>
          </motion.button>
        ))}
      </div>

      {/* SVG container — dark card with layered glow */}
      <div
        className="relative w-full max-w-[220px] mx-auto rounded-2xl overflow-hidden py-3"
        style={{
          background: "linear-gradient(160deg, #0d1117 0%, #0f172a 55%, #111827 100%)",
          boxShadow: "0 0 0 1px rgba(99,102,241,0.18), 0 8px 32px rgba(0,0,0,0.55)",
        }}
      >
        {/* Base radial glow — always on */}
        <div
          className="pointer-events-none absolute inset-0 rounded-2xl"
          style={{
            background:
              "radial-gradient(ellipse 70% 50% at 50% 42%, hsl(var(--primary)/0.13) 0%, transparent 70%)",
          }}
        />

        {/* Glow intensifies when a muscle is active */}
        <motion.div
          className="pointer-events-none absolute inset-0 rounded-2xl"
          animate={{ opacity: activeMuscle || highlightPrimary ? 1 : 0.3 }}
          transition={{ duration: 0.4 }}
          style={{
            background:
              "radial-gradient(ellipse 55% 40% at 50% 38%, hsl(var(--primary)/0.22) 0%, transparent 65%)",
          }}
        />

        {/* Scanline texture */}
        <div
          className="pointer-events-none absolute inset-0 rounded-2xl opacity-[0.04]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(255,255,255,0.08) 3px,rgba(255,255,255,0.08) 4px)",
          }}
        />

        {/* Pulse rings on selection */}
        <AnimatePresence>
          {(activeMuscle || highlightPrimary) && (
            <motion.div
              key="pulse-ring"
              className="pointer-events-none absolute inset-0 rounded-2xl"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <motion.div
                className="absolute inset-0 rounded-2xl"
                style={{ border: "1px solid hsl(var(--primary)/0.40)" }}
                animate={{ scale: [1, 1.025, 1] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
              />
              <motion.div
                className="absolute inset-0 rounded-2xl"
                style={{ border: "1px solid hsl(var(--primary)/0.18)" }}
                animate={{ scale: [1, 1.055, 1] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hovered muscle tooltip */}
        <AnimatePresence>
          {hoveredMuscle && !readOnly && (
            <motion.div
              key={hoveredMuscle}
              initial={{ opacity: 0, y: 4, scale: 0.90 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.90 }}
              transition={{ duration: 0.14 }}
              className="absolute top-2 left-1/2 -translate-x-1/2 z-20 px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold capitalize shadow-xl shadow-primary/40 pointer-events-none whitespace-nowrap"
            >
              {hoveredMuscle}
            </motion.div>
          )}
        </AnimatePresence>

        {/* SVG injection target */}
        <div
          ref={containerRef}
          className="relative z-10 w-full px-2"
          aria-label={`${view} body map`}
        />
      </div>

      {/* Legend */}
      {(highlightPrimary || highlightSecondary.length > 0) && (
        <motion.div
          className="flex flex-col gap-1 w-full text-xs"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          {highlightPrimary && (
            <div className="flex items-center gap-2">
              <motion.span
                className="w-3 h-3 rounded-full bg-primary shrink-0 shadow-sm shadow-primary/50"
                animate={{ scale: [1, 1.25, 1] }}
                transition={{ duration: 1.6, repeat: Infinity }}
              />
              <span className="text-muted-foreground capitalize">
                {highlightPrimary} <span className="text-primary/70">(primary)</span>
              </span>
            </div>
          )}
          {highlightSecondary.map((m) => (
            <div key={m} className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-primary/45 shrink-0" />
              <span className="text-muted-foreground capitalize">
                {m} <span className="text-muted-foreground/60">(secondary)</span>
              </span>
            </div>
          ))}
        </motion.div>
      )}
    </div>
  );
}
