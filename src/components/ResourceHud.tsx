import React from 'react';
import { CoinsIcon, HeartIcon, LightbulbIcon, PlusIcon, ZapIcon } from 'lucide-react';
import { useGame } from '../contexts/GameContext';
import { formatCountdown, MAX_ENERGY, REGEN_AMOUNT } from '../utils/energy';

export function ResourceHud() {
  const { energy, coins, hints, heartBoosts, nextEnergyInMs, go, t } = useGame();

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <Chip label={t('energy')} onClick={() => go({ name: 'shop', tab: 'boosts' })}>
        <ZapIcon className="h-4 w-4 fill-ryellow text-ryellow" />
        <span className="flex flex-col leading-none">
          <span>
            {energy}
            <span className="text-white/60">/{MAX_ENERGY}</span>
          </span>
          {nextEnergyInMs !== null &&
          <span className="mt-0.5 text-[10px] font-bold text-ryellow">
              {t('refillIn', { n: REGEN_AMOUNT, time: formatCountdown(nextEnergyInMs) })}
            </span>
          }
        </span>
      </Chip>
      <Chip label={t('coins')} onClick={() => go({ name: 'shop', tab: 'costumes' })}>
        <CoinsIcon className="h-4 w-4 text-ryellow" />
        <span>{coins.toLocaleString()}</span>
        <PlusIcon className="hidden h-3.5 w-3.5 rounded bg-rgreen sm:block" strokeWidth={3} />
      </Chip>
      <Chip label={t('hints')} className="hidden md:flex" onClick={() => go({ name: 'shop', tab: 'boosts' })}>
        <LightbulbIcon className="h-4 w-4 text-ryellow" />
        <span>{hints}</span>
      </Chip>
      <Chip label={t('boosts')} className="hidden md:flex" onClick={() => go({ name: 'shop', tab: 'boosts' })}>
        <HeartIcon className="h-4 w-4 fill-rred text-rred" />
        <span>{heartBoosts}</span>
      </Chip>
    </div>);

}

interface ChipProps {
  label: string;
  children: React.ReactNode;
  onClick: () => void;
  className?: string;
}

function Chip({ label, children, onClick, className = '' }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`flex h-11 items-center gap-1.5 rounded-xl border-[3px] border-ink bg-ink/85 px-2.5 font-display text-sm font-semibold text-white transition-colors duration-150 ease-out hover:bg-ink ${className}`}>
      
      {children}
    </button>);

}