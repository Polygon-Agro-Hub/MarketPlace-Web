"use client";

import { useEffect, useRef, useState } from "react";

const SNOW_ENABLED = true;
const SNOW_FIRST_DAY = { month: 12, day: 1 }; // 1 December
const SNOW_LAST_DAY = { month: 12, day: 30 }; // 30 December

export function isSnowDay(date = new Date()): boolean {
  if (!SNOW_ENABLED) return false;
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const afterStart =
    m > SNOW_FIRST_DAY.month ||
    (m === SNOW_FIRST_DAY.month && d >= SNOW_FIRST_DAY.day);
  const beforeEnd =
    m < SNOW_LAST_DAY.month ||
    (m === SNOW_LAST_DAY.month && d <= SNOW_LAST_DAY.day);
  return afterStart && beforeEnd;
}

type Flake = {
  x: number;
  y: number;
  r: number; // radius
  speed: number; // fall speed (px per frame at 60fps)
  drift: number; // sideways sway amount
  phase: number; // sway phase
  alpha: number;
  rot: number; // current rotation (radians)
  spin: number; // rotation speed
};

// One six-armed snowflake crystal centred on (0, 0) with arm length r
function drawCrystal(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    // main arm
    ctx.moveTo(0, 0);
    ctx.lineTo(cos * r, sin * r);
    // two little branches on each arm
    for (const [at, len] of [
      [0.5, 0.32],
      [0.78, 0.2],
    ]) {
      const bx = cos * r * at;
      const by = sin * r * at;
      for (const side of [-1, 1]) {
        const ba = a + side * (Math.PI / 4);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(ba) * r * len, by + Math.sin(ba) * r * len);
      }
    }
  }
  ctx.stroke();
}

export default function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(false);

  // Decide on the client only (date + motion preference), avoids SSR mismatch
  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    setActive(SNOW_ENABLED && isSnowDay() && !reduceMotion);
  }, []);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let frame = 0;
    let last = performance.now();

    const makeFlake = (startAnywhere: boolean): Flake => ({
      x: Math.random() * width,
      y: startAnywhere ? Math.random() * height : -10,
      r: 1.8 + Math.random() * 2.4, // arm length (px)
      speed: 0.4 + Math.random() * 1.1,
      drift: 0.3 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.6 + Math.random() * 0.4,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.03,
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Fewer flakes on small screens
      const count = width < 768 ? 45 : 90;
      if (flakes.length > count) flakes = flakes.slice(0, count);
      while (flakes.length < count) flakes.push(makeFlake(true));
    };

    const draw = (now: number) => {
      // Keep speed the same on 60Hz / 120Hz screens
      const step = Math.min((now - last) / 16.67, 3);
      last = now;

      ctx.clearRect(0, 0, width, height);
      // White crystals with a soft blue edge so they still show on white pages
      ctx.lineCap = "round";
      ctx.shadowColor = "rgba(90, 130, 200, 0.75)";
      ctx.shadowBlur = 2;
      for (const f of flakes) {
        f.phase += 0.01 * step;
        f.y += f.speed * step;
        f.x += Math.sin(f.phase) * f.drift * 0.5 * step;
        f.rot += f.spin * step;

        if (f.y > height + 12) Object.assign(f, makeFlake(false));
        if (f.x > width + 12) f.x = -12;
        if (f.x < -12) f.x = width + 12;

        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.strokeStyle = `rgba(255, 255, 255, ${f.alpha})`;
        ctx.lineWidth = Math.max(0.8, f.r / 6); // thin lines keep tiny crystals crisp
        drawCrystal(ctx, f.r);
        ctx.restore();
      }
      frame = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize);
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0"
      style={{ zIndex: 90 }}
    />
  );
}
