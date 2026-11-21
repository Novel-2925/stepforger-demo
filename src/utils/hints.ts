import hints from '../../assets/question_hints.json';

export function questionHint(question: { id: string } | undefined, fil: boolean): string {
  const entry = question && (hints as Record<string, { en: string; fil: string }>)[question.id];
  return entry ? entry[fil ? 'fil' : 'en'] : fil
    ? 'Basahin muli ang problema. Aling mga dami ang kailangan mong gamitin?'
    : 'Read the problem again. Which quantities do you need to use?';
}
