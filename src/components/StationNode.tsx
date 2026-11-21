import { LockIcon } from 'lucide-react';
import { useGame } from '../contexts/GameContext';
import type { Station } from '../types/game';
import { NpcCharacter } from './NpcCharacter';
import { StationScene } from './StationScene';

interface StationNodeProps {
  station: Station;
  name: string;
  unlocked: boolean;
  cleared: number;
  total: number;
  lockedHint: string;
  onOpen: () => void;
}

export function StationNode({ station, name, unlocked, cleared, total, lockedHint, onOpen }: StationNodeProps) {
  const { t } = useGame();
  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={!unlocked}
      aria-label={
      unlocked ?
      t('stationAria', { name, n: cleared, total }) :
      t('stationLockedAria', { name, hint: lockedHint })
      }
      className="group flex w-44 flex-col items-center disabled:cursor-not-allowed">
      
      <div className="relative">
        <div
          className="flex h-24 w-36 items-center justify-center overflow-hidden rounded-2xl border-[3px] border-ink text-white shadow-block transition-transform duration-150 ease-out group-hover:-translate-y-1 group-active:translate-y-[2px] group-disabled:translate-y-0"
          style={{ background: unlocked ? station.color : '#9aa3ab' }}>
          
          {unlocked ? <StationScene stationId={station.id} showHost={false} /> : <LockIcon className="h-10 w-10" strokeWidth={2.5} />}
        </div>
        {unlocked &&
        <div className="absolute -right-10 bottom-0">
            <NpcCharacter station={station} size={4.5} />
          </div>
        }
      </div>
      <div className="mt-3 w-full rounded-xl border-[3px] border-ink bg-white px-3 py-2 text-left shadow-block-sm">
        <div className="truncate font-display text-base font-semibold leading-tight">{name}</div>
        {unlocked ?
        <>
            <div className="text-xs font-bold text-muted">{station.host}</div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-panelAlt">
              <div className="h-full rounded-full bg-rgreen" style={{ width: `${cleared / total * 100}%` }} />
            </div>
            <div className="mt-1 text-[11px] font-bold text-muted">
              {t('clearedOf', { n: cleared, total })}
            </div>
          </> :

        <div className="text-xs font-bold leading-snug text-muted">{lockedHint}</div>
        }
      </div>
    </button>);

}
