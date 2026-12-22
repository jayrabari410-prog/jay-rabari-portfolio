import { useEffect, useState } from "react";
import { profile, skills } from "../content";

const links = [
  { id: "education", name: "Education", mark: "bg-ink" },
  ...skills.map((skill) => ({
    id: skill.id,
    name: skill.name,
    mark: { r: "bg-phase-r", y: "bg-phase-y", b: "bg-phase-b" }[skill.phase],
  })),
];

export default function Header() {
  const [active, setActive] = useState<string | null>(null);
  const [pastHero, setPastHero] = useState(false);

  useEffect(() => {
    // The section crossing the middle of the screen is the current one.
    const middle = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-45% 0px -54% 0px" },
    );
    document.querySelectorAll("main > section[id], footer[id]").forEach((el) => middle.observe(el));

    const top = document.getElementById("top");
    const hero = new IntersectionObserver(([entry]) => setPastHero(!entry.isIntersecting), {
      rootMargin: "-120px 0px 0px 0px",
    });
    if (top) hero.observe(top);

    return () => {
      middle.disconnect();
      hero.disconnect();
    };
  }, []);

  return (
    <header className="sticky top-0 z-50 flex h-header items-center bg-panel px-gutter print:hidden">
      {/* The name docks here once the large one has scrolled away. */}
      <a
        href="#top"
        tabIndex={pastHero ? 0 : -1}
        aria-hidden={!pastHero}
        className={`hidden overflow-hidden text-[1.1875rem] font-extrabold tracking-[-0.02em] whitespace-nowrap transition-[max-width,opacity,margin] duration-500 ease-out md:block ${
          pastHero ? "mr-10 max-w-40 opacity-100" : "mr-0 max-w-0 opacity-0"
        }`}
      >
        {profile.name}
      </a>

      <nav aria-label="Sections" className="-mx-2 overflow-x-auto [scrollbar-width:none] sm:-mx-3">
        <ul className="flex">
          {links.map((link) => {
            const current = active === link.id;
            return (
              <li key={link.id}>
                <a
                  href={`#${link.id}`}
                  aria-current={current ? "true" : undefined}
                  className="group relative flex h-header items-center px-2 text-[0.9375rem] font-medium whitespace-nowrap [font-stretch:88%] sm:px-3 sm:text-base sm:[font-stretch:100%]"
                >
                  {link.name}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-2 bottom-3 h-1 origin-left rounded-full transition-transform duration-300 ease-out sm:inset-x-3 ${link.mark} ${
                      current ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                    }`}
                  />
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <button
        type="button"
        onClick={() => window.print()}
        className="ml-auto hidden h-10 items-center rounded-full bg-ink px-5 text-base font-semibold text-panel transition-colors duration-200 hover:bg-phase-b md:flex"
      >
        Save resume as PDF
      </button>
    </header>
  );
}
