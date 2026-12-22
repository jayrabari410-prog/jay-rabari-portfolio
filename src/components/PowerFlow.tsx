import { useEffect, useRef } from "react";
import { clamp, fitCanvas, prefersStill, smoothstep } from "../lib/canvas";
import { POWER_MW } from "../lib/lineLoss";

/** One line for every megawatt sent. */
const LINES = POWER_MW;

/**
 * Power flowing left to right. Loss is even along the wire, so lines leave the
 * bundle at even intervals and rise as heat. Those that reach the right edge
 * are the megawatts that arrive.
 */
export default function PowerFlow({ share }: { share: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const goalRef = useRef(share);
  const redrawRef = useRef<() => void>(() => {});

  useEffect(() => {
    goalRef.current = share;
    redrawRef.current();
  }, [share]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const still = prefersStill();
    let width = 0;
    let height = 0;
    let pitch = 3;
    let stroke = 1;
    let headroom = 100;
    let shown = goalRef.current;
    let clock = 0;
    let last = 0;
    let frame = 0;

    const layout = () => {
      const w = canvas.clientWidth;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // Whole device pixels keep a hundred fine lines crisp and even.
      pitch = clamp(Math.round((w / 480) * dpr) / dpr, 2, 4);
      stroke = Math.max(1, Math.round(pitch * 0.42 * dpr)) / dpr;
      headroom = Math.round(clamp(w * 0.09, 84, 150));
      canvas.style.height = `${headroom + LINES * pitch}px`;
      ({ width, height } = fitCanvas(canvas, ctx));
    };

    const lineY = (i: number) => headroom + i * pitch + stroke / 2;
    /** Where line i turns off as heat. Beyond the right edge means it arrives. */
    const turnAt = (i: number) => (width * (i + 1)) / (LINES * Math.max(shown, 1e-5));

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      if (!width) return;
      const radius = clamp(width * 0.05, 26, 72);
      const bendAt = (i: number) => Math.min(width, Math.max(0, turnAt(i) - radius));

      ctx.lineWidth = stroke;
      ctx.lineCap = "butt";

      ctx.strokeStyle = "rgba(255,255,255,0.62)";
      ctx.beginPath();
      for (let i = 0; i < LINES; i++) {
        ctx.moveTo(0, lineY(i));
        ctx.lineTo(bendAt(i), lineY(i));
      }
      ctx.stroke();

      // Brighter dashes run along the lines to show direction.
      const period = 460;
      ctx.strokeStyle = "#ffffff";
      ctx.beginPath();
      for (let i = 0; i < LINES; i++) {
        const y = lineY(i);
        const end = bendAt(i);
        const offset = (clock * 210 + ((i * 193) % period)) % period;
        const length = 90 + ((i * 71) % 110);
        for (let x = offset - period; x < end; x += period) {
          const from = Math.max(0, x);
          const to = Math.min(end, x + length);
          if (to > from) {
            ctx.moveTo(from, y);
            ctx.lineTo(to, y);
          }
        }
      }
      ctx.stroke();

      // Heat: each lost line curls upward, wavers and fades out.
      const fade = ctx.createLinearGradient(0, 0, 0, height);
      fade.addColorStop(0, "rgba(255,255,255,0)");
      fade.addColorStop(headroom / height, "rgba(255,255,255,0.5)");
      fade.addColorStop(1, "rgba(255,255,255,0.95)");
      ctx.strokeStyle = fade;
      ctx.lineWidth = stroke * 1.15;
      ctx.beginPath();
      for (let i = 0; i < LINES; i++) {
        const turn = turnAt(i);
        if (turn - radius > width) break;
        const y = lineY(i);
        const start = Math.max(0, turn - radius);
        const reach = turn - start;
        const lift = Math.min(radius * 1.1, y);
        ctx.moveTo(start, y);
        ctx.bezierCurveTo(
          start + reach * 0.62,
          y,
          turn,
          y - lift * 0.38,
          turn,
          y - lift,
        );
        const from = y - lift;
        for (let up = 6; up <= from + 6; up += 6) {
          const sway =
            Math.sin(up * 0.034 - clock * 2.1 + i * 1.7) * 7 * smoothstep(0, 90, up) +
            up * 0.1;
          ctx.lineTo(turn + sway, from - up);
        }
      }
      ctx.stroke();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      clock += dt;
      shown += (goalRef.current - shown) * (1 - Math.exp(-dt * 7));
      draw();
      frame = requestAnimationFrame(tick);
    };

    redrawRef.current = () => {
      if (!still) return;
      shown = goalRef.current;
      draw();
    };

    const resize = new ResizeObserver(() => {
      layout();
      draw();
    });
    resize.observe(canvas);
    const watch = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (still || !entry.isIntersecting) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    });
    watch.observe(canvas);
    layout();
    draw();

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      watch.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="block h-96 w-full" />;
}
