import { useId, type CSSProperties, type ReactNode } from "react";

interface SliderProps {
  label: string;
  /** What is shown beside the label. */
  readout: ReactNode;
  /** What a screen reader announces for the current value. */
  spoken?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  /** Colour of the surface behind the slider, used in the centre of the knob. */
  field: string;
  /** Labels under the track, each at a position along the range. */
  marks?: { at: number; label: string }[];
}

export default function Slider({
  label,
  readout,
  spoken,
  value,
  min,
  max,
  step = 1,
  onChange,
  field,
  marks,
}: SliderProps) {
  const id = useId();
  const part = (v: number) => (v - min) / (max - min);
  // The knob is 1.75rem wide and stays inside the track at both ends.
  const along = (v: number) => `calc(0.875rem + (100% - 1.75rem) * ${part(v)})`;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        <span className="font-semibold tabular-nums">{readout}</span>
      </div>
      <input
        id={id}
        type="range"
        className="slider"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={spoken}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ "--fill": along(value), "--field": field } as CSSProperties}
      />
      {marks && (
        <div className="relative h-6 text-base" aria-hidden="true">
          {marks.map((mark) => (
            <span
              key={mark.at}
              onClick={() => onChange(mark.at)}
              className="absolute top-0 -translate-x-1/2 cursor-pointer px-1.5 tabular-nums"
              style={{ left: along(mark.at), fontWeight: mark.at === value ? 700 : 450 }}
            >
              {mark.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
