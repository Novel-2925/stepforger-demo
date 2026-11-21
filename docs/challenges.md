# Station challenges

Both the Flutter app and React client use `assets/question_bank.json`: five stations, three difficulties, and 100 bilingual Grade 4 mathematics problems per bank. Ten skills cover addition, subtraction, multiplication, division, money, perimeter, area, elapsed time, fractions, and measurement. `npm run questions:build` regenerates the reviewed asset from `scripts/build-question-bank.mjs`.

Each attempt shuffles the bank, takes five different questions, and shuffles answer choices without changing the correct answer. A retry excludes all five questions from the preceding attempt. Each question accepts one answer. Incorrect answers earn zero stars and advance after explanatory feedback. Attempts always end after five answers; three correct answers unlock the next difficulty at that station.

The internal `normal` identifier is retained for compatibility and displayed as Medium. New best scores use `<station>:<mode>:100`, separate from historical numbered-level records. Historical data is retained in SQLite. Previously unlocked stations stay accessible; new students open the next station after passing all three difficulties in the preceding station. Historical memory-game stars do not imply correct quiz answers or unlock new quiz difficulties.

Student snapshots include the latest attempt for each station/difficulty, its shuffled questions, every answer, timestamps, and completion status. Incomplete attempts resume without another energy charge. Best scores and unlocks never decrease after retries. The server validates question identities, options, and answer correctness against the shared bank and protects newer attempt data from delayed saves. Each correct answer awards ten shop coins at attempt completion.

Validation:

- `npm run typecheck`
- `npm run build`
- `npm run test:api`
- `npm run test:ui`
- `npm run test:story`
- `npm run test:challenges`
- `flutter test`

Flutter widget tests exercise all 15 station/difficulty combinations at 0, 2, 3, and 5 stars, actual retry/continue navigation, and landscape layout. Browser tests cover the same scoring combinations, question feedback, resume/language switching, bank integrity, station isolation, and retry sampling. API tests verify persistence across a server restart, teacher access, accounts, and stale saves using a separate test database.
