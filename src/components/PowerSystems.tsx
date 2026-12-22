import { useState } from "react";
import { OHM_PER_KM, POWER_FACTOR, POWER_MW, solveLine, VOLTAGES_KV } from "../lib/lineLoss";
import PowerFlow from "./PowerFlow";
import Slider from "./Slider";

const amps = (v: number) => Math.round(v).toLocaleString("en-IN");

/** Loss and arrival are rounded together so the two always add up to what was sent. */
function split(lossMw: number) {
  const places = lossMw > 0 && lossMw < 1 ? 2 : 1;
  const trim = (v: number) => v.toFixed(places).replace(/\.0+$/, "");
  const lost = Number(lossMw.toFixed(places));
  return { lost: trim(lost), arrives: trim(POWER_MW - lost) };
}

interface FigureProps {
  value: string;
  unit: string;
  label: string;
  className?: string;
}

function Figure({ value, unit, label, className }: FigureProps) {
  return (
    <p className={className}>
      <span className="block text-[clamp(1.875rem,4.6vw,4.75rem)] leading-none font-extrabold tracking-[-0.03em] whitespace-nowrap tabular-nums">
        {value} {unit}
      </span>
      <span className="mt-1 block text-[clamp(1.0625rem,1.5vw,1.375rem)] leading-tight font-medium">
        {label}
      </span>
    </p>
  );
}

export default function PowerSystems() {
  const [step, setStep] = useState(1);
  const [km, setKm] = useState(100);
  const kv = VOLTAGES_KV[step];
  const line = solveLine(kv, km);
  const { lost, arrives } = split(line.lossMw);

  return (
    <section
      id="power-systems"
      aria-labelledby="power-title"
      className="bg-phase-b pt-16 pb-14 text-white md:pt-[clamp(3rem,5vw,5.5rem)] md:pb-20"
    >
      <div className="px-gutter">
        <h2 id="power-title" className="headline">
          Power systems
        </h2>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-x-12 gap-y-9 md:mt-6">
          <p className="lead max-w-[40ch] font-medium">
            Why long lines run at high voltage: double the voltage and the current halves, so the
            heat lost in the wire falls to a quarter.
          </p>
          <Figure value={lost} unit="MW" label="lost as heat" className="ml-auto text-right" />
        </div>
      </div>

      <PowerFlow share={line.share} />

      <div className="grid grid-cols-2 gap-x-6 gap-y-8 px-gutter pt-6 md:grid-cols-3">
        <Figure value={String(POWER_MW)} unit="MW" label="sent, one line per megawatt" />
        <Figure
          value={amps(line.amps)}
          unit="A"
          label="in each wire"
          className="order-last col-span-2 md:order-none md:col-span-1 md:justify-self-center"
        />
        <Figure value={arrives} unit="MW" label="arrives" className="text-right" />
      </div>

      <div className="mt-10 grid gap-x-16 gap-y-7 px-gutter md:mt-12 md:grid-cols-2">
        <Slider
          label="Line voltage"
          readout={`${kv} kV`}
          spoken={`${kv} kilovolts`}
          value={step}
          min={0}
          max={VOLTAGES_KV.length - 1}
          field="var(--color-phase-b)"
          marks={VOLTAGES_KV.map((v, at) => ({ at, label: String(v) }))}
          onChange={setStep}
        />
        <Slider
          label="Distance"
          readout={`${km} km`}
          spoken={`${km} kilometres`}
          value={km}
          min={50}
          max={400}
          step={10}
          field="var(--color-phase-b)"
          marks={[
            { at: 50, label: "50" },
            { at: 200, label: "200" },
            { at: 400, label: "400" },
          ]}
          onChange={setKm}
        />
      </div>

      <output className="sr-only">
        {`At ${kv} kilovolts over ${km} kilometres each wire carries ${amps(line.amps)} amps. ${lost} megawatts is lost as heat and ${arrives} megawatts arrives.`}
      </output>

      <p className="mt-10 max-w-[68ch] px-gutter text-base text-[#d3dcf6]">
        Worked for {POWER_MW} MW sent at {POWER_FACTOR} power factor through ACSR Zebra conductor,{" "}
        {OHM_PER_KM} ohm per km. Resistance only; reactance and corona are left out.
      </p>
    </section>
  );
}
