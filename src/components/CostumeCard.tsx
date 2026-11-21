import { CoinsIcon } from 'lucide-react';
import { useGame } from '../contexts/GameContext';
import type { TranslationKey } from '../data/translations';
import type { ShopItem } from '../types/game';
import { lookWithItem } from '../utils/avatar';
import { BlockAvatar } from './BlockAvatar';
import { BlockButton } from './BlockButton';

export const SLOT_KEYS: Record<ShopItem['slot'], TranslationKey> = {
  hat: 'slotHat',
  face: 'slotFace',
  shirt: 'slotShirt',
  pants: 'slotPants', hair: 'slotHair', shoes: 'slotShoes'
};

interface CostumeCardProps {
  item: ShopItem;
  mode: 'shop' | 'locker';
}

export function CostumeCard({ item, mode }: CostumeCardProps) {
  const { owned, equipped, buyItem, equip, go, t, gender, itemName } = useGame();
  const has = owned.includes(item.id);
  const wearing = equipped[item.slot] === item.id;
  const name = itemName(item);

  return (
    <article className={`flex flex-col overflow-hidden rounded-2xl border-[3px] border-ink bg-white shadow-block ${wearing ? 'ring-4 ring-rgreen' : ''}`}>
      <div className="flex h-36 items-end justify-center border-b-[3px] border-ink bg-panelAlt pt-2">
        <BlockAvatar look={lookWithItem(equipped, item, gender)} size={7.5} label={t('preview', { name })} />
      </div>
      <div className="flex flex-1 flex-col p-3">
        <h3 className="font-display text-base font-semibold leading-tight">{name}</h3>
        <p className="text-xs font-bold text-muted">{t(SLOT_KEYS[item.slot])}</p>
        <div className="mt-auto pt-3">
          {has ?
          <BlockButton size="sm" variant={wearing ? 'white' : 'blue'} className="w-full" disabled={wearing} onClick={() => equip(item.id)}>
              {wearing ? t('wearing') : t('equip')}
            </BlockButton> :
          mode === 'shop' ?
          <BlockButton size="sm" variant="green" className="w-full" onClick={() => buyItem(item.id)} aria-label={t('buyFor', { name, n: item.price })}>
              <CoinsIcon className="h-4 w-4" /> {item.price.toLocaleString()}
            </BlockButton> :

          <BlockButton size="sm" variant="yellow" className="w-full" onClick={() => go({ name: 'shop', tab: item.setId ? 'characters' : 'costumes' })}>
              {t('getFor', { n: item.price.toLocaleString() })}
            </BlockButton>
          }
        </div>
      </div>
    </article>);

}
