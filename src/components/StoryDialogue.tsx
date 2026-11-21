import { useState } from 'react';
import scenes from '../../assets/story_scenes.json';
import forge from '../../assets/graphics/forge_companion.png';
import { useGame } from '../contexts/GameContext';
import { BlockAvatar } from './BlockAvatar';
import { NpcCharacter } from './NpcCharacter';
import { lookForGender } from '../utils/avatar';
import { getStation } from '../data/stations';
import type { StationId } from '../types/game';
import { ReadAloud } from './ReadAloud';
import { BlockButton } from './BlockButton';

export const storyScenes = scenes as Record<string, { title: string; titleFil: string; turns: { speaker: string; en: string; fil: string }[] }>;

/** One unscored turn at a time; a locale or wardrobe update never changes the turn. */
export function StoryDialogue({ sceneId, stationId, onComplete, finishLabel }: { sceneId: string; stationId?: StationId; onComplete: () => void; finishLabel?: string }) {
  const game = useGame(), fil = game.settings.language === 'fil';
  const scene = storyScenes[sceneId];
  const [position, setPosition] = useState(0);
  const turn = scene.turns[position];
  const station = stationId ? getStation(stationId) : undefined;
  const speaker = turn.speaker === 'forge' ? 'Forge' : turn.speaker === 'npc' ? station?.host : game.playerName || (fil ? 'Ikaw' : 'You');
  const finish = () => { game.completeStory(sceneId); onComplete(); };
  return <section aria-label={fil ? 'Kuwento' : 'Story conversation'} className="rounded-3xl border-[3px] border-ink bg-white p-4 shadow-block sm:p-6">
    <h2 className="font-display text-xl font-bold">{fil ? scene.titleFil : scene.title}</h2>
    {sceneId === 'libuacan:completion' && <div aria-hidden="true" className="my-3 rounded-xl bg-amber-50 py-3 text-center text-3xl tracking-widest text-amber-500">★ ✦ ★ ✦ ★</div>}
    <div className="my-3 flex items-end justify-center gap-3 sm:gap-8" aria-label={fil ? 'Mga tauhan' : 'Story characters'}>
      {(['forge', ...(station ? ['npc'] : []), 'student']).map(actor => <figure key={actor} className={`story-character flex min-w-0 flex-col items-center rounded-xl p-1 ${turn.speaker === actor ? 'bg-sky-50 ring-2 ring-sky-300' : ''}`}>
        <div className="flex h-32 w-20 items-end justify-center sm:h-40 sm:w-28">
          {actor === 'forge' ? <img src={forge} alt="Forge" className="h-full w-full object-contain" /> : actor === 'npc' && station ? <NpcCharacter station={station} size={9} /> : <BlockAvatar look={lookForGender(game.equipped, game.gender, game.avatarId)} size={9} label={fil ? 'Iyong avatar' : 'Your avatar'} />}
        </div>
        <figcaption className="mt-1 max-w-28 text-center text-xs font-bold">{actor === 'forge' ? 'Forge' : actor === 'npc' ? station?.host : game.playerName || (fil ? 'Ikaw' : 'You')}</figcaption>
      </figure>)}
    </div>
    <div key={position} className="story-bubble rounded-2xl border border-sky-200 bg-sky-50 p-4" aria-live="polite" aria-atomic="true">
      <strong className="text-sm">{speaker}</strong>
      <p className="mt-2 text-lg leading-relaxed">{fil ? turn.fil : turn.en}</p>
    </div>
    <ReadAloud text={`${speaker}. ${fil ? turn.fil : turn.en}`} />
    <div className="flex items-center justify-between gap-3"><span className="text-xs text-muted">{position + 1}/{scene.turns.length}</span>
      <BlockButton variant="green" onClick={() => position + 1 < scene.turns.length ? setPosition(p => p + 1) : finish()}>{position + 1 < scene.turns.length ? (turn.speaker === 'student' ? (fil ? 'Sabihin ito' : 'Say this') : (fil ? 'Susunod' : 'Next')) : finishLabel || (fil ? 'Magpatuloy' : 'Continue')}</BlockButton>
    </div>
  </section>;
}
