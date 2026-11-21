import tutorials from '../../assets/tutorials.json';
import guide from '../../assets/forge_guide.json';
import bank from '../../assets/question_bank.json';
import type { StationId } from '../types/game';
import type { Question } from './challenges';

const byId = new Map(Object.values(bank).flatMap(s => Object.values(s)).flat().map(q => [q.id, q]));
export const stationContent = (id: StationId, fil: boolean) => fil ? tutorials[id].tagalog : tutorials[id];
export const guideContent = (fil: boolean) => fil ? guide.tagalog : guide;
export function questionContent(question: Question, fil: boolean) {
  const source = byId.get(question.id);
  const options = question.options.map((option, i) => {
    if (!fil) return option;
    const index = source?.options.indexOf(option) ?? i;
    return source?.optionsFil[index] ?? question.optionsFil?.[i] ?? option;
  });
  return { text: fil ? source?.fil ?? question.fil : question.en, options,
    explanation: fil ? source?.explanationFil ?? question.explanationFil ?? question.explanation : question.explanation };
}
