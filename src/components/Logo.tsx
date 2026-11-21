
const LETTERS = 'STEPFORGER'.split('');
const COLORS = ['#ffb800', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#02a35f', '#ffffff', '#ffffff', '#ffffff', '#ffffff'];
const TILTS = [-6, 3, -2, 4, -3, 5, -4, 2, -5, 4];

export function Logo({ size = 'lg' }: {size?: 'sm' | 'lg';}) {
  const text = size === 'lg' ? 'text-5xl sm:text-7xl lg:text-[5.25rem]' : 'text-2xl';
  return (
    <span className={`inline-flex font-display font-bold tracking-tight ${text}`} aria-label="Stepforger">
      {LETTERS.map((l, i) =>
      <span
        key={i}
        aria-hidden
        className={size === 'lg' ? 'logo-text inline-block' : 'inline-block'}
        style={{
          color: size === 'lg' ? COLORS[i] : '#1b1d1f',
          transform: size === 'lg' ? `rotate(${TILTS[i]}deg)` : undefined
        }}>
        
          {l}
        </span>
      )}
    </span>);

}