"use client";

import { useEffect, useRef, useState } from "react";

const CONFETTI_ENABLED = true;
const CONFETTI_TEST = false;
const CONFETTI_FIRST_DAY = { month: 12, day: 30 };
const CONFETTI_LAST_DAY = { month: 1, day: 10 };

// The range wraps over the year end (30 Dec -> 10 Jan)
export function isConfettiDay(date = new Date()): boolean {
  if (!CONFETTI_ENABLED) return false;
  if (CONFETTI_TEST) return true;
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const afterStart =
    m > CONFETTI_FIRST_DAY.month ||
    (m === CONFETTI_FIRST_DAY.month && d >= CONFETTI_FIRST_DAY.day);
  const beforeEnd =
    m < CONFETTI_LAST_DAY.month ||
    (m === CONFETTI_LAST_DAY.month && d <= CONFETTI_LAST_DAY.day);
  return afterStart || beforeEnd;
}

// Colours picked from the reference image
const COLORS = [
  "#00A3E0", // bright blue
  "#FFE600", // yellow
  "#E8553A", // orange red
  "#9CCB86", // soft green
  "#F29BC4", // pink
  "#7FA3D6", // steel blue
  "#CFE8F5", // pale blue
  "#D9C3E3", // lavender
];

type Piece = {
  x: number;
  y: number;
  w: number; // width (px)
  h: number; // height (px)
  color: string;
  alpha: number;
  speed: number; // fall speed (px per frame at 60fps)
  drift: number; // sideways sway amount
  phase: number; // sway phase
  rot: number; // rotation (radians)
  spin: number; // rotation speed
  flip: number; // 3D flip phase, makes the piece "flutter"
  flipSpeed: number;
};

export default function NewYearConfetti() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(false);

  // Decide on the client only (date + motion preference), avoids SSR mismatch
  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    setActive(isConfettiDay() && !reduceMotion);
  }, []);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let pieces: Piece[] = [];
    let frame = 0;
    let last = performance.now();

    const makePiece = (startAnywhere: boolean): Piece => {
      // Mostly tiny bits, a few bigger ones, like the reference image
      const size = Math.random() < 0.75 ? 2 + Math.random() * 3 : 5 + Math.random() * 4;
      return {
        x: Math.random() * width,
        y: startAnywhere ? Math.random() * height : -12,
        w: size,
        h: size * (1.2 + Math.random() * 0.6),
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        alpha: 0.65 + Math.random() * 0.35,
        speed: 0.5 + Math.random() * 1.0,
        drift: 0.3 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.04,
        flip: Math.random() * Math.PI * 2,
        flipSpeed: 0.03 + Math.random() * 0.05,
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Fewer pieces on small screens
      const count = width < 768 ? 60 : 130;
      if (pieces.length > count) pieces = pieces.slice(0, count);
      while (pieces.length < count) pieces.push(makePiece(true));
    };

    const draw = (now: number) => {
      // Keep speed the same on 60Hz / 120Hz screens
      const step = Math.min((now - last) / 16.67, 3);
      last = now;

      ctx.clearRect(0, 0, width, height);
      for (const p of pieces) {
        p.phase += 0.012 * step;
        p.y += p.speed * step;
        p.x += Math.sin(p.phase) * p.drift * 0.5 * step;
        p.rot += p.spin * step;
        p.flip += p.flipSpeed * step;

        if (p.y > height + 14) Object.assign(p, makePiece(false));
        if (p.x > width + 14) p.x = -14;
        if (p.x < -14) p.x = width + 14;

        // Squash the height with the flip phase so the piece looks like it turns over
        const flipScale = Math.max(0.15, Math.abs(Math.cos(p.flip)));

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, (-p.h * flipScale) / 2, p.w, p.h * flipScale);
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
