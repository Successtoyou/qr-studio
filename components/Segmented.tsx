"use client";

interface Option<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

interface Props<T extends string> {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
  size?: "sm" | "md";
}

export default function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = "md",
}: Props<T>) {
  return (
    <div className="flex flex-wrap gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg font-medium transition ${
              size === "sm" ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-sm"
            } ${
              active
                ? "bg-brand text-white shadow-glow"
                : "text-muted hover:bg-white/5"
            }`}
          >
            {o.icon}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
