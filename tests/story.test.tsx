import { expect, test } from 'vitest';
import { storyBank } from '../src/data/storyBank';
test('legacy story data remains available for existing content', () => {
  for (const station of Object.values(storyBank)) for (const mode of Object.values(station)) {
    for (const versions of mode.levels) for (const q of versions) expect(q.options[q.answer]).toBeTruthy();
  }
});
