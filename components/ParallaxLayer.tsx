"use client";

import { useEffect, useRef } from "react";

interface ParallaxLayerProps {
  children: React.ReactNode;
  className?: string;
  /** Max pixel shift at screen edges */
  strength?: number;
  /** Lower = slower, heavier water-like lag (e.g. 0.03 - 0.06) */
  damping?: number;
  /** Flip direction if you want foreground vs background depth contrast */
  invert?: boolean;
}

export default function ParallaxLayer({
  children,
  className = "",
  strength = 12,
  damping = 0.045,
  invert = false,
}: ParallaxLayerProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const el = ref.current;
    if (!el) return;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId: number;

    const onMouseMove = (e: MouseEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      const dir = invert ? -1 : 1;
      targetX = nx * strength * dir;
      targetY = ny * strength * dir;
    };

    const onMouseLeave = () => {
      targetX = 0;
      targetY = 0;
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave);

    const animate = () => {
      currentX += (targetX - currentX) * damping;
      currentY += (targetY - currentY) * damping;

      el.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`;
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseleave", onMouseLeave);
      cancelAnimationFrame(rafId);
      el.style.transform = "";
    };
  }, [strength, damping, invert]);

  return (
    <div ref={ref} className={`will-change-transform ${className}`}>
      {children}
    </div>
  );
}