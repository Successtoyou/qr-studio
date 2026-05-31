"use client";

interface Props {
  label: string;
  value: string;
  onChange: (v: string) => void;
  presets?: string[];
}

export default function ColorField({ label, value, onChange, presets }: Props) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex items-center gap-2">
        <div className="relative h-10 w-12 shrink-0 overflow-hidden rounded-xl border border-white/15">
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="absolute -inset-2 h-[calc(100%+1rem)] w-[calc(100%+1rem)] cursor-pointer border-0 bg-transparent p-0"
            aria-label={label}
          />
        </div>
        <input
          type="text"
          value={value.toUpperCase()}
          onChange={(e) => onChange(e.target.value)}
          className="field font-mono text-sm uppercase"
          spellCheck={false}
        />
      </div>
      {presets && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {presets.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onChange(p)}
              title={p}
              className="h-6 w-6 rounded-md border border-white/20 transition hover:scale-110"
              style={{ backgroundColor: p }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
