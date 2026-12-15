"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { waterField, GRID_H, BRUSH, GRAD_SCALE } from "./WaterField";

/* ---------- Tuning knobs ---------- */
const RENDER_SCALE = 0.6; // render resolution; the overlay is soft, so this is a big perf win
const MOVE_AMOUNT = 0.04; // ripple strength per brush stamp while moving
const SPEED_BONUS = 0.08; // extra strength when moving fast
const CLICK_AMOUNT = 0.6;

const vertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  uniform sampler2D uWake; // R = height, G = slope x, B = slope y
  uniform vec2 uResolution;
  uniform float uTime;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);

    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));

    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float waterSurface(vec2 aspectUv, float t, vec2 offset) {
    vec2 p = aspectUv * 4.8 + offset;

    float n1 = noise(p + vec2(t * 0.12, -t * 0.08));
    float n2 = noise(p * 1.85 - vec2(t * 0.09, t * 0.13) + n1 * 1.15);
    float n3 = noise(p * 3.2 + vec2(-t * 0.14, -t * 0.06) - n2 * 0.65);

    return n1 * 0.45 + n2 * 0.35 + n3 * 0.2;
  }

  void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 aspectUv = vec2(vUv.x * aspect, vUv.y);
    vec2 texel = 1.0 / max(uResolution, vec2(1.0));

    vec3 w = texture2D(uWake, vUv).rgb;
    float wh = w.r * 2.0 - 1.0;
    vec2 wg = w.gb * 2.0 - 1.0;

    vec2 offset = wg * 0.9 + vec2(wh * 0.14, -wh * 0.12);

    float h  = waterSurface(aspectUv, uTime, offset);
    float hx = waterSurface(aspectUv + vec2(texel.x * 3.0 * aspect, 0.0), uTime, offset);
    float hy = waterSurface(aspectUv + vec2(0.0, texel.y * 3.0), uTime, offset);

    float tilt = clamp(length(vec2(h - hx, h - hy)) * 22.0 + length(wg) * 0.8, 0.0, 1.0);
    float shade = smoothstep(0.28, 0.78, h + wh * 0.18);

    vec3 trough = vec3(0.06, 0.08, 0.12);
    vec3 crest = vec3(0.72, 0.80, 0.88);
    vec3 color = mix(trough, crest, shade * 0.6 + tilt * 0.4);

    float alpha = clamp(
      0.06 +
      shade * 0.08 +
      tilt * 0.07 +
      abs(wh) * 0.12,
      0.05,
      0.24
    );

    gl_FragColor = vec4(color * alpha, alpha);
  }
`;

export default function WaterCursor() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(RENDER_SCALE);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      uniforms: {
        uWake: { value: null as THREE.DataTexture | null },
        uResolution: {
          value: new THREE.Vector2(window.innerWidth, window.innerHeight),
        },
        uTime: { value: 0 },
      },
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    scene.add(quad);

    /* ---------- Texture mirrors the shared water field ---------- */
    let bytes = new Uint8Array(0);
    let wakeTexture: THREE.DataTexture | null = null;
    let texW = 0;

    const enc = (v: number) =>
      Math.max(0, Math.min(255, Math.round((v * 0.5 + 0.5) * 255)));

    const upload = () => {
      if (!wakeTexture) return;
      const W = waterField.gridW;
      const H = GRID_H;
      const cur = waterField.cur;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const dx = x > 0 && x < W - 1 ? cur[i + 1] - cur[i - 1] : 0;
          const dy = y > 0 && y < H - 1 ? cur[i + W] - cur[i - W] : 0;
          const o = i * 4;
          bytes[o] = enc(cur[i]);
          bytes[o + 1] = enc(dx * GRAD_SCALE);
          bytes[o + 2] = enc(dy * GRAD_SCALE);
          bytes[o + 3] = 255;
        }
      }
      wakeTexture.needsUpdate = true;
    };

    const syncGrid = () => {
      waterField.resize(window.innerWidth, window.innerHeight);
      if (wakeTexture && texW === waterField.gridW) return;

      texW = waterField.gridW;
      bytes = new Uint8Array(texW * GRID_H * 4);
      wakeTexture?.dispose();
      wakeTexture = new THREE.DataTexture(bytes, texW, GRID_H, THREE.RGBAFormat);
      wakeTexture.minFilter = THREE.LinearFilter;
      wakeTexture.magFilter = THREE.LinearFilter;
      wakeTexture.wrapS = THREE.ClampToEdgeWrapping;
      wakeTexture.wrapT = THREE.ClampToEdgeWrapping;
      material.uniforms.uWake.value = wakeTexture;
      waterField.markDirty();
    };
    syncGrid();

    /* ---------- Input ---------- */
    let lastX: number | null = null;
    let lastY: number | null = null;

    const onPointerMove = (e: PointerEvent) => {
      const x = e.clientX;
      const y = e.clientY;

      if (lastX === null || lastY === null) {
        const { gx, gy } = waterField.toGrid(x, y);
        waterField.stampGrid(gx, gy, MOVE_AMOUNT);
      } else {
        const speedN = Math.min(Math.hypot(x - lastX, y - lastY), 36) / 36;
        const amount = MOVE_AMOUNT + speedN * SPEED_BONUS;

        // Stamp along the path so fast swipes leave a continuous wake
        const a = waterField.toGrid(lastX, lastY);
        const b = waterField.toGrid(x, y);
        const dist = Math.hypot(b.gx - a.gx, b.gy - a.gy);
        const steps = Math.max(1, Math.ceil(dist / (BRUSH * 0.5)));
        for (let s = 1; s <= steps; s++) {
          const k = s / steps;
          waterField.stampGrid(
            a.gx + (b.gx - a.gx) * k,
            a.gy + (b.gy - a.gy) * k,
            amount
          );
        }
      }
      lastX = x;
      lastY = y;
    };

    const onPointerDown = (e: PointerEvent) => {
      const { gx, gy } = waterField.toGrid(e.clientX, e.clientY);
      waterField.stampGrid(gx, gy, CLICK_AMOUNT);
    };

    const resetPointer = () => {
      lastX = null;
      lastY = null;
    };

    const onResize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
      material.uniforms.uResolution.value.set(
        window.innerWidth,
        window.innerHeight
      );
      syncGrid();
    };

    window.addEventListener("resize", onResize);
    if (!reduceMotion) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("pointerdown", onPointerDown, { passive: true });
      window.addEventListener("pointerup", resetPointer, { passive: true });
      window.addEventListener("pointercancel", resetPointer, { passive: true });
      document.documentElement.addEventListener("mouseleave", resetPointer);
    }

    /* ---------- Loop ---------- */
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      const dt = Math.min(clock.getDelta(), 0.1);

      if (!reduceMotion) {
        waterField.update(dt);
        if (waterField.consumeDirty()) upload();
      }

      material.uniforms.uTime.value = reduceMotion ? 0 : waterField.time();
      renderer.render(scene, camera);

      if (!reduceMotion) rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", resetPointer);
      window.removeEventListener("pointercancel", resetPointer);
      document.documentElement.removeEventListener("mouseleave", resetPointer);
      cancelAnimationFrame(rafId);
      quad.geometry.dispose();
      material.dispose();
      wakeTexture?.dispose();
      renderer.dispose();
      waterField.reset();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 pointer-events-none z-40"
      aria-hidden="true"
    />
  );
}