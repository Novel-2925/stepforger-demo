import { ChevronRightIcon, LockIcon } from 'lucide-react';
import { useGame } from '../contexts/GameContext';
import { ScreenShell } from '../components/ScreenShell';
import { StationScene } from '../components/StationScene';
import { StationNode } from '../components/StationNode';
import { stations } from '../data/stations';
import { isStationUnlocked, LEVELS_PER_STATION, stationClearedCount } from '../utils/levels';
import { useState } from 'react';
import { StoryDialogue } from '../components/StoryDialogue';
import { BlockButton } from '../components/BlockButton';

const TREES = [
{ x: 4, y: 22 },
{ x: 20, y: 88 },
{ x: 44, y: 18 },
{ x: 62, y: 86 },
{ x: 80, y: 12 },
{ x: 96, y: 36 }];


export function WorldMap() {
  const { progress, go, t, settings, storySeen } = useGame();
  const [replay, setReplay] = useState(false);
  const intro = replay || !(storySeen ?? []).includes('world:intro');
  const fil = settings.language === 'fil';
  const points = stations.map((s) => `${s.mapX},${s.mapY}`).join(' ');

  const nodes = stations.map((station, i) => {
    const unlocked = isStationUnlocked(progress, i);
    const prev = stations[i - 1];
    return {
      station,
      unlocked,
      name: fil ? station.nameFil : station.name,
      cleared: stationClearedCount(progress, station.id),
      lockedHint: prev ? t('clearToUnlock', { n: 3, place: fil ? prev.nameFil : prev.name }) : ''
    };
  });

  return (
    <ScreenShell title={t('worldMap')} onBack={() => go({ name: 'home' })}>
      <main className="mx-auto max-w-6xl px-4 pb-12 lg:px-6">
        {intro ? <div className="mx-auto mb-5 max-w-2xl"><StoryDialogue key="world:intro" sceneId="world:intro" finishLabel={replay ? (fil ? 'Bumalik sa mapa' : 'Return to map') : (fil ? 'Pumunta sa Bahay' : 'Visit Home')} onComplete={() => { setReplay(false); if (!replay) go({name:'station',stationId:'home'}); }} /></div> : <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><p className="font-bold">{fil ? 'Ang Hamon sa Pagdiriwang ng Komunidad' : 'The Community Fair Challenge'}</p><BlockButton size="sm" onClick={() => setReplay(true)}>{fil ? 'Ulitin ang kuwento' : 'Replay Story'}</BlockButton></div>}
        <div ref={node => { if (intro) node?.setAttribute('inert', ''); else node?.removeAttribute('inert'); }} aria-hidden={intro ? true : undefined}>
        {/* Desktop map */}
        <div className="relative hidden aspect-[16/9] overflow-hidden rounded-3xl border-[3px] border-ink bg-grass shadow-block-lg md:block">
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <polyline points={points} fill="none" stroke="#1b1d1f" strokeWidth={30} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            <polyline points={points} fill="none" stroke="#e3cf98" strokeWidth={24} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            <polyline points={points} fill="none" stroke="#c9b06f" strokeWidth={3} strokeDasharray="10 12" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {TREES.map((tr, i) =>
          <div key={i} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${tr.x}%`, top: `${tr.y}%` }} aria-hidden>
              <div className="h-10 w-10 rounded-lg border-[3px] border-ink bg-grassDark" />
              <div className="mx-auto -mt-0.5 h-4 w-3 border-[3px] border-t-0 border-ink bg-[#7c4a2d]" />
            </div>
          )}
          {nodes.map((n) =>
          <div key={n.station.id} className="absolute -translate-x-1/2 -translate-y-[30%]" style={{ left: `${n.station.mapX}%`, top: `${n.station.mapY}%` }}>
              <StationNode
              station={n.station}
              name={n.name}
              unlocked={n.unlocked}
              cleared={n.cleared}
              total={LEVELS_PER_STATION}
              lockedHint={n.lockedHint}
              onOpen={() => go({ name: 'station', stationId: n.station.id })} />
            
            </div>
          )}
        </div>

        {/* Mobile list */}
        <ol className="space-y-3 md:hidden">
          {nodes.map((n) =>
          <li key={n.station.id}>
              <button
              type="button"
              disabled={!n.unlocked}
              onClick={() => go({ name: 'station', stationId: n.station.id })}
              className="flex w-full items-center gap-3 rounded-2xl border-[3px] border-ink bg-white p-3 text-left shadow-block transition-transform duration-100 ease-out active:translate-y-[2px] disabled:opacity-70">
              
                <span
                className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border-[3px] border-ink text-white"
                style={{ background: n.unlocked ? n.station.color : '#9aa3ab' }}>
                
                  {n.unlocked ? <StationScene stationId={n.station.id} /> : <LockIcon className="h-6 w-6" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-semibold">{n.name}</span>
                  <span className="block text-xs font-bold text-muted">
                    {n.unlocked ?
                  `${n.station.host} · ${t('clearedOf', { n: n.cleared, total: LEVELS_PER_STATION })}` :
                  n.lockedHint}
                  </span>
                </span>
                {n.unlocked && <ChevronRightIcon className="h-6 w-6" strokeWidth={3} />}
              </button>
            </li>
          )}
        </ol>
        </div>
      </main>
    </ScreenShell>);

}
