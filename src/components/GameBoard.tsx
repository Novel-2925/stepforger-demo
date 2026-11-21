import { useGame } from '../contexts/GameContext';

interface GameBoardProps {
  gridSize: number;
  color: string;
  lit: number | null;
  wrongTile: number | null;
  hintTile: number | null;
  interactive: boolean;
  onTap: (tile: number) => void;
}

export function GameBoard({ gridSize, color, lit, wrongTile, hintTile, interactive, onTap }: GameBoardProps) {
  const { settings } = useGame();
  const fil = settings.language === 'fil';
  const tiles = gridSize * gridSize;
  const gap = gridSize >= 5 ? 'gap-2 sm:gap-2.5' : 'gap-2.5 sm:gap-3';

  return (
    <div
      className={`grid w-full rounded-3xl border-[3px] border-ink bg-[#c9d1d8] p-3 shadow-block-lg sm:p-4 ${gap}`}
      style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
      role="grid"
      aria-label={fil ? 'Board ng mga hakbang' : 'Step board'}>
      
      {Array.from({ length: tiles }, (_, i) => {
        const isLit = lit === i;
        const isWrong = wrongTile === i;
        const isHint = hintTile === i;
        const bg = isWrong ? '#e5373a' : isLit ? color : '#f3f5f7';
        return (
          <button
            key={i}
            type="button"
            onClick={() => onTap(i)}
            disabled={!interactive}
            aria-label={`Tile ${i + 1}`}
            lang={fil ? 'fil' : 'en'}
            className={`relative aspect-square rounded-xl border-[3px] border-ink transition-[transform,box-shadow,background-color] duration-100 ease-out disabled:cursor-default ${
            isLit || isWrong ? 'translate-y-[3px] shadow-block-sm' : 'shadow-block'} ${
            interactive ? 'hover:bg-white active:translate-y-[3px] active:shadow-block-sm' : ''}`}
            style={{ background: bg }}>
            
            <span className="absolute left-1.5 top-1.5 h-2 w-2 rounded-sm bg-ink/10" aria-hidden />
            {isHint && <span className="absolute inset-1 animate-pulse rounded-lg border-4 border-dashed border-ryellow" aria-hidden />}
          </button>);

      })}
    </div>);

}