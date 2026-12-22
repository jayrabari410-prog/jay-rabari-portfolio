import { contact, profile } from "../content";
import Strands, { Baseline, type StrandPalette } from "./Strands";

const palette: StrandPalette = {
  ground: "#101617",
  phases: ["#ff5b45", "#f7bd2b", "#5f86ff"],
};

/** The name again, in Gujarati, with the same three conductors around it. */
export default function Closing() {
  return (
    <footer id="contact" className="bg-ink text-panel">
      <Strands
        palette={palette}
        rise={0.94}
        drop={0.02}
        className="pt-[clamp(6rem,12vw,13rem)] pb-[clamp(4.5rem,8vw,9rem)]"
      >
        <p lang="gu" className="closing-name text-center">
          {profile.nameGujarati}
          <Baseline />
        </p>
      </Strands>

      <div className="grid gap-10 px-gutter pb-12 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <p className="max-w-[23ch] text-[clamp(1.625rem,2.7vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.015em]">
            {profile.name}, {profile.city}
          </p>
          {contact.length > 0 && (
            <ul className="mt-6 grid gap-1">
              {contact.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    className="inline-flex min-h-11 items-center gap-4 text-xl underline decoration-panel/40 underline-offset-4 transition-colors hover:decoration-panel"
                  >
                    <span className="sr-only">{item.label}: </span>
                    {item.value}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="h-13 rounded-full bg-panel px-7 text-[1.1875rem] font-semibold text-ink transition-colors duration-200 hover:bg-[#f7bd2b]"
          >
            Save resume as PDF
          </button>
          <a
            href="#top"
            className="inline-flex h-13 items-center text-[1.1875rem] font-semibold underline decoration-panel/40 underline-offset-4 transition-colors hover:decoration-panel"
          >
            Back to top
          </a>
        </div>
      </div>
    </footer>
  );
}
