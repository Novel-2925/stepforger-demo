import { CheckIcon, CoinsIcon } from 'lucide-react';
import { useGame } from '../contexts/GameContext';
import { getItem } from '../data/shop';
import type { CharacterSet, ShopItem } from '../types/game';
import { getSetCost, lookForSet } from '../utils/avatar';
import { BlockAvatar } from './BlockAvatar';
import { BlockButton } from './BlockButton';
import { SLOT_KEYS } from './CostumeCard';

export function CharacterSetCard({ set }: {set: CharacterSet;}) {
  const { owned, equipped, buySet, buyItem, equipSet, t, itemName, setText } = useGame();
  const text = setText(set);
  const parts = set.partIds.map(getItem).filter((p): p is ShopItem => Boolean(p));
  const allOwned = parts.every((p) => owned.includes(p.id));
  const partsTotal = parts.reduce((sum, p) => sum + p.price, 0);
  const cost = getSetCost(set, owned);
  const wearing = parts.every((p) => equipped[p.slot] === p.id);

  return (
    <article className="flex flex-col overflow-hidden rounded-3xl border-[3px] border-ink bg-white shadow-block sm:flex-row">
      <div className="flex items-end justify-center border-b-[3px] border-ink pt-6 sm:w-48 sm:border-b-0 sm:border-r-[3px]" style={{ background: set.stage }}>
        <BlockAvatar look={lookForSet(set)} size={11} label={t('preview', { name: text.name })} />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-xl font-bold">{text.name}</h3>
        <p className="text-sm font-bold text-muted">{text.tagline}</p>

        <ul className="mt-4 divide-y-2 divide-panelAlt">
          {parts.map((p) => {
            const has = owned.includes(p.id);
            const name = itemName(p);
            return (
              <li key={p.id} className="flex items-center gap-3 py-2">
                <span className="h-5 w-5 shrink-0 rounded border-2 border-ink" style={{ background: p.color }} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-sm font-semibold">{name}</span>
                  <span className="block text-xs font-bold text-muted">{t(SLOT_KEYS[p.slot])}</span>
                </span>
                {has ?
                <span className="inline-flex items-center gap-1 text-xs font-bold text-rgreen">
                    <CheckIcon className="h-4 w-4" strokeWidth={3} /> {t('owned')}
                  </span> :

                <BlockButton size="sm" onClick={() => buyItem(p.id)} aria-label={t('buyFor', { name, n: p.price })}>
                    <CoinsIcon className="h-4 w-4 text-ryellow" /> {p.price.toLocaleString()}
                  </BlockButton>
                }
              </li>);

          })}
        </ul>

        <div className="mt-auto pt-4">
          {allOwned ?
          <BlockButton variant={wearing ? 'white' : 'blue'} className="w-full" disabled={wearing} onClick={() => equipSet(set.id)}>
              {wearing ? t('wearing') : t('equipSet')}
            </BlockButton> :

          <BlockButton variant="green" className="w-full" onClick={() => buySet(set.id)}>
              {t('wholeSet')} · <CoinsIcon className="h-5 w-5" /> {cost.toLocaleString()}
              {cost < partsTotal && parts.every((p) => !owned.includes(p.id)) &&
            <span className="ml-1 text-sm line-through opacity-80">{partsTotal.toLocaleString()}</span>
            }
            </BlockButton>
          }
        </div>
      </div>
    </article>);

}