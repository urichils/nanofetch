"use client";

import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  char: string;
  color: string;
  alpha: number;
  decay: number;
  size: number;
}

export default function CursorParticles() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    const config = {
      chars: ["0", "1", "*", ".", "+", "/", "-", "×"],
      colors: ["#a6e3a1", "#89b4fa", "#f38ba8", "#cdd6f4"],
      spawnRate: 2,
      gravity: 0.18,
      drag: 0.98,
      bounce: 0.55,
      maxParticles: 250,
      fontSize: 13,
    };

    const particles: Particle[] = [];
    let lastX: number | null = null;
    let lastY: number | null = null;
    let animationFrameId: number;

    const spawnParticles = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      count = config.spawnRate
    ) => {
      for (let i = 0; i < count; i++) {
        if (particles.length >= config.maxParticles) particles.shift();

        particles.push({
          x,
          y,
          vx: vx * 0.25 + (Math.random() - 0.5) * 3.5,
          vy: vy * 0.25 + (Math.random() - 0.8) * 3.5,
          char: config.chars[Math.floor(Math.random() * config.chars.length)],
          color: config.colors[Math.floor(Math.random() * config.colors.length)],
          alpha: 1,
          decay: 0.012 + Math.random() * 0.015,
          size: config.fontSize + (Math.random() > 0.7 ? 2 : 0),
        });
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      const vx = lastX !== null ? e.clientX - lastX : 0;
      const vy = lastY !== null ? e.clientY - lastY : 0;
      lastX = e.clientX;
      lastY = e.clientY;

      if (Math.hypot(vx, vy) > 1) {
        spawnParticles(e.clientX, e.clientY, vx, vy);
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      spawnParticles(e.clientX, e.clientY, 0, -4, 14);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mousedown", handleMouseDown);

    (window as any).cursorFX = {
      setColors: (colors: string[]) => (config.colors = colors),
      setChars: (chars: string[]) => (config.chars = chars),
      burst: (x = width / 2, y = height / 2) =>
        spawnParticles(x, y, 0, -6, 30),
    };

    const loop = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        p.vx *= config.drag;
        p.vy = p.vy * config.drag + config.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;

        if (p.y >= height - p.size / 2) {
          p.y = height - p.size / 2;
          p.vy *= -config.bounce;
          p.vx *= 0.85;
        }

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.font = `${p.size}px monospace`;
        ctx.fillText(p.char, p.x, p.y);
      }

      ctx.globalAlpha = 1;
      animationFrameId = requestAnimationFrame(loop);
    };

    loop();

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mousedown", handleMouseDown);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-50"
      aria-hidden="true"
    />
  );
}