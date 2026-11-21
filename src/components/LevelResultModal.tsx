import { CoinsIcon, MapIcon, RotateCcwIcon, ArrowRightIcon } from 'lucide-react';
import { useGame } from '../contexts/GameContext';
import { BlockButton } from './BlockButton';
import { Modal } from './Modal';
import { StarRow } from './StarRow';

interface LevelResultModalProps {
  open: boolean;
  won: boolean;
  stars: number;
  coins: number;
  hasNext: boolean;
  onNext: () => void;
  onRetry: () => void;
  onExit: () => void;
}

export function LevelResultModal({ open, won, stars, coins, hasNext, onNext, onRetry, onExit }: LevelResultModalProps) {
  const { t } = useGame();

  return (
    <Modal open={open} onClose={onExit} title={won ? t('levelClear') : t('outOfHearts')} headerColor={won ? '#02a35f' : '#e5373a'}>
      {won ?
      <div className="flex flex-col items-center text-center">
          <StarRow stars={stars} size="h-12 w-12" />
          <p className="mt-3 flex items-center gap-2 font-display text-2xl font-bold">
            <CoinsIcon className="h-6 w-6 text-ryellow" />
            {t('coinsEarned', { n: coins })}
          </p>
        </div> :

      <p className="text-center font-bold text-muted">{t('lostBody')}</p>
      }

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {won && hasNext ?
        <BlockButton variant="green" className="sm:col-span-2" onClick={onNext}>
            {t('next')} <ArrowRightIcon className="h-5 w-5" strokeWidth={3} />
          </BlockButton> :
        null}
        <BlockButton variant={won ? 'white' : 'green'} onClick={onRetry}>
          <RotateCcwIcon className="h-5 w-5" /> {t('retry')}
        </BlockButton>
        <BlockButton variant="white" onClick={onExit}>
          <MapIcon className="h-5 w-5" /> {t('levels')}
        </BlockButton>
      </div>
    </Modal>);

}