"use client";

import { useRef, type ReactNode, type PointerEvent } from "react";

interface Tilt3DProps {
  children: ReactNode;
  className?: string;
  /** Max tilt in degrees. */
  max?: number;
  /** Adds a soft moving light reflection on top. */
  glare?: boolean;
}

/**
 * Pointer-driven 3D tilt with a moving key light and depth shadow.
 * CSS transforms only (no WebGL). Skipped for touch pointers and for
 * users who prefer reduced motion. Content stays fully interactive.
 */
export function Tilt3D({ children, className = "", max = 7, glare = true }: Tilt3DProps) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef<number | null>(null);

  function canTilt(e: PointerEvent) {
    if (e.pointerType !== "mouse") return false;
    if (typeof window === "undefined") return false;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function onMove(e: PointerEvent<HTMLDivElement>) {
    if (!canTilt(e) || !ref.current) return;
    const el = ref.current;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    if (frame.current) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty("--rx", `${(0.5 - py) * max}deg`);
      el.style.setProperty("--ry", `${(px - 0.5) * max}deg`);
      el.style.setProperty("--gx", `${px * 100}%`);
      el.style.setProperty("--gy", `${py * 100}%`);
      el.style.setProperty("--lift", "1");
    });
  }

  function onLeave() {
    const el = ref.current;
    if (!el) return;
    if (frame.current) cancelAnimationFrame(frame.current);
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--lift", "0");
  }

  return (
    <div className={`tilt-3d ${className}`} onPointerMove={onMove} onPointerLeave={onLeave}>
      <div ref={ref} className="tilt-3d__inner">
        {children}
        {glare && <span className="tilt-3d__glare" aria-hidden="true" />}
      </div>
    </div>
  );
}
