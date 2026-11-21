import { useState } from 'react';
import { guideContent } from '../utils/content';
import { useGame } from '../contexts/GameContext';
import { BlockButton } from './BlockButton';
import { ReadAloud } from './ReadAloud';

export function ForgeGuide({ onComplete, onExit, help = false }: { onComplete: () => void; onExit?: () => void; help?: boolean }) {
  const [position, setPosition] = useState(0), [selected, setSelected] = useState<number | null>(null);
  const fil = useGame().settings.language === 'fil';
  const guide = guideContent(fil);
  const step = guide.steps[position];
  const correct = selected === step.answer, ready = step.answer < 0 || correct;
  const feedback = selected === null ? '' : correct ? step.feedback : step.retry;
  return <section className="space-y-4" aria-label={fil ? 'Gabay ni Forge' : 'Forge learning guide'}>
    <h2 className="font-display text-xl font-bold">{fil ? 'Gabay ni Forge · Hakbang' : 'Forge tutorial · Step'} {position + 1}/{guide.steps.length}</h2>
    <p>{fil ? 'Halimbawa para sa pagsasanay lamang. Hindi ito tanong sa istasyon at hindi ito kasama sa iskor.' : 'Practice example only. This is not a station question and does not count toward your score.'}</p>
    {position === 0 && <p>{guide.introduction}</p>}
    <p className="rounded-xl bg-panelAlt p-3">{guide.problem}</p>
    <p>{step.text}</p>
    <ReadAloud text={`${position === 0 ? guide.introduction : ''} ${guide.problem} ${step.text} ${step.options.join('. ')} ${feedback ?? ''}`} />
    <div className="grid gap-2">{step.options.map((option, i) => <BlockButton key={option} variant={selected === i ? correct ? 'green' : 'red' : 'white'} onClick={() => setSelected(i)}>{option}</BlockButton>)}</div>
    {feedback && <p role="status">{feedback}</p>}
    <BlockButton disabled={!ready} variant="green" onClick={() => {
      if (position + 1 === guide.steps.length) onComplete();
      else { setPosition(p => p + 1); setSelected(null); }
    }}>{position + 1 === guide.steps.length ? (help ? (fil ? 'Bumalik sa tulong' : 'Return to help') : (fil ? 'Magpatuloy sa mga tanong' : 'Continue to questions')) : (fil ? 'Magpatuloy' : 'Continue')}</BlockButton>
    {onExit && <BlockButton onClick={onExit}>{help ? (fil ? 'Bumalik sa tulong' : 'Return to help') : (fil ? 'Bumalik sa pagpapakilala' : 'Back to station introduction')}</BlockButton>}
  </section>;
}
