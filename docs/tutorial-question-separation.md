# Forge tutorial and station quiz separation

The question source was already correct: scored attempts load `assets/question_bank.json`, imported from the 1,500-question Word document. The issue was an automatic redirect from the story introduction's **Continue to questions** action to the eight-step Forge guide whenever the student's `guideCompleted` flag was false. The old guide heading also looked like a gameplay counter.

The corrected flow in both apps is:

1. Show the station story, NPC dialogue and mode introduction from Document 1.
2. **Continue to questions** always enters the appropriate station/difficulty bank from Document 2.
3. New students can explicitly choose **Start Forge tutorial** during the introduction. This separate practice screen is labeled **Forge tutorial · Step …/8** (or **Gabay ni Forge · Hakbang …/8**) and explains that it is not a station question and is unscored.
4. Completing the tutorial retains the existing per-student completion flag and enters the actual station quiz. Leaving practice returns to the introduction. Completed students are not offered the first-time guide again.

Quiz attempts are saved only after regular quiz gameplay begins, or when resuming an existing quiz. Tutorial steps do not save attempts, submit question IDs, update scores/progress, or award/spend coins. The full tutorial never opens automatically while answering regular questions.

The guide retains Document 1's worked example, dialogues and English/Tagalog content. Actual quiz selection, English/Tagalog text, original IDs/options/keys, mastery calculations and saved progress remain unchanged. No question-bank asset, server schema, artwork, background or quiz button styling was changed.

Modified application files:

- `lib/challenge_screens.dart`, `lib/station_tutorial.dart`, `lib/forge_guide.dart`
- `src/pages/Level.tsx`, `src/components/StationTutorial.tsx`, `src/components/ForgeGuide.tsx`

Tests added/extended:

- `test/tutorial_flow_test.dart`: both languages; explicit first-time guide; all eight steps; tutorial does not touch attempts, answered IDs, scores, progress, coins or energy; completion leads to Document 2 questions; returning/resuming students retain the attempt; tutorial exit and direct quiz entry.
- `tests/challenges.test.tsx`: equivalent React flow tests and the existing fifteen-bank quiz/score/mastery checks.

Validation passed: 85 React challenge tests; 15 Flutter tutorial/content/question-layout tests; API answer-history, guide persistence, mastery and profile-retention checks; TypeScript check; Flutter analyzer; React production build; Flutter JavaScript web production build. Existing non-blocking Vite bundle-size and `flutter_tts` WebAssembly dry-run warnings remain.

Restart the Flutter debug session or reload the rebuilt React app to leave any old in-memory tutorial screen and load the corrected flow.
# Current story flow

The later [interactive storytelling update](interactive-storytelling.md) moves the optional worked tutorial into learning Help. Station introductions now use sequential narrative scenes, with no separate tutorial-start button. The quiz-source separation described below remains in effect.

