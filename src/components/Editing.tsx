import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import photo from "../assets/images/atal-bridge.webp";
import { photoCredit } from "../content";
import { clamp } from "../lib/canvas";
import Slider from "./Slider";

const neutral = { warmth: 0, contrast: 0, colour: 0 };
type Grade = typeof neutral;

/** Low contrast and low colour, the way footage looks before it is graded. */
const FLAT = "saturate(0.24) contrast(0.52) brightness(1.02)";

const signed = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `\u2212${-v}` : "0");

const controls: { key: keyof Grade; label: string }[] = [
  { key: "warmth", label: "Warmth" },
  { key: "contrast", label: "Contrast" },
  { key: "colour", label: "Colour" },
];

export default function Editing() {
  const frameRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ x: number; y: number; live: boolean } | null>(null);
  const [split, setSplit] = useState(56);
  const [width, setWidth] = useState(1200);
  const [grade, setGrade] = useState<Grade>(neutral);
  const changed = controls.some(({ key }) => grade[key] !== 0);

  const moveTo = (clientX: number) => {
    const box = frameRef.current?.getBoundingClientRect();
    if (!box) return;
    setWidth(box.width);
    setSplit(clamp(((clientX - box.left) / box.width) * 100, 5, 95));
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    // A finger may only be scrolling past, so wait for a sideways move.
    const live = event.pointerType !== "touch";
    dragRef.current = { x: event.clientX, y: event.clientY, live };
    if (live) moveTo(event.clientX);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (!drag.live) {
      const dx = Math.abs(event.clientX - drag.x);
      if (dx < 8 || dx < Math.abs(event.clientY - drag.y)) return;
      drag.live = true;
    }
    moveTo(event.clientX);
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    const still =
      drag && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 8;
    if (drag && !drag.live && still) moveTo(event.clientX);
  };

  const onPointerCancel = () => {
    dragRef.current = null;
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 10 : 2;
    const moves: Record<string, number> = {
      ArrowLeft: split - step,
      ArrowDown: split - step,
      ArrowRight: split + step,
      ArrowUp: split + step,
      Home: 5,
      End: 95,
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    setWidth(frameRef.current?.clientWidth ?? width);
    setSplit(clamp(moves[event.key], 5, 95));
  };

  const graded = `contrast(${1 + (grade.contrast / 100) * 0.4}) saturate(${1 + grade.colour / 100})`;
  const picture = "pointer-events-none absolute inset-0 size-full object-cover";

  return (
    <section id="editing" aria-labelledby="editing-title" className="relative bg-phase-r text-white">
      {/* On the red field on phones, in the open sky of the photo on wide screens. */}
      <div className="px-gutter pt-16 pb-9 md:pointer-events-none md:absolute md:inset-x-0 md:top-0 md:z-10 md:pt-[clamp(2.5rem,5vw,5rem)] md:pb-0 md:text-ink">
        <h2 id="editing-title" className="headline">
          Editing
        </h2>
        <p className="lead mt-4 max-w-[31ch] font-medium md:mt-5">
          One photo, before and after a colour grade. Drag the red line to compare, then try your
          own grade below.
        </p>
      </div>

      <div
        ref={frameRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        className="relative isolate h-[112vw] md:h-[max(34rem,min(60vw,calc(100svh-12rem)))] cursor-ew-resize touch-pan-y overflow-hidden select-none"
      >
        <img
          src={photo}
          alt="The Atal pedestrian bridge crossing the Sabarmati river in Ahmedabad under an evening sky"
          draggable={false}
          className={picture}
          style={{ filter: FLAT }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 isolate"
          style={{ clipPath: `inset(0 0 0 ${split}%)` }}
        >
          <img src={photo} alt="" draggable={false} className={picture} style={{ filter: graded }} />
          <div
            className="absolute inset-0 mix-blend-soft-light"
            style={{
              backgroundColor: grade.warmth >= 0 ? "#ff7a00" : "#005dff",
              opacity: Math.abs(grade.warmth) / 130,
            }}
          />
        </div>

        {/* The playhead rises out of the control strip below. */}
        <div
          className="pointer-events-none absolute inset-y-0 w-0"
          style={{ left: `${split}%` }}
        >
          <div className="absolute inset-y-0 -left-0.5 w-1 bg-phase-r" />
          <span
            aria-hidden="true"
            className="absolute right-14 bottom-3 text-[1.1875rem] font-semibold text-white transition-opacity duration-200"
            style={{ opacity: (split / 100) * width > 130 ? 1 : 0 }}
          >
            Before
          </span>
          <span
            aria-hidden="true"
            className="absolute bottom-3 left-14 text-[1.1875rem] font-semibold text-white transition-opacity duration-200"
            style={{ opacity: (1 - split / 100) * width > 115 ? 1 : 0 }}
          >
            After
          </span>
          <div
            role="slider"
            tabIndex={0}
            aria-label="Position of the before and after line"
            aria-valuemin={5}
            aria-valuemax={95}
            aria-valuenow={Math.round(split)}
            aria-valuetext={`${Math.round(split)}% before, ${100 - Math.round(split)}% after`}
            onKeyDown={onKeyDown}
            className="pointer-events-auto absolute bottom-0 left-0 grid h-13 w-20 -translate-x-1/2 place-items-center rounded-t-2xl bg-phase-r focus-visible:outline-offset-[-7px]"
          >
            <svg viewBox="0 0 40 20" className="w-10" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M10 3 3 10l7 7M30 3l7 7-7 7" />
            </svg>
          </div>
        </div>
      </div>

      <div className="px-gutter pt-9 pb-9 md:pt-10">
        <div className="grid gap-x-12 gap-y-5 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end lg:gap-x-16">
          {controls.map(({ key, label }) => (
            <Slider
              key={key}
              label={label}
              readout={signed(grade[key])}
              value={grade[key]}
              min={-100}
              max={100}
              step={5}
              field="var(--color-phase-r)"
              onChange={(value) => setGrade((g) => ({ ...g, [key]: value }))}
            />
          ))}
          <button
            type="button"
            disabled={!changed}
            onClick={() => setGrade(neutral)}
            className="h-11 justify-self-start rounded-full bg-white px-6 font-semibold text-phase-r transition-opacity duration-200 disabled:cursor-default disabled:opacity-40"
          >
            Reset
          </button>
        </div>
        <p className="mt-7 text-base">
          <a
            href={photoCredit.href}
            target="_blank"
            rel="noreferrer"
            className="underline decoration-white/50 underline-offset-4 transition-colors hover:decoration-white"
          >
            {photoCredit.text}
          </a>
        </p>
      </div>
    </section>
  );
}
