import { useState } from 'react';
import { useGame } from '../contexts/GameContext';
import { ScreenShell } from '../components/ScreenShell';
import { Wardrobe } from '../components/Wardrobe';
import { BoostCard } from '../components/BoostCard';
import { CharacterSetCard } from '../components/CharacterSetCard';
import { characterSets, consumables } from '../data/shop';
import type { ShopTab } from '../types/game';
export function Shop({ initialTab = 'costumes' }: { initialTab?: ShopTab }) {
  const game = useGame(), fil = game.settings.language === 'fil';
  const [tab, setTab] = useState<ShopTab>(initialTab);
  return <ScreenShell title={game.t('shop')} onBack={() => game.go({name: 'home'})}>
    <main className="mx-auto max-w-6xl px-3 pb-8">
      <nav className="mb-4 flex flex-wrap gap-2">{(['costumes', 'characters', 'boosts'] as ShopTab[]).map(s => <button key={s} aria-pressed={tab === s} onClick={() => setTab(s)} className={`rounded-xl border-2 border-ink px-4 py-2 font-bold ${tab === s ? 'bg-ink text-white' : 'bg-white'}`}>{s === 'costumes' ? (fil ? 'Bihisan ang karakter' : 'Dress your character') : game.t(s === 'characters' ? 'characters' : 'boostsTab')}</button>)}</nav>
      {tab === 'costumes' && <Wardrobe />}
      {tab === 'characters' && <div className="grid gap-4 sm:grid-cols-2">{characterSets.map(s => <CharacterSetCard key={s.id} set={s} />)}</div>}
      {tab === 'boosts' && <div className="grid gap-4 sm:grid-cols-3">{consumables.map(c => <BoostCard key={c.kind} product={c} />)}</div>}
    </main>
  </ScreenShell>;
}
