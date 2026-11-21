import { useEffect, useRef, useState } from 'react';
import { useGame } from '../contexts/GameContext';
import { ScreenShell } from '../components/ScreenShell';
import { BlockButton } from '../components/BlockButton';
import { NpcCharacter } from '../components/NpcCharacter';
import { StationScene } from '../components/StationScene';
import { StarRow } from '../components/StarRow';
import { StationTutorial } from '../components/StationTutorial';
import { ReadAloud } from '../components/ReadAloud';
import { getStation } from '../data/stations';
import { attemptScore, challengeKey, newAttempt, type Attempt } from '../utils/challenges';
import { stationContent, questionContent } from '../utils/content';
import { questionHint } from '../utils/hints';

import { StoryDialogue } from '../components/StoryDialogue';
import { masteryRequired } from '../utils/challenges';
import { MODES } from '../utils/levels';
import type { Mode, StationId } from '../types/game';

export function Level({ stationId, mode }: { stationId: StationId; mode: Mode; index: number; boost: boolean }) {
  const game = useGame(), station = getStation(stationId), fil = game.settings.language === 'fil';
  const key = challengeKey(stationId, mode);
  const [attempt, setAttempt] = useState<Attempt>(() => {
    const saved = game.attempts[key];
    return saved && !saved.finished ? saved : newAttempt(stationId, mode, saved, game.answeredQuestionIds ?? []);
  });
  const [position, setPosition] = useState(() => Math.min(attempt.answers.length, Math.max(0, attempt.questions.length - 1)));
  const [introDone, setIntroDone] = useState(() => attempt.answers.length > 0 || (game.storySeen ?? []).includes(`${stationId}:mode:${mode}`));
  const [hintOpen, setHintOpen] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const busy = useRef(false);
  // Tutorial practice never starts or saves a scored station attempt.
  useEffect(() => { if (introDone && attempt.questions.length) game.saveAttempt(attempt); }, [attempt, introDone]);
  const score = attemptScore(attempt), question = attempt.questions[position], answer = attempt.answers[position];
  const total = attempt.questions.length, required = masteryRequired(total);
  const passed = total > 0 && score >= required;
  const story = stationContent(stationId, fil);
  const display = question ? questionContent(question, fil) : {text: '', options: [], explanation: ''};
  const hint = questionHint(question, fil);

  const exit = () => game.go({ name: 'station', stationId });
  const pick = (selected: number) => {
    if (busy.current || answer || attempt.finished) return;
    busy.current = true;
    const correct = selected === question.answer;
    game.sfx(correct ? 'correct' : 'wrong');
    setAttempt(a => ({ ...a, answers: [...a.answers, { questionId: question.id, selected, correct }], finished: a.answers.length + 1 === a.questions.length }));
  };
  const nextMode = MODES[MODES.indexOf(mode) + 1];
  const [showResults, setShowResults] = useState(false);
  const [completionDone, setCompletionDone] = useState(false);
  const completionId = `${stationId}:completion`;
  const stationComplete = MODES.every(m => m === mode ? passed || (game.progress[challengeKey(stationId,m)] ?? 0) >= 3 : (game.progress[challengeKey(stationId,m)] ?? 0) >= 3);
  return <ScreenShell hideHud title={`${fil ? station.nameFil : station.name} · ${game.t(mode)}`} onBack={exit}>
    <main className="challenge-layout mx-auto max-w-6xl gap-5 px-4 pb-6">
      <aside className="overflow-hidden rounded-3xl border-[3px] border-ink bg-white shadow-block"><StationScene stationId={stationId} /><div className="flex items-center gap-3 p-4"><NpcCharacter station={station} size={5} /><div><strong>{station.host}</strong><p className="text-sm font-bold">{story.objective}</p><StarRow stars={score} /></div></div></aside>
      <section className="rounded-3xl border-[3px] border-ink bg-white p-4 shadow-block sm:p-6">
        {!total ? <div role="status"><p>{fil ? 'Nasagutan mo na ang lahat ng tanong sa antas na ito. Naka-save ang iyong pag-unlad.' : 'You have answered every available question in this mode. Your progress is saved.'}</p><BlockButton onClick={exit}>{fil ? 'Mga hamon' : 'Difficulties'}</BlockButton></div> : !introDone ? <StationTutorial stationId={stationId} mode={mode} onContinue={() => setIntroDone(true)} /> : showResults && stationComplete && !completionDone && !(game.storySeen ?? []).includes(completionId) ? <StoryDialogue sceneId={completionId} stationId={stationId} finishLabel={fil ? "Bumalik sa mapa" : "Return to map"} onComplete={() => { setCompletionDone(true); game.go({name:"map"}); }} /> : showResults ? <div className="space-y-4 text-center" role="status">
          <h2 className="font-display text-2xl font-bold">{fil ? 'Tapos na ang hamon!' : 'Adventure complete!'}</h2>
          <StarRow stars={score} size="h-8 w-8" />
          <p className="font-display text-xl font-bold">{fil ? 'Iskor' : 'Score'}: {score}/{total} · {fil ? 'Bituin' : 'Stars'}: {score}/{total}</p>
          <p>{fil ? 'Tama' : 'Correct'}: {score} · {fil ? 'Mali' : 'Incorrect'}: {total - score}</p>
          {passed && mode === 'hard' && <><p>{story.completion}</p><ReadAloud text={story.completion} /></>}
          <p className="font-bold">{passed ? (fil ? 'Mahusay! Maaari ka nang magpatuloy.' : 'Well done! You can continue.') : (fil ? `Kailangan ng ${required} tamang sagot sa ${total} tanong. Magpatuloy sa mga hindi pa nasasagutang tanong.` : `Mastery needs ${required} of ${total} correct. Continue with unanswered questions.`)}</p>
          <div className="flex flex-wrap justify-center gap-3"><BlockButton variant="blue" onClick={() => game.startLevel(stationId, mode, 0, false)}>{fil ? 'Subukan muli' : 'Retry'}</BlockButton>{passed && <BlockButton variant="green" onClick={() => nextMode ? game.startLevel(stationId, nextMode, 0, false) : game.go({ name: 'map' })}>{fil ? 'Magpatuloy' : 'Continue'}</BlockButton>}<BlockButton onClick={exit}>{fil ? 'Mga hamon' : 'Difficulties'}</BlockButton></div>
          <ol className="space-y-2 text-left text-sm">{attempt.answers.map((a, i) => <li key={a.questionId} className="rounded-xl bg-panelAlt p-3"><strong>{a.correct ? '✓' : '✗'} {questionContent(attempt.questions[i], fil).text}</strong><div>{fil ? 'Iyong sagot' : 'Your answer'}: {questionContent(attempt.questions[i], fil).options[a.selected]} · {fil ? 'Tamang sagot' : 'Correct answer'}: {questionContent(attempt.questions[i], fil).options[attempt.questions[i].answer]}</div></li>)}</ol>
        </div> : <>
          <div className="flex justify-between text-sm font-bold"><span>{fil ? 'Tanong' : 'Question'} {position + 1}/{total}</span><span>★ {score}/{total}</span></div>
          <div className="my-3 flex gap-2">{attempt.questions.map((q, i) => <span key={q.id} className={`h-2 flex-1 rounded-full ${attempt.answers[i] ? attempt.answers[i].correct ? 'bg-rgreen' : 'bg-rred' : 'bg-slate-200'}`} />)}</div>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-5">
            <h2 className="flex-1 text-lg font-bold leading-relaxed sm:text-xl">{display.text}</h2>
            <BlockButton size="sm" className="self-end rounded-md border-2 border-black bg-rblue px-4 sm:self-start" variant="blue" onClick={() => setHintOpen(v => !v)} aria-expanded={hintOpen}>{fil ? 'Pahiwatig' : 'Hint'}</BlockButton>
          </div>
          {hintOpen && <div className="my-3 rounded-lg border border-sky-200 bg-sky-50 p-3" role="region" aria-label={fil ? 'Pahiwatig ni Forge' : "Forge's Hint"}>
            <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-bold">{fil ? 'Pahiwatig ni Forge' : "Forge's Hint"}</h3><button type="button" className="rounded px-2 py-1" aria-label={fil ? 'Itago ang pahiwatig' : 'Hide hint'} onClick={() => setHintOpen(false)}>×</button></div>
            <p>{hint}</p><ReadAloud text={hint} />
          </div>}
          <ReadAloud text={`${display.text} ${display.options.map((o, i) => `${'ABCD'[i]}. ${o}`).join('. ')}${answer ? `. ${answer.correct ? (fil ? 'Tama!' : 'Correct!') : (fil ? 'Hindi tama.' : 'Incorrect.')} ${fil ? 'Tamang sagot' : 'Correct answer'}: ${display.options[question.answer]}. ${display.explanation}` : ''}`} />
          <div className="grid grid-cols-2 gap-3" role="group" aria-label={fil ? 'Mga pagpipilian' : 'Answer choices'}>{display.options.map((text, i) => <BlockButton key={`${question.id}-${i}`} className={`h-auto min-h-20 whitespace-normal rounded-md border-2 border-black px-3 py-3 text-lg font-bold disabled:opacity-100 ${(!answer && selected === i) || (answer?.selected === i) ? 'ring-4 ring-sky-200 ring-offset-2' : ''}`} disabled={!!answer} variant={answer ? i === question.answer ? 'green' : i === answer.selected ? 'red' : 'white' : 'blue'} aria-label={`${'ABCD'[i]}: ${text}`} aria-pressed={selected === i || answer?.selected === i} onClick={() => setSelected(i)}>{'ABCD'[i]}. {text}</BlockButton>)}</div>
          {!answer && <BlockButton className="mt-5" variant="green" disabled={selected === null} onClick={() => selected !== null && pick(selected)}>{fil ? 'Isumite ang sagot' : 'Submit answer'}</BlockButton>}
          {answer && <div className="mt-4 rounded-xl bg-panelAlt p-3" role="status"><strong>{answer.correct ? (fil ? 'Tama! +1 bituin' : 'Correct! +1 star') : (fil ? 'Hindi tama. Walang bituin sa tanong na ito.' : 'Incorrect. No star for this question.')}</strong><p>{fil ? 'Tamang sagot' : 'Correct answer'}: {display.options[question.answer]}. {display.explanation}</p><BlockButton variant="green" className="mt-3" onClick={() => { if (position + 1 === total) setShowResults(true); else { setPosition(p => p + 1); setHintOpen(false); setSelected(null); busy.current = false; } }}>{position + 1 === total ? (fil ? 'Mga resulta' : 'See results') : (fil ? 'Susunod na tanong' : 'Next question')}</BlockButton></div>}
        </>}
      </section>
    </main>
  </ScreenShell>;
}
