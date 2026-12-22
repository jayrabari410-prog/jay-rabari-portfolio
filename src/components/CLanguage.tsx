import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { BALANCED_SHIFT, programSource, runProgram } from "../lib/threePhase";
import Slider from "./Slider";

const TOKENS =
  /(\/\*.*?\*\/)|("(?:\\.|[^"\\])*")|(#\w+)|\b(int|char|double|void|for|return)\b|(?<=SHIFT )(\d+)/g;

/** Weight and tone carry the syntax, so the code stays in ink on yellow. */
function highlight(line: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let at = 0;
  for (const match of line.matchAll(TOKENS)) {
    const [text, comment, string, directive, keyword, shift] = match;
    if (match.index > at) parts.push(line.slice(at, match.index));
    const className = comment
      ? "text-[#4d3d0a]"
      : string
        ? "text-[#7d1408]"
        : directive || keyword
          ? "font-bold"
          : shift
            ? "rounded-[3px] bg-ink px-[0.35em] py-[0.15em] font-bold text-phase-y"
            : "";
    parts.push(
      <span key={match.index} className={className}>
        {text}
      </span>,
    );
    at = match.index + text.length;
  }
  parts.push(line.slice(at));
  return parts;
}

const letterColour: Record<string, string> = {
  R: "text-[#ff5b45]",
  Y: "text-[#f7bd2b]",
  B: "text-[#6f93ff]",
  "|": "text-[#5d6b6a] font-normal",
};

const paint = (cells: string) =>
  cells.split(/([RYB|])/).map((bit, i) =>
    letterColour[bit] ? (
      <span key={i} className={letterColour[bit]}>
        {bit}
      </span>
    ) : (
      bit
    ),
  );

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.cssText = "position:fixed;opacity:0";
    document.body.append(area);
    area.select();
    const done = document.execCommand("copy");
    area.remove();
    return done;
  }
}

export default function CLanguage() {
  const [shift, setShift] = useState(BALANCED_SHIFT);
  const [copied, setCopied] = useState(false);
  const [printing, setPrinting] = useState(false);
  const outputRef = useRef<HTMLDivElement>(null);

  const rows = useMemo(() => runProgram(shift), [shift]);
  const lines = useMemo(() => programSource(shift).trimEnd().split("\n"), [shift]);

  useEffect(() => {
    const output = outputRef.current;
    if (!output) return;
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setPrinting(true);
      watch.disconnect();
    });
    watch.observe(output);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <section
      id="c-language"
      aria-labelledby="c-title"
      className="bg-phase-y text-ink lg:grid lg:grid-cols-2"
    >
      <div className="flex flex-col px-gutter pt-16 pb-10 lg:pt-[clamp(3rem,5vw,5.5rem)] lg:pb-14">
        <h2 id="c-title" className="headline lg:text-[clamp(3.25rem,8vw,9rem)]">
          C language
        </h2>
        <p className="lead mt-4 max-w-[46ch] font-medium md:mt-5">
          A short program that prints one cycle of{" "}
          <span className="whitespace-nowrap">three-phase</span> supply. The last column adds the
          phases together: 120 degrees apart, they always cancel to zero.
        </p>

        <pre
          aria-label="Source code of the program"
          className="mt-8 overflow-x-auto py-1 font-mono text-[min(0.9375rem,calc((100vw-2*var(--spacing-gutter))/29.6))] leading-[1.58] lg:order-last lg:mt-9 lg:text-[clamp(0.75rem,0.96vw,1.0625rem)]"
        >
          <code>
            {lines.map((line, i) => (
              <span key={i} className="block">
                {line ? highlight(line) : " "}
              </span>
            ))}
          </code>
        </pre>

        <div className="mt-9 grid max-w-xl gap-x-10 gap-y-5 sm:grid-cols-[1fr_auto] sm:items-start lg:mt-8">
          <Slider
            label="Degrees between phases"
            readout={shift}
            spoken={`${shift} degrees`}
            value={shift}
            min={0}
            max={180}
            step={5}
            field="var(--color-phase-y)"
            marks={[
              { at: 0, label: "0" },
              { at: BALANCED_SHIFT, label: "120" },
              { at: 180, label: "180" },
            ]}
            onChange={setShift}
          />
          <button
            type="button"
            onClick={async () => setCopied(await copyText(programSource(shift)))}
            className="h-11 min-w-32 justify-self-start rounded-full bg-ink px-6 font-semibold text-phase-y transition-colors duration-200 hover:bg-[#2b3335] sm:mt-5"
          >
            <span aria-live="polite">{copied ? "Copied" : "Copy code"}</span>
          </button>
        </div>
      </div>

      <div className="@container flex flex-col justify-center bg-ink px-gutter py-10 text-panel lg:py-14">
        <div className="font-mono text-[min(calc(100cqi/24.2),1.75rem)] leading-[1.27] lg:mx-auto lg:text-[min(calc(100cqi/27),1.75rem)]">
          <p className="mb-[1.1em] text-[0.72em] text-[#93a09f]">$ gcc wave.c -lm &amp;&amp; ./a.out</p>
          <div
            ref={outputRef}
            role="img"
            aria-label={`Program output: the letters R, Y and B trace three sine waves ${shift} degrees apart.`}
            className={printing ? "printing" : undefined}
          >
            {rows.map((row, i) => (
              <div
                key={row.deg}
                className="font-bold whitespace-pre"
                style={{ "--row": i } as CSSProperties}
              >
                <span className="font-normal text-[#93a09f]">{row.deg} </span>
                {paint(row.cells)}
                <span
                  className={row.sum === "0.00" ? "font-normal text-[#93a09f]" : "text-white"}
                >
                  {" "}
                  {row.sum}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
