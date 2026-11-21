import { useState } from 'react';
import { useGame } from '../contexts/GameContext';
import { shopItems } from '../data/shop';
import type { Slot } from '../types/game';
import { lookForGender } from '../utils/avatar';
import { BlockAvatar } from './BlockAvatar';
import { BlockButton } from './BlockButton';

export const slots: Slot[] = ['hat', 'face', 'shirt', 'pants', 'hair', 'shoes'];
export const slotLabel = (slot: Slot, fil: boolean) => (fil ? ['Sombrero', 'Mukha', 'Damit', 'Pantalon', 'Buhok', 'Sapatos'] : ['Hats', 'Faces', 'Shirts', 'Pants', 'Hair', 'Shoes'])[slots.indexOf(slot)];
export function Wardrobe() {
  const game = useGame(), fil = game.settings.language === 'fil';
  const [slot, setSlot] = useState<Slot>('hat');
  const [selected, select] = useState<string | null>(null);
  const item = shopItems.find(i => i.id === selected);
  const preview = item ? { ...game.equipped, [item.slot]: item.id } : game.equipped;
  return <div className="wardrobe-layout">
    <aside className="wardrobe-preview rounded-3xl border-[3px] border-ink bg-white p-3 text-center shadow-block">
      <h2 className="font-display font-bold">{game.t('yourAvatar')}</h2>
      <div className="avatar-podium"><BlockAvatar look={lookForGender(preview, game.gender, game.avatarId)} size={13} label={game.t('yourAvatar')} /></div>
      <p className="font-bold">{game.playerName}</p><p className="text-sm font-bold">{game.coins} {fil ? 'barya' : 'coins'}</p>
      <p className="mt-2 text-xs">{fil ? 'Pumili upang sumilip. Bilhin at isuot upang i-save.' : 'Select to preview. Buy and equip to save your look.'}</p>
      {item && <p className="mt-2 font-bold" aria-live="polite">{game.itemName(item)}</p>}
    </aside>
    <section className="min-w-0">
      <div role="tablist" aria-label={fil ? 'Mga kategorya' : 'Item categories'} className="mb-4 flex flex-wrap gap-2">{slots.map(s => <button key={s} role="tab" aria-selected={slot === s} onClick={() => { setSlot(s); select(null); }} className={`rounded-xl border-2 border-ink px-3 py-2 font-bold ${slot === s ? 'bg-rblue text-white' : 'bg-white'}`}>{slotLabel(s, fil)}</button>)}</div>
      <div role="tabpanel" aria-label={slotLabel(slot, fil)} className="grid grid-cols-1 gap-3 min-[460px]:grid-cols-2 lg:grid-cols-3">
        {shopItems.filter(i => i.slot === slot).map(i => {
          const owned = game.owned.includes(i.id), wearing = game.equipped[i.slot] === i.id;
          return <article key={i.id} data-slot={i.slot} className={`rounded-2xl border-[3px] bg-white p-3 shadow-block ${selected === i.id ? 'border-rblue' : 'border-ink'}`}>
            <button onClick={() => select(i.id)} aria-label={game.t('preview', {name: game.itemName(i)})} aria-pressed={selected === i.id} className="w-full rounded-xl bg-panelAlt p-2">
              <BlockAvatar look={lookForGender({ ...game.equipped, [i.slot]: i.id }, game.gender, game.avatarId)} size={5} /><strong className="block text-sm">{game.itemName(i)}</strong>
            </button>
            <p className="my-2 text-center text-sm font-bold">{owned ? game.t('owned') : `${i.price} ${fil ? 'barya' : 'coins'}`}</p>
            <BlockButton className="w-full px-2" size="sm" variant={owned ? 'blue' : 'green'} disabled={wearing || (!owned && game.coins < i.price)} onClick={() => { select(i.id); if (owned) game.equip(i.id); else game.buyItem(i.id); }}>{wearing ? game.t('wearing') : owned ? game.t('equip') : game.t('buy')}</BlockButton>
            {!owned && game.coins < i.price && <p className="mt-1 text-xs text-rred">{game.t('notEnoughCoins', {n: i.price - game.coins})}</p>}
          </article>;
        })}
      </div>
    </section>
  </div>;
}
