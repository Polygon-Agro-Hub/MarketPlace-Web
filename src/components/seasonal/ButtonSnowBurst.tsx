"use client";

import { useEffect } from "react";
import { isSnowDay } from "./Snowfall";

const FLAKE_COUNT = 10;
const DURATION = 650; 
const DISTANCE = 42;
const BUTTON_SELECTOR =
  'button, [role="button"], input[type="submit"], input[type="button"]';

function burst(x: number, y: number) {
  for (let i = 0; i < FLAKE_COUNT; i++) {
    const flake = document.createElement("span");
    flake.textContent = "❄";
    flake.setAttribute("aria-hidden", "true");
    const size = 9 + Math.random() * 7;
    Object.assign(flake.style, {
      position: "fixed",
      left: `${x}px`,
      top: `${y}px`,
      fontSize: `${size}px`,
      lineHeight: "1",
      color: "#FFFFFF",
      // soft blue edge so flakes still show on white backgrounds
      textShadow: "0 0 2px rgba(90,130,200,0.9), 0 0 4px rgba(90,130,200,0.5)",
      pointerEvents: "none",
      userSelect: "none",
      zIndex: "2147483647",
      willChange: "transform, opacity",
    });
    document.body.appendChild(flake);

    // Spread evenly around a circle, with a little randomness
    const angle =
      (i / FLAKE_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
    const dist = DISTANCE * (0.6 + Math.random() * 0.6);
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist;
    const spin = (Math.random() - 0.5) * 240;

    const anim = flake.animate(
      [
        { transform: "translate(-50%, -50%) scale(0.3) rotate(0deg)", opacity: 1 },
        {
          transform: `translate(calc(-50% + ${dx * 0.7}px), calc(-50% + ${dy * 0.7}px)) scale(1) rotate(${spin * 0.6}deg)`,
          opacity: 1,
          offset: 0.45,
        },
        {
          // drift down a bit at the end, like falling snow
          transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 14}px)) scale(0.8) rotate(${spin}deg)`,
          opacity: 0,
        },
      ],
      { duration: DURATION, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" },
    );
    anim.onfinish = () => flake.remove();
  }
}

export default function ButtonSnowBurst() {
  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (!isSnowDay() || reduceMotion) return;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return; // main button / touch only
      const btn = (e.target as Element | null)?.closest?.(BUTTON_SELECTOR);
      if (!btn) return;
      if (
        (btn as HTMLButtonElement).disabled ||
        btn.getAttribute("aria-disabled") === "true"
      )
        return;
      burst(e.clientX, e.clientY);
    };

    document.addEventListener("pointerdown", onPointerDown, { passive: true });
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  return null;
}
