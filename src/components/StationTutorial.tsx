import type { Mode, StationId } from '../types/game';
import { useGame } from '../contexts/GameContext';
import { StoryDialogue } from './StoryDialogue';
/** The mode discussion is narrative only; questions are loaded by Level. */
export function StationTutorial({ stationId, mode = 'easy', onContinue }: { stationId: StationId; mode?: Mode; onContinue: () => void }) {
  const fil = useGame().settings.language === 'fil';
  return <StoryDialogue sceneId={`${stationId}:mode:${mode}`} stationId={stationId} onComplete={onContinue} finishLabel={fil ? 'Magpatuloy sa mga tanong' : 'Continue to questions'} />;
}
