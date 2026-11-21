import { CoinsIcon, HeartIcon, LightbulbIcon, ZapIcon } from 'lucide-react';
import { useGame } from '../contexts/GameContext';
import type { Consumable } from '../types/game';
import { BlockButton } from './BlockButton';

const VISUALS = {
  hint: { icon: LightbulbIcon, bg: '#ffb800', iconClass: 'text-ink' },
  energy: { icon: ZapIcon, bg: '#335fff', iconClass: 'fill-ryellow text-ink' },
  boost: { icon: HeartIcon, bg: '#e5373a', iconClass: 'fill-white text-ink' }
} as const;

export function BoostCard({ product }: {product: Consumable;}) {
  const { buyConsumable, hints, energy, heartBoosts, t, productText } = useGame();
  const { icon: Icon, bg, iconClass } = VISUALS[product.kind];
  const text = productText(product);
  const ownedLabel =
  product.kind === 'hint' ?
  t('youHave', { n: hints }) :
  product.kind === 'energy' ?
  t('energyNow', { n: energy }) :
  t('youHave', { n: heartBoosts });
  const amountLabel = product.kind === 'energy' ? `+${product.amount}` : `×${product.amount}`;

  return (
    <article className="flex flex-col overflow-hidden rounded-3xl border-[3px] border-ink bg-white shadow-block">
      <div className="relative flex h-36 items-center justify-center border-b-[3px] border-ink" style={{ background: bg }}>
        <span className="flex h-20 w-20 items-center justify-center rounded-2xl border-[3px] border-ink bg-white shadow-block">
          <Icon className={`h-10 w-10 ${iconClass}`} strokeWidth={2.5} />
        </span>
        <span className="absolute right-3 top-3 rounded-lg border-[3px] border-ink bg-white px-2 font-display text-lg font-bold">{amountLabel}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-xl font-bold">{text.name}</h3>
        <p className="mt-1 text-sm font-bold text-muted">{text.description}</p>
        <p className="mt-3 text-xs font-bold text-ink/70">{ownedLabel}</p>
        <div className="mt-auto pt-4">
          <BlockButton
            variant="green"
            className="w-full"
            onClick={() => buyConsumable(product.kind)}
            aria-label={t('buyFor', { name: text.name, n: product.price })}>
            
            <CoinsIcon className="h-5 w-5" /> {product.price}
          </BlockButton>
        </div>
      </div>
    </article>);

}