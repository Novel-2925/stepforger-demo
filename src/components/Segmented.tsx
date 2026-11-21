
interface SegmentedProps<T extends string | number> {
  label: string;
  value: T;
  options: {value: T;label: string;}[];
  onChange: (value: T) => void;
}

export function Segmented<T extends string | number>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-xl border-[3px] border-ink bg-panelAlt p-1">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={`flex-1 whitespace-nowrap rounded-lg px-3 py-1.5 font-display text-sm font-semibold transition-colors duration-150 ease-out ${
            active ? 'bg-rblue text-white' : 'text-muted hover:text-ink'}`
            }>
            
            {opt.label}
          </button>);

      })}
    </div>);

}