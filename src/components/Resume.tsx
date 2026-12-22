import { contact, education, profile, skills } from "../content";

const swatch = { r: "#c8291b", y: "#f2b51d", b: "#1a3fae" } as const;

/** One A4 page, shown only when the visitor prints or saves as PDF. */
export default function Resume() {
  return (
    <article
      className="hidden text-[12pt] leading-[1.4] text-ink [print-color-adjust:exact] [-webkit-print-color-adjust:exact] print:block"
    >
      <div className="flex gap-[2mm]">
        {skills.map((skill) => (
          <span
            key={skill.id}
            className="h-[3mm] flex-1 rounded-full"
            style={{ backgroundColor: swatch[skill.phase] }}
          />
        ))}
      </div>

      <h1 className="mt-[9mm] text-[46pt] leading-none font-extrabold tracking-[-0.03em]">
        {profile.name}
      </h1>
      <p className="mt-[3mm] text-[15pt] leading-snug font-medium">
        {profile.role}, {profile.city}
      </p>
      {contact.length > 0 && (
        <ul className="mt-[3mm] flex flex-wrap gap-x-[8mm]">
          {contact.map((item) => (
            <li key={item.label}>
              {item.label}: {item.value}
            </li>
          ))}
        </ul>
      )}

      <section className="mt-[13mm]">
        <h2 className="text-[18pt] leading-none font-bold tracking-[-0.01em]">Education</h2>
        {[education.college, education.school].map((entry) => (
          <div key={entry.name} className="mt-[5mm]">
            <h3 className="text-[14pt] leading-tight font-semibold">
              {entry.name}
              {"place" in entry ? `, ${entry.place}` : ""}
            </h3>
            <p className="text-soft">{entry.detail}</p>
          </div>
        ))}
      </section>

      <section className="mt-[13mm]">
        <h2 className="text-[18pt] leading-none font-bold tracking-[-0.01em]">Skills</h2>
        <ul className="mt-[4mm] grid gap-[2mm]">
          {skills.map((skill) => (
            <li key={skill.id} className="flex items-center gap-[4mm] text-[14pt] font-semibold">
              <span
                className="h-[2.4mm] w-[12mm] rounded-full"
                style={{ backgroundColor: swatch[skill.phase] }}
              />
              {skill.name}
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
