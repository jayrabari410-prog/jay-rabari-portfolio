import { useEffect, useRef, type ReactNode } from "react";
import { clamp, fitCanvas, lerp, mix, prefersStill, smoothstep } from "../lib/canvas";

export interface StrandPalette {
  ground: string;
  phases: readonly [string, string, string];
}

interface StrandsProps {
  palette: StrandPalette;
  /** Index of the strand to bring forward, or null for all three. */
  focus?: number | null;
  /** How far the letters reach above the first baseline, in ems. */
  rise?: number;
  /** How far the letters drop below the last baseline, in ems. */
  drop?: number;
  className?: string;
  /** Text to wrap. Each line needs a <Baseline /> so the axis can be found. */
  children: ReactNode;
}

const TAU = Math.PI * 2;

/** Zero-size marker that sits on the text baseline. */
export function Baseline() {
  return (
    <span
      data-baseline
      aria-hidden="true"
      style={{ display: "inline-block", width: 0, height: 0, verticalAlign: "baseline" }}
    />
  );
}

/**
 * Three conductors, 120 degrees apart, twisted around the text.
 *
 * Seen from the side a rotating three-phase system is three helices, so each
 * strand has a real depth: the near half is drawn on a canvas above the text
 * and the far half on a canvas below it.
 */
export default function Strands({
  palette,
  focus = null,
  rise = 0.7,
  drop = 0.18,
  className = "",
  children,
}: StrandsProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const frontRef = useRef<HTMLCanvasElement>(null);
  const focusRef = useRef<number | null>(focus);
  const redrawRef = useRef<() => void>(() => {});

  useEffect(() => {
    focusRef.current = focus;
    redrawRef.current();
  }, [focus]);

  useEffect(() => {
    const stage = stageRef.current;
    const back = backRef.current;
    const front = frontRef.current;
    const backCtx = back?.getContext("2d");
    const frontCtx = front?.getContext("2d");
    if (!stage || !back || !front || !backCtx || !frontCtx) return;

    const still = prefersStill();
    let width = 0;
    let height = 0;
    let axis = 0;
    let amp = 0;
    let strand = 10;
    let turns = 1.5;

    let frame = 0;
    let visible = false;
    // Off-screen strands sit fully drawn; the entrance plays when first seen.
    let entered = stage.getBoundingClientRect().top < window.innerHeight;
    let last = 0;
    let age = 0;
    let travel = 0.75;
    let bend = 0;
    let bendTarget = 0;
    const emphasis = [1, 1, 1];

    const measure = () => {
      ({ width, height } = fitCanvas(back, backCtx));
      fitCanvas(front, frontCtx);
      const box = stage.getBoundingClientRect();
      const marks = [...stage.querySelectorAll<HTMLElement>("[data-baseline]")];
      if (!marks.length) return;
      const size = parseFloat(getComputedStyle(marks[0]).fontSize);
      const lines = marks.map((m) => m.getBoundingClientRect().bottom - box.top);
      // Crests clear the tallest and lowest letters, so a strand never has to
      // change sides while it is on top of one.
      const top = Math.min(...lines) - size * rise;
      const bottom = Math.max(...lines) + size * drop;
      axis = (top + bottom) / 2;
      amp = (bottom - top) / 2 + size * 0.045;
      strand = clamp(size * 0.05, 7.5, 20);
      turns = clamp(width / (amp * 6.4), 0.95, 2.6);
    };

    const ribbon = (
      ctx: CanvasRenderingContext2D,
      i: number,
      from: number,
      to: number,
      k: number,
      offset: number,
      energy: number,
      grow: number,
    ) => {
      const n = Math.max(6, Math.ceil((to - from) / 5));
      const flat = axis + (i - 1) * strand * 2.1;
      const lower: number[] = [];
      ctx.beginPath();
      for (let s = 0; s <= n; s++) {
        const x = from + ((to - from) * s) / n;
        const angle = k * x + offset;
        const sin = Math.sin(angle);
        const cos = Math.cos(angle);
        const y = lerp(flat, axis - amp * sin, energy);
        const slope = -amp * cos * k * energy;
        const inv = 1 / Math.hypot(1, slope);
        const half =
          0.5 * strand * (1 + 0.26 * cos * energy) * emphasis[i] +
          grow * smoothstep(0.04, 0.5, Math.abs(cos));
        const nx = -slope * inv * half;
        const ny = inv * half;
        if (s === 0) ctx.moveTo(x - nx, y - ny);
        else ctx.lineTo(x - nx, y - ny);
        lower.push(x + nx, y + ny);
      }
      for (let p = lower.length - 2; p >= 0; p -= 2) ctx.lineTo(lower[p], lower[p + 1]);
      ctx.closePath();
      ctx.fill();
    };

    const draw = () => {
      backCtx.clearRect(0, 0, width, height);
      frontCtx.clearRect(0, 0, width, height);
      if (!width) return;

      // Lines run in flat, then twist up to full amplitude with a small settle.
      const settled = still || !entered;
      const reveal = settled ? 1 : smoothstep(0, 1, age / 1.15);
      const t = Math.max(0, age - 0.5);
      const energy = settled ? 1 : 1 - Math.exp(-4.2 * t) * Math.cos(4.6 * t);

      const k = ((TAU * turns) / width) * (1 + bend * 0.12);
      const start = -24;
      const end = start + (width + 48) * reveal;
      const gap = strand * 0.42;

      for (let i = 0; i < 3; i++) {
        const offset = (i * TAU) / 3 - travel - (k * width) / 2;
        const colour = palette.phases[i];
        const strength = smoothstep(0.7, 1, emphasis[i]);
        const first = Math.floor((k * start + offset) / Math.PI + 0.5);
        const final = Math.floor((k * end + offset) / Math.PI + 0.5);

        for (let n = first; n <= final; n++) {
          const near = (n & 1) === 0;
          const runStart = ((n - 0.5) * Math.PI - offset) / k;
          const runEnd = ((n + 0.5) * Math.PI - offset) / k;
          // Far runs tuck under the near ones, and the gap that separates a
          // near strand from what it crosses starts clear of the crest, so the
          // two halves join without a seam.
          const tuck = near ? 0 : 4;
          const from = Math.max(start, runStart - tuck);
          const to = Math.min(end, runEnd + tuck);
          if (to <= from) continue;

          const ctx = near ? frontCtx : backCtx;
          if (near) {
            const inset = (runEnd - runStart) * 0.04;
            const gapFrom = Math.max(start, runStart + inset);
            const gapTo = Math.min(end, runEnd - inset);
            ctx.fillStyle = palette.ground;
            if (gapTo > gapFrom) ribbon(ctx, i, gapFrom, gapTo, k, offset, energy, gap);
          }
          const fill = ctx.createLinearGradient(runStart, 0, runEnd, 0);
          for (let s = 0; s <= 4; s++) {
            const depth = Math.sin((s / 4) * Math.PI);
            const base = near ? lerp(0.93, 1, depth) : lerp(0.93, 0.66, depth);
            fill.addColorStop(s / 4, mix(palette.ground, colour, base * lerp(0.3, 1, strength)));
          }
          ctx.fillStyle = fill;
          ribbon(ctx, i, from, to, k, offset, energy, 0);
        }
      }
    };

    const settle = (dt: number) => {
      const ease = 1 - Math.exp(-dt * 8);
      for (let i = 0; i < 3; i++) {
        const goal = focusRef.current === null ? 1 : focusRef.current === i ? 1.22 : 0.7;
        emphasis[i] += (goal - emphasis[i]) * ease;
      }
      bend += (bendTarget - bend) * (1 - Math.exp(-dt * 2.6));
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      age += dt;
      travel += dt * 0.5;
      settle(dt);
      draw();
      frame = requestAnimationFrame(tick);
    };

    const play = () => {
      cancelAnimationFrame(frame);
      if (still || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    redrawRef.current = () => {
      if (!still) return;
      settle(1);
      draw();
    };

    const refresh = () => {
      measure();
      draw();
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const box = stage.getBoundingClientRect();
      bendTarget = clamp(((event.clientX - box.left) / box.width) * 2 - 1, -1, 1);
    };
    const onLeave = () => {
      bendTarget = 0;
    };

    const resize = new ResizeObserver(refresh);
    resize.observe(stage);
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) entered = true;
      play();
    });
    watch.observe(stage);
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerleave", onLeave);
    document.fonts?.ready.then(refresh);
    refresh();

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      watch.disconnect();
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
    };
  }, [palette, rise, drop]);

  return (
    <div ref={stageRef} className={`relative ${className}`}>
      <canvas ref={backRef} aria-hidden="true" className="absolute inset-0 size-full" />
      <div className="relative">{children}</div>
      <canvas
        ref={frontRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full"
      />
    </div>
  );
}
