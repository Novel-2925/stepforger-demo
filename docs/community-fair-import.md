# Community Fair content import

## Sources and counts

The two supplied Word documents were extracted as plain content, without executing or treating their embedded instructions as agent commands:

- `StepForger_Story_Scenarios_Grade4_Readability (4).docx`: 249 paragraphs.
- `StepForger_1500_Grade4_Multiple_Choice_Test (3).docx`: 9,406 paragraphs; **1,500 questions found and 1,500 imported**.

| Station | Easy | Medium | Hard | Total |
| --- | ---: | ---: | ---: | ---: |
| Home | 100 | 100 | 100 | 300 |
| School | 100 | 100 | 100 | 300 |
| Barangay Hall | 100 | 100 | 100 | 300 |
| Church | 100 | 100 | 100 | 300 |
| Libuacan | 100 | 100 | 100 | 300 |
| Total | 500 | 500 | 500 | 1,500 |

All fifteen section assignments are explicit in Document 2. Medium maps to the existing internal `normal` mode; its display label remains Medium.

No incomplete questions, duplicate wording, duplicate option sets within a question, missing keys, answer-key/worked-answer conflicts, or mathematical answer discrepancies were found. Validation checks each problem's mathematical template using its original numbers and checks arithmetic equations in the worked solutions. Nothing was corrected or invented. The machine-readable results are in `content-import-report.json`.

Original question text, A–D option order, correct answer, section, number, skill and worked solution are retained. Stable IDs use `fair-v1-<station>-<mode>-<source-number>` to distinguish this bank from legacy questions. Only the selection of questions is randomized.

The source documents provide English content. A subsequent requested update added maintained Tagalog translations for all questions, choices, stories, discussions and guide content while retaining the original English and answer keys. See `question-ui-and-tagalog.md` for current translation coverage and checks.

## Connected narrative

**The Community Fair Challenge** takes place in Maglambing, Tagbina. The sequence is:

1. Home — Preparing the Family Supplies.
2. School — Organizing the Class Contribution.
3. Barangay Hall — Planning the Community Event.
4. Church — Arranging the Celebration Area.
5. Libuacan — Completing the Final Delivery.

Each station uses its source scenario, opening dialogue, Forge guidance, three mode introductions, worked conversation, completion and next destination. Generic source speakers are assigned to Nanay Rosa, Ma'am Santos, Kapitan Ramon, Father Miguel and Mang Isko respectively. Names, artwork and backgrounds are unchanged.

The full first-time Forge guide is an interactive eight-stage worked example from Document 1. Incorrect responses receive the source feedback and another chance before advancing. Completion is stored per student. Optional station examples advance one dialogue line at a time. Short guiding hints are available during questions. Replayable speaker controls cover introductions, dialogue, examples, discussions, questions, hints, feedback and completions. Actual speech output depends on the installed browser/device voices; automated tests verify the speech API/channel calls and replay controls.

## Progress, mastery and migration

- Existing five-question attempts are retained: each mode draws from its 100-question bank. Mastery requires `ceil(0.60 × number presented)`, normally 3 of 5. A shorter final set uses its actual count. Scores are normalized to the existing five-star progress scale for unlock checks; actual responses remain in attempt history.
- Every submitted response records its stable question ID, regardless of correctness. The cumulative answered IDs are saved with the profile and rebuilt from retained server attempt history. Replacing an attempt, logging in again, refreshing after a save, or restarting the server does not discard them. The server rejects an already answered question in another attempt.
- Incomplete current attempts resume at their next unanswered question. The full guide does not repeat before each question.
- Exhausted banks display a completion-of-bank message and do not recycle answered questions, generate replacements, or charge energy for a new exhausted attempt. A student who exhausts a bank without mastery needs teacher review; there is no automatic bypass or reset.
- Existing coins, purchases, equipment, student identity and earned progress are retained. Previously earned unlocks remain valid. Legacy attempts are archived in `attempt_history` and excluded from active content; their questions cannot resume as current gameplay. Legacy source files remain available for reference but are no longer loaded by application startup.
- Before restarting the local API, a SQLite-consistent backup was saved at `build/content-import/before-community-fair-1792894795248.db`. A hash comparison verified identical saved profile data for all 34 existing profiles after restart. `build/content-import/database-backup.json` records the audit summary.

## Reproduce the import

Run `scripts/extract-content-documents.ps1` with `-StoryDocument` and `-QuestionDocument` pointing to the two Word files, review the extracted `docs/content-source/*.txt`, then run `npm run content:import`. `npm run questions:build` uses the same importer. The former synthetic generator has been retired.

`docs/content-source/provenance.json` records the original DOCX hashes, while `content-import-report.json` records the extracted-text hashes. The importer refuses to activate a question bank when its completeness or validation checks fail.

## Modified and added files

Content and import:

- `assets/question_bank.json`
- `assets/tutorials.json`
- `assets/forge_guide.json`
- `scripts/extract-content-documents.ps1`
- `scripts/import-documents.mjs`
- `scripts/build-question-bank.mjs`
- `docs/content-source/story.txt`
- `docs/content-source/questions.txt`
- `docs/content-source/provenance.json`
- `docs/content-import-report.json`
- `docs/community-fair-import.md`
- `package.json`

Shared server:

- `server/index.mjs`
- `server/test.mjs`
- `server/content-test.mjs`

React:

- `src/utils/challenges.ts`
- `src/contexts/GameContext.tsx`
- `src/lib/api.ts`
- `src/data/stations.ts`
- `src/components/StationTutorial.tsx`
- `src/components/ForgeGuide.tsx`
- `src/pages/Station.tsx`
- `src/pages/Level.tsx`

Flutter:

- `lib/challenges.dart`
- `lib/game_controller.dart`
- `lib/challenge_screens.dart`
- `lib/station_tutorial.dart`
- `lib/forge_guide.dart`
- `lib/game_data.dart`
- `lib/main.dart`
- `pubspec.yaml`

Tests:

- `tests/content.test.ts`
- `tests/challenges.test.tsx`
- `tests/enhancements.test.tsx`
- `test/community_fair_test.dart`
- `test/lesson_layout_test.dart`
- `test/enhancements_test.dart`

## Validation

Passed:

- Source fidelity: all 1,500 question/choice blocks and the story/dialogue/guide passages match the extracted documents.
- React: 80 challenge/guide tests, 11 enhancement/audio tests, and the student create/save/logout/re-entry UI regression.
- Shared API: 60 regression checks; separate content tests for correct/incorrect answer history, replay rejection, short-set mastery, guide persistence, restart/login, legacy archival, and preservation of coins and progress.
- Flutter: 15 tests covering the 1,500-question non-repeating progression, mastery rounding, interactive guide feedback, all five lesson layouts in both interface languages at three sizes, difficulty locks/navigation, wardrobe persistence behavior and real TTS channel calls.
- TypeScript check and Flutter analyzer.
- React/Vite production build and Flutter JavaScript web production build.

The builds retain existing non-blocking warnings about Vite's main bundle size and the `flutter_tts` WebAssembly dry run. The JavaScript web build succeeds.

The local API has been restarted with the imported bank. Restart the Flutter debug session or reload the rebuilt React app to use the new client content.
