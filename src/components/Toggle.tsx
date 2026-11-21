
interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}

export function Toggle({ checked, onChange, label }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-8 w-14 shrink-0 rounded-lg border-[3px] border-ink transition-colors duration-150 ease-out ${
      checked ? 'bg-rgreen' : 'bg-panelAlt'}`
      }>
      
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-md border-[3px] border-ink bg-white transition-transform duration-150 ease-out ${
        checked ? 'translate-x-[26px]' : 'translate-x-0.5'}`
        } />
      
    </button>);

}