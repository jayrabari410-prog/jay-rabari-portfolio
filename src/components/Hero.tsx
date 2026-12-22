import { useState } from "react";
import { profile, skills } from "../content";
import Strands, { Baseline, type StrandPalette } from "./Strands";

const palette: StrandPalette = {
  ground: "#d5dad6",
  phases: ["#c8291b", "#f2b51d", "#1a3fae"],
};

const bar = {
  r: "bg-phase-r",
  y: "bg-phase-y",
  b: "bg-phase-b",
} as const;

export default function Hero() {
  const [focus, setFocus] = useState<number | null>(null);

  return (
    <section
      id="top"
      className="flex min-h-[calc(100svh-var(--spacing-header))] flex-col justify-between gap-10 pb-10 md:pb-12"
    >
      <Strands
        palette={palette}
        focus={focus}
        className="flex flex-1 items-center py-[11vw] md:py-[5vw]"
      >
        <h1 className="hero-name px-gutter">
          <span>
            {profile.firstName}
            <Baseline />
          </span>{" "}
          <span>
            {profile.lastName}
            <Baseline />
          </span>
        </h1>
      </Strands>

      <div className="grid gap-9 px-gutter md:grid-cols-[1fr_auto] md:items-end md:gap-16">
        <p className="max-w-[23ch] text-[clamp(1.625rem,2.7vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.015em]">
          {profile.role} at{" "}
          {profile.college.replace("L.D. ", "L.D.\u00a0").replace("of ", "of\u00a0")},{" "}
          {profile.city}
        </p>

        <ul className="-my-1.5" onMouseLeave={() => setFocus(null)}>
          {skills.map((skill, i) => (
            <li key={skill.id}>
              <a
                href={`#${skill.id}`}
                onMouseEnter={() => setFocus(i)}
                onFocus={() => setFocus(i)}
                onBlur={() => setFocus(null)}
                className="group flex items-center gap-5 py-1.5 text-[clamp(1.375rem,1.9vw,1.875rem)] leading-[1.25] font-semibold tracking-[-0.01em] md:gap-6"
              >
                <span
                  aria-hidden="true"
                  className={`h-2.5 w-14 origin-left rounded-full transition-transform duration-300 ease-out group-hover:scale-x-[1.1] group-focus-visible:scale-x-[1.1] md:w-20 ${bar[skill.phase]}`}
                />
                {skill.name}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
