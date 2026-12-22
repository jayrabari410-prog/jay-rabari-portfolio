import { useEffect, useRef } from "react";
import { education } from "../content";
import { clamp, fitCanvas, lerp, mix, prefersStill, smoothstep } from "../lib/canvas";
import {
  BASE_HALF_WIDTH,
  buildTower,
  EARTH_POINTS,
  INSULATORS,
  PHASE_POINTS,
  TOWER_HEIGHT,
  type Vec3,
} from "../lib/tower";

const GROUND = "#d5dad6";
const INK = "#101617";
const PHASES = ["#c8291b", "#f2b51d", "#1a3fae"];

const TOWERS = 9;
/** Distance from the viewer to the nearest tower, in metres. */
const NEAR = 165;
const CAMERA_HEIGHT = 3.4;
const SAG = 8.5;
const LINE_WIDTHS = [0.075, 0.13, 0.22];

const members = buildTower();

/**
 * A transmission line in perspective. The nearest tower is college, the next
 * one back is school. Scrolling raises the towers and strings the conductors.
 */
export default function Education() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const schoolRef = useRef<HTMLLIElement>(null);
  const collegeRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const school = schoolRef.current;
    const college = collegeRef.current;
    if (!canvas || !ctx || !school || !college) return;

    const still = prefersStill();
    let width = 0;
    let height = 0;
    let vanishX = 0;
    let horizon = 0;
    let nearScale = 1;
    let farScale = 1;
    let lateral = 0;
    let gapRatio = 1;
    // Drawn complete while off screen, then raised from the ground on arrival.
    let arrived = false;
    let goal = 1;
    let built = 1;
    let frame = 0;
    let last = 0;

    /** z is metres away from the viewer, measured from the nearest tower. */
    const project = ([x, y]: Vec3, z: number) => {
      const scale = (nearScale * NEAR) / (NEAR + z);
      return {
        x: vanishX + (lateral + x) * scale,
        y: horizon - (y - CAMERA_HEIGHT) * scale,
        scale,
      };
    };

    const span = () => NEAR * (gapRatio - 1);

    const layout = () => {
      ({ width, height } = fitCanvas(canvas, ctx));
      const wide = width >= 768;
      const base = height - (wide ? 212 : 10);
      nearScale = (wide ? Math.min(0.88 * base, 0.64 * width) : 0.94 * width) / TOWER_HEIGHT;
      horizon = base - nearScale * CAMERA_HEIGHT;
      vanishX = width * (wide ? 0.03 : 0.01);
      const nearX = width * (wide ? 0.745 : 0.655);
      const farX = width * (wide ? 0.27 : 0.23);
      lateral = (nearX - vanishX) / nearScale;
      gapRatio = (nearX - vanishX) / (farX - vanishX);
      farScale = nearScale / gapRatio;

      // Captions stand at the feet of their towers on wide screens.
      const place = (el: HTMLElement, index: number) => {
        const foot = project([-BASE_HALF_WIDTH, 0, 0], index * span() + BASE_HALF_WIDTH);
        const y = horizon + CAMERA_HEIGHT * (index ? farScale : nearScale) + 18;
        el.style.translate = wide ? `${foot.x}px ${y}px` : "";
      };
      place(college, 0);
      place(school, 1);
    };

    const fade = (scale: number) => clamp(0.2 + 0.8 * Math.sqrt(scale / nearScale));

    const drawTower = (index: number, rise: number, strength: number) => {
      const z = index * span();
      const { scale } = project([0, 0, 0], z);
      const limit = rise * TOWER_HEIGHT;
      ctx.strokeStyle = mix(GROUND, INK, strength);
      ctx.lineCap = "round";
      for (const weight of [0, 1, 2] as const) {
        ctx.lineWidth = Math.max(0.5, LINE_WIDTHS[weight] * scale);
        ctx.beginPath();
        for (const m of members) {
          if (m.weight !== weight) continue;
          let { a, b } = m;
          if (a[1] > b[1]) [a, b] = [b, a];
          if (a[1] >= limit) continue;
          const cut = b[1] > limit ? (limit - a[1]) / (b[1] - a[1]) : 1;
          const end: Vec3 = [
            lerp(a[0], b[0], cut),
            lerp(a[1], b[1], cut),
            lerp(a[2], b[2], cut),
          ];
          const p = project(a, z + a[2]);
          const q = project(end, z + end[2]);
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
        }
        ctx.stroke();
      }

      if (rise > 0.88) {
        ctx.lineCap = "butt";
        ctx.lineWidth = Math.max(1, scale * 0.46);
        ctx.setLineDash([Math.max(0.6, scale * 0.17), Math.max(0.5, scale * 0.11)]);
        ctx.beginPath();
        for (const [from, to] of INSULATORS) {
          const p = project(from, z);
          const q = project(to, z);
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }
    };

    /** One span of wire. z0 is the nearer end. */
    const drawWire = (
      at: Vec3,
      z0: number,
      z1: number,
      colour: string,
      thickness: number,
      limitX: number,
      strength: number,
    ) => {
      const length = span();
      const steps = 34;
      ctx.lineCap = "round";
      let prev = project(at, z1);
      for (let s = 1; s <= steps; s++) {
        // Even steps on screen rather than along the ground.
        const inv = lerp(1 / (NEAR + z1), 1 / (NEAR + z0), s / steps);
        const z = 1 / inv - NEAR;
        const u = (((z % length) + length) % length) / length;
        const drop = 4 * SAG * u * (1 - u) * (at[1] > 30 ? 0.8 : 1);
        const next = project([at[0], at[1] - drop, 0], z);
        if (prev.x > limitX) return;
        ctx.strokeStyle = mix(GROUND, colour, fade(next.scale) * strength);
        ctx.lineWidth = Math.max(0.9, thickness * next.scale);
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(next.x, next.y);
        ctx.stroke();
        prev = next;
      }
    };

    /** The last span passes the viewer, so each wire runs on until it leaves the frame. */
    const exit = (at: Vec3) =>
      (nearScale * NEAR * (lateral + at[0])) / (width + 60 - vanishX) - NEAR;

    const drawSpan = (index: number, limitX: number, strength: number) => {
      const z1 = index * span();
      const z0 = (at: Vec3) => (index === 0 ? exit(at) : z1 - span());
      for (const at of EARTH_POINTS) drawWire(at, z0(at), z1, INK, 0.1, limitX, 0.75 * strength);
      PHASE_POINTS.forEach((at, i) =>
        drawWire(at, z0(at), z1, PHASES[i], 0.38, limitX, strength),
      );
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      if (!width) return;

      ctx.strokeStyle = mix(GROUND, INK, 0.3);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, Math.round(horizon) + 0.5);
      ctx.lineTo(width, Math.round(horizon) + 0.5);
      ctx.stroke();

      const farX = vanishX + lateral * farScale;
      const rises = [
        smoothstep(0.2, 0.62, built),
        smoothstep(0, 0.32, built),
      ];
      const strung = lerp(farX - 14 * farScale, width * 1.06, clamp((built - 0.3) / 0.7));

      for (let i = TOWERS - 1; i >= 0; i--) {
        const { scale } = project([0, 0, 0], i * span());
        const rise = rises[i] ?? 1;
        // Unbuilt towers show as a faint plan of what is coming.
        if (rise < 1) drawTower(i, 1, 0.16);
        if (rise > 0) drawTower(i, rise, i === 0 ? 1 : fade(scale));
        if (i <= 1 && built < 1) drawSpan(i, Infinity, 0.14);
        drawSpan(i, i > 1 ? Infinity : strung, 1);
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      built += (goal - built) * (1 - Math.exp(-dt * 7));
      if (goal - built < 0.002) built = goal;
      draw();
      frame = built === goal ? 0 : requestAnimationFrame(tick);
    };

    const onScroll = () => {
      if (still) return;
      const box = canvas.getBoundingClientRect();
      if (!arrived) {
        if (box.top > window.innerHeight - 60) return;
        arrived = true;
        goal = 0;
        built = 0;
        draw();
      }
      const next = clamp((window.innerHeight * 0.86 - box.top) / (box.height * 0.8));
      // What is built stays built.
      if (next <= goal) return;
      goal = next;
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const resize = new ResizeObserver(() => {
      layout();
      draw();
      onScroll();
    });
    resize.observe(canvas);
    window.addEventListener("scroll", onScroll, { passive: true });
    layout();
    draw();
    onScroll();

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <section
      id="education"
      aria-labelledby="education-title"
      className="relative pb-16 md:h-[clamp(38rem,calc(100svh-var(--spacing-header)),60rem)] md:pb-0"
    >
      <h2
        id="education-title"
        className="headline absolute top-16 left-0 z-10 px-gutter md:top-[7%]"
      >
        Education
      </h2>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="block h-[calc(104vw+10.5rem)] w-full [mask-image:linear-gradient(to_bottom,transparent,#000_4.5rem)] md:absolute md:inset-0 md:h-full"
      />
      <ol className="grid gap-7 px-gutter pt-7 md:block md:p-0">
        <li ref={schoolRef} className="md:absolute md:top-0 md:left-0">
          <h3 className="text-[1.625rem] leading-[1.05] font-bold tracking-[-0.015em]">
            {education.school.name}
          </h3>
          <p className="mt-1 text-soft">{education.school.detail}</p>
        </li>
        <li ref={collegeRef} className="md:absolute md:top-0 md:left-0 md:w-[25vw] md:min-w-60">
          <h3 className="text-[clamp(2.25rem,3.1vw,3.25rem)] leading-[0.96] font-extrabold tracking-[-0.025em]">
            {education.college.name.replace("of ", "of\u00a0")}
          </h3>
          <p className="mt-2 text-[1.1875rem] leading-snug">
            {education.college.detail}
            <span className="block text-soft">{education.college.place}</span>
          </p>
        </li>
      </ol>
    </section>
  );
}
