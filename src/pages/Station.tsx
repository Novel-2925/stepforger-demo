import { LockIcon, SparklesIcon } from 'lucide-react';
import { useGame } from '../contexts/GameContext';
import { NpcCharacter } from '../components/NpcCharacter';
import { ScreenShell } from '../components/ScreenShell';
import { StationScene } from '../components/StationScene';
import { StarRow } from '../components/StarRow';
import { getStation } from '../data/stations';
import type { StationId } from '../types/game';
import { challengeKey, difficultyUnlocked } from '../utils/challenges';
import { MODES, MODE_COLORS } from '../utils/levels';
import { stationContent } from '../utils/content';
import { StoryDialogue } from '../components/StoryDialogue';
import { BlockButton } from '../components/BlockButton';
import { useState } from 'react';

export function Station({ stationId }: { stationId: StationId }) {
  const game = useGame();
  const station = getStation(stationId), fil = game.settings.language === 'fil';
  const [replay, setReplay] = useState<string | null>(null);
  const introId = `${stationId}:intro`, completionId = `${stationId}:completion`;
  const completed = MODES.every(mode => (game.progress[challengeKey(stationId,mode)] ?? 0) >= 3);
  const sceneId = replay || (!(game.storySeen ?? []).includes(introId) ? introId : completed && !(game.storySeen ?? []).includes(completionId) ? completionId : null);
  return <ScreenShell title={fil ? station.nameFil : station.name} onBack={() => game.go({ name: 'map' })}>
    <main className="challenge-layout mx-auto max-w-6xl gap-5 px-4 pb-8">
      <aside className="overflow-hidden rounded-3xl border-[3px] border-ink bg-white shadow-block">
        <StationScene stationId={stationId} />
        <div className="flex items-center gap-4 p-4"><NpcCharacter station={station} size={5} /><div><h2 className="font-display text-xl font-bold">{station.host}</h2><p className="text-sm font-bold">{stationContent(stationId, fil).setting}</p></div></div>
      </aside>
      <section className="grid content-center gap-4" aria-label={fil ? 'Mga antas ng hirap' : 'Difficulties'}>
        {sceneId ? <StoryDialogue key={sceneId} sceneId={sceneId} stationId={stationId} onComplete={() => { setReplay(null); if (sceneId === completionId && !replay) game.go({name:'map'}); }} /> : <>
        <h2 className="font-display text-xl font-bold">{stationContent(stationId, fil).titleEn}</h2>
        <BlockButton size="sm" onClick={() => setReplay(introId)}>{fil ? 'Ulitin ang kuwento' : 'Replay Story'}</BlockButton>
        {completed && <BlockButton size="sm" onClick={() => setReplay(completionId)}>{fil ? 'Ulitin ang pagtatapos' : 'Replay completion'}</BlockButton>}
        <p className="font-display text-lg font-bold">{fil ? 'Piliin ang iyong hamon' : 'Choose your adventure'}</p>
        {MODES.map((mode, i) => {
          const unlocked = difficultyUnlocked(game.progress, stationId, mode), key = challengeKey(stationId, mode);
          const resume = game.attempts[key] && !game.attempts[key].finished;
          return <button key={mode} disabled={!unlocked} onClick={() => game.startLevel(stationId, mode, 0, false)} className="difficulty-card flex items-center gap-4 rounded-2xl border-[3px] border-ink bg-white p-4 text-left shadow-block disabled:opacity-60" style={{ borderLeftWidth: 12, borderLeftColor: MODE_COLORS[mode] }}>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: MODE_COLORS[mode] }}>{unlocked ? <SparklesIcon /> : <LockIcon />}</span>
            <span className="flex-1"><strong className="block font-display text-xl">{game.t(mode)}</strong><span className="block text-sm font-bold">{unlocked ? (fil ? `${resume ? 'Ipagpatuloy' : 'Simulan'} · 5 tanong` : `${resume ? 'Resume' : 'Play'} · 5 questions`) : (fil ? `Kumuha ng 3/5 sa ${game.t(MODES[i - 1])}` : `Earn 3/5 in ${game.t(MODES[i - 1])}`)}</span></span>
            <span className="text-center"><StarRow stars={game.progress[key] ?? 0} /><span className="block text-xs font-bold">{fil ? 'Pinakamahusay' : 'Best'} {game.progress[key] ?? 0}/5</span></span>
          </button>;
        })}
        <p className="text-sm font-bold text-muted">{fil ? '1 tamang sagot = 1 bituin. 3 bituin para sa susunod na hamon. Bagong pagsubok: 6 enerhiya.' : '1 correct answer = 1 star. Earn 3 stars to continue. New attempt: 6 energy.'}</p>
        <div className="flex flex-wrap gap-2">{MODES.filter(mode => (game.storySeen ?? []).includes(`${stationId}:mode:${mode}`)).map(mode => <BlockButton key={mode} size="sm" onClick={() => setReplay(`${stationId}:mode:${mode}`)}>{fil ? 'Ulitin ang talakayan' : 'Replay discussion'}: {game.t(mode)}</BlockButton>)}</div>
        </>}
      </section>
    </main>
  </ScreenShell>;
}
