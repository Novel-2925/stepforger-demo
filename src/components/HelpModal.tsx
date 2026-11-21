import { CoinsIcon, FootprintsIcon, HeartIcon, ShoppingBagIcon, ZapIcon } from 'lucide-react';
import { useGame } from '../contexts/GameContext';
import type { TranslationKey } from '../data/translations';
import { Modal } from './Modal';
import { useState } from 'react';
import { ForgeGuide } from './ForgeGuide';
import { BlockButton } from './BlockButton';

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

const TOPICS: {icon: typeof HeartIcon;color: string;title: TranslationKey;body: TranslationKey;}[] = [
{ icon: FootprintsIcon, color: '#335fff', title: 'helpStepsTitle', body: 'helpStepsBody' },
{ icon: HeartIcon, color: '#e5373a', title: 'helpHeartsTitle', body: 'helpHeartsBody' },
{ icon: ZapIcon, color: '#ffb800', title: 'helpEnergyTitle', body: 'helpEnergyBody' },
{ icon: CoinsIcon, color: '#02a35f', title: 'helpCoinsTitle', body: 'helpCoinsBody' },
{ icon: ShoppingBagIcon, color: '#8b5cf6', title: 'helpShopTitle', body: 'helpShopBody' }];


export function HelpModal({ open, onClose }: HelpModalProps) {
  const { t, settings, completeGuide } = useGame();
  const [guide, setGuide] = useState(false);

  return (
    <Modal open={open} onClose={onClose} title={t('howToPlay')} maxWidth="max-w-xl" headerColor="#02a35f">
      {guide ? <ForgeGuide help onComplete={() => { completeGuide(); setGuide(false); }} onExit={() => setGuide(false)} /> : <><BlockButton className="mb-4" onClick={() => setGuide(true)}>{settings.language === 'fil' ? 'Magsanay kasama si Forge' : 'Practice with Forge'}</BlockButton><ul className="grid gap-4 sm:grid-cols-2">
        {TOPICS.map(({ icon: Icon, color, title, body }) =>
        <li key={title} className="flex gap-3">
            <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-[3px] border-ink text-white"
            style={{ background: color }}>
            
              <Icon className="h-5 w-5" strokeWidth={2.5} />
            </span>
            <div>
              <h3 className="font-display text-base font-semibold">{t(title)}</h3>
              <p className="text-sm leading-snug text-muted">{t(body)}</p>
            </div>
          </li>
        )}
      </ul>
      </>}
    </Modal>);

}
