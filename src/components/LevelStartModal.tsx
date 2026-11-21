import React, { useEffect, useState } from 'react';
import { CoinsIcon, Grid3x3Icon, HeartIcon, ZapIcon } from 'lucide-react';
import { useGame } from '../contexts/GameContext';
import type { Mode, StationId } from '../types/game';
import { formatCountdown } from '../utils/energy';
import { BOOST_HEARTS, BASE_HEARTS, ENERGY_COST, getLevelConfig, MODE_COLORS, MODE_POINTS } from '../utils/levels';
import { BlockButton } from './BlockButton';
import { Modal } from './Modal';
import { Toggle } from './Toggle';

interface LevelStartModalProps {
  stationId: StationId;
  stationName: string;
  selection: {mode: Mode;index: number;} | null;
  onClose: () => void;
}

export function LevelStartModal({ stationId, stationName, selection, onClose }: LevelStartModalProps) {
  const { energy, heartBoosts, nextEnergyInMs, startLevel, go, t } = useGame();
  const [useBoost, setUseBoost] = useState(false);

  useEffect(() => {
    if (selection) setUseBoost(false);
  }, [selection]);

  const mode = selection?.mode ?? 'easy';
  const index = selection?.index ?? 0;
  const config = getLevelConfig(mode, index);
  const enough = energy >= ENERGY_COST;

  return (
    <Modal
      open={selection !== null}
      onClose={onClose}
      title={`${stationName} · ${t(mode)} ${index + 1}`}
      headerColor={MODE_COLORS[mode]}>
      
      <dl className="grid grid-cols-3 gap-3 text-center">
        <Stat icon={<CoinsIcon className="h-5 w-5 text-ryellow" />} label={t('reward')} value={`${MODE_POINTS[mode]}`} />
        <Stat icon={<Grid3x3Icon className="h-5 w-5 text-rblue" />} label={t('board')} value={`${config.grid}×${config.grid}`} />
        <Stat icon={<ZapIcon className="h-5 w-5 fill-ryellow text-ryellow" />} label={t('cost')} value={`${ENERGY_COST}`} />
      </dl>

      <p className="mt-4 text-sm font-semibold text-muted">
        {t('repeatSteps', { a: config.length, b: config.length + 2, h: BASE_HEARTS })}
      </p>

      <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-panelAlt p-3">
        <div className="flex items-center gap-2">
          <HeartIcon className="h-5 w-5 shrink-0 fill-rred text-rred" />
          <div>
            <div className="font-display font-semibold">{t('useBoost')}</div>
            <div className="text-xs font-bold text-muted">
              {heartBoosts > 0 ? t('boostAvailable', { h: BOOST_HEARTS, n: heartBoosts }) : t('boostNone')}
            </div>
          </div>
        </div>
        <Toggle checked={useBoost} onChange={setUseBoost} label={t('useBoost')} />
      </div>
      {useBoost && heartBoosts === 0 && <p className="mt-2 text-xs font-bold text-rred">{t('boostMissing')}</p>}

      {!enough &&
      <div className="mt-4 rounded-xl border-[3px] border-ink bg-ryellow/30 p-3 text-sm font-bold">
          {t('outOfEnergy', { time: formatCountdown(nextEnergyInMs ?? 0) })}
        </div>
      }

      <div className="mt-5 flex gap-3">
        {enough ?
        <BlockButton
          variant="green"
          className="flex-1"
          onClick={() => {
            if (startLevel(stationId, mode, index, useBoost && heartBoosts > 0)) onClose();
          }}>
          
            {t('start')} · <ZapIcon className="h-4 w-4 fill-white" /> {ENERGY_COST}
          </BlockButton> :

        <BlockButton variant="yellow" className="flex-1" onClick={() => go({ name: 'shop', tab: 'boosts' })}>
            {t('getEnergy')}
          </BlockButton>
        }
      </div>
    </Modal>);

}

function Stat({ icon, label, value }: {icon: React.ReactNode;label: string;value: string;}) {
  return (
    <div className="rounded-xl border-[3px] border-ink bg-white p-2">
      <dt className="flex items-center justify-center gap-1 text-xs font-bold text-muted">
        {icon}
        {label}
      </dt>
      <dd className="font-display text-xl font-bold">{value}</dd>
    </div>);

}