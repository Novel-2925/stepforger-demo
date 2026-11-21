# Question interface and English/Tagalog content

## Interface

Both Flutter and React retain the A/B, C/D two-column layout. All four choices use bright blue block buttons with slightly rounded corners, black borders, dark raised bottoms, bold white text and hover/press/focus states. Each row has equal-sized buttons. Selection is visibly highlighted; a separate Submit answer / Isumite ang sagot action commits the response. Submitted choices lock to prevent duplicate answers.

The compact Hint / Pahiwatig control sits to the right of the question when the question panel has enough width and moves beneath the text on narrow layouts. Forge's hint and its speaker controls occupy a separate panel. Opening or closing it does not submit or clear the selected answer.

## Translation coverage

All 1,500 source questions now have stored Tagalog wording, four parallel `optionsFil` choices and Tagalog worked explanations. The original English wording, options, stable IDs, assignments and shared correct-answer indices remain unchanged. These are compiled assets, with no runtime browser translation.

The bank uses fifteen mathematical question forms. The translation builder translates each form and its complete vocabulary, instantiates each original question with its original numbers and names, and refuses unrecognized vocabulary or options. It also checks numerical tokens against the English source. Tests independently verify all 1,500 question records, choice values, worked-explanation numbers and mathematical symbols, alongside the existing verbatim English-source checks.

Each station still contains 100 Easy, 100 Medium and 100 Hard questions (300 per station): Home, School, Barangay Hall, Church and Libuacan. Medium retains the internal `normal` key.

The five complete scenarios, station objectives, NPC/Forge conversations, fifteen mode introductions, completion/transition passages and the eight-stage first-time guide are translated. All eight hints and guide feedback/choices are translated. Proper names and place names remain unchanged.

**Missing Tagalog content found: 0.** See `translation-validation.json` for the machine-readable coverage summary. No numeric answer, operation, station assignment or difficulty was changed.

## Live switching and speech

Changing the existing preference immediately changes the current question, choices, open hint, explanation, review screen, scenario, conversation and guide text. Selection is stored by option index, and an open hint by visibility, so neither is tied to a language-specific string. The existing attempt, question position, score, coins and progress are retained.

Display helpers resolve translated text by stable question ID, including previously saved attempts whose embedded text predates the translations. The original stored answer/order remains the basis for validation. No profile reset or question migration is necessary.

English speech prefers an English voice; Tagalog speech prefers Filipino/Tagalog. Switching language or text cancels old playback, including pending Flutter speech requests. If a Filipino voice is unavailable, the same Tagalog text is sent to an available/default fallback voice. Pronunciation depends on the installed voices. Automated tests validate the text, voice selection, cancellation, playback and replay API calls; actual device audio quality is not measured.

## Build and validation

- React challenge regression: all 80 existing challenge/guide tests pass with explicit submission.
- Added React keyboard/selection/hint/language test passes, including repeated-submit protection.
- Content checks cover all 1,500 translated records and all five station scenarios.
- React enhancement/speech tests: 12 passed, including fallback voice and language-change cancellation.
- Flutter content, guide, layout, language, wardrobe and TTS regressions: 15 passed.
- Added Flutter desktop/mobile selection, hint, language and layout checks plus speech fallback test: 3 passed.
- API answer-history, no-repeat, mastery and profile-retention tests pass.
- TypeScript check, Flutter analyzer, React production build and Flutter JavaScript web build pass.

Visual captures: `build/review/question-390-en.png`, `question-390-fil.png`, `question-1280-en.png`, and `question-1280-fil.png`. Test captures may substitute fonts/icons; application assets are unchanged.

Builds retain existing non-blocking Vite bundle-size and `flutter_tts` WebAssembly dry-run warnings. The normal JavaScript web builds succeed.

## Files

Translation source and generated content:

- `assets/story_fil.json`, `assets/forge_guide_fil.json`
- `assets/question_bank.json`, `assets/tutorials.json`, `assets/forge_guide.json`
- `scripts/build-content-translations.mjs`, `scripts/import-documents.mjs`, `package.json`
- `docs/translation-validation.json`, this report, and the updated previous import report

Flutter:

- `lib/game_choice_button.dart`, `lib/challenge_screens.dart`, `lib/challenges.dart`
- `lib/station_tutorial.dart`, `lib/forge_guide.dart`, `lib/read_aloud.dart`, `lib/game_controller.dart`

React:

- `src/utils/content.ts`, `src/utils/challenges.ts`
- `src/pages/Level.tsx`, `src/pages/Station.tsx`
- `src/components/StationTutorial.tsx`, `src/components/ForgeGuide.tsx`, `src/components/ReadAloud.tsx`

Tests:

- `tests/content.test.ts`, `tests/challenges.test.tsx`, `tests/enhancements.test.tsx`
- `test/question_ui_test.dart`, `test/enhancements_test.dart`

Run `npm run content:translations` to rebuild from the maintained Tagalog sources and question templates. `npm run content:import` now reapplies those translations after a document import, so rebuilding the English content does not silently remove Tagalog.

The local API has been restarted to load the bilingual bank. Restart the Flutter debug session or reload the rebuilt React app to load the updated client assets.
