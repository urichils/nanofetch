"use client";

import React, { useEffect, useId, useRef } from "react";
import { waterField, type WaterSample } from "./WaterField";

interface WaterReflectionTextProps {
  children: React.ReactNode;
  className?: string;
}

const CONFIG = {
  cell: 6,          // px per displacement-map texel (bigger = cheaper, blockier)
  maxPx: 8,         // max pixel displacement
  wakeShift: 20,   // px per unit of ripple slope (lower = calmer)
  ambientShift: 60,  // set ~60 to also get the slow background shimmer (keeps filter always on)
};

export default function WaterReflectionText({
  children,
  className = "",
}: WaterReflectionTextProps) {
  const id = useId().replace(/:/g, "");
  const filterId = `water-warp-${id}`;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const filterRef = useRef<SVGFilterElement | null>(null);
  const imageRef = useRef<SVGFEImageElement | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const el = containerRef.current;
    const filter = filterRef.current;
    const feImage = imageRef.current;
    if (!el || !filter || !feImage) return;

    const C = CONFIG;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: false })!;
    let img: ImageData | null = null;

    const wake: WaterSample = { h: 0, sx: 0, sy: 0 };
    const amb: WaterSample = { h: 0.5, sx: 0, sy: 0 };
    const enc = (px: number) =>
      128 + Math.max(-1, Math.min(1, px / C.maxPx)) * 127;

    let filterOn = false;
    let rafId = 0;

    const buildMap = () => {
      const r = el.getBoundingClientRect();
      const w = Math.max(1, Math.ceil(r.width / C.cell));
      const h = Math.max(1, Math.ceil(r.height / C.cell));

      if (canvas.width !== w || canvas.height !== h || !img) {
        canvas.width = w;
        canvas.height = h;
        img = ctx.createImageData(w, h);
        for (let i = 0; i < img.data.length; i += 4) {
          img.data[i] = 128;
          img.data[i + 1] = 128;
          img.data[i + 2] = 128;
          img.data[i + 3] = 255;
        }
        for (const [k, v] of [
          ["x", 0], ["y", 0], ["width", r.width], ["height", r.height],
        ] as const) {
          filter.setAttribute(k, String(v));
          feImage.setAttribute(k, String(v));
        }
      } else {
        filter.setAttribute("width", String(r.width));
        filter.setAttribute("height", String(r.height));
        feImage.setAttribute("width", String(r.width));
        feImage.setAttribute("height", String(r.height));
      }

      const t = waterField.time();
      const vh = window.innerHeight;
      const d = img.data;

      for (let y = 0; y < h; y++) {
        const vy = r.top + (y + 0.5) * C.cell;
        const offscreen = vy < -40 || vy > vh + 40;
        for (let x = 0; x < w; x++) {
          const o = (y * w + x) * 4;
          if (offscreen) {
            d[o] = 128;
            d[o + 1] = 128;
            continue;
          }
          const vx = r.left + (x + 0.5) * C.cell;
          waterField.sampleWake(vx, vy, wake);
          let dx = wake.sx * C.wakeShift;
          let dy = wake.sy * C.wakeShift;
          if (C.ambientShift) {
            waterField.sampleAmbient(vx, vy, t, amb);
            dx += amb.sx * C.ambientShift;
            dy += amb.sy * C.ambientShift;
          }
          d[o] = enc(dx);
          d[o + 1] = enc(dy);
        }
      }

      ctx.putImageData(img, 0, 0);
      feImage.setAttribute("href", canvas.toDataURL());
    };

    const animate = () => {
      if (waterField.active || C.ambientShift > 0) {
        buildMap();
        if (!filterOn) {
          el.style.filter = `url(#${filterId})`;
          filterOn = true;
        }
      } else if (filterOn) {
        el.style.filter = "none"; // idle: crisp, zero-cost text
        filterOn = false;
      }
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      el.style.filter = "";
    };
  }, [filterId]);

  return (
    <>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <filter
          ref={filterRef}
          id={filterId}
          filterUnits="userSpaceOnUse"
          primitiveUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="100"
          height="100"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            ref={imageRef}
            x="0"
            y="0"
            width="100"
            height="100"
            preserveAspectRatio="none"
            result="map"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="map"
            scale={CONFIG.maxPx * 2}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>
      <div ref={containerRef} className={className}>
        {children}
      </div>
    </>
  );
}