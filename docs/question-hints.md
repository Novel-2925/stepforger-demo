# Question hints

Station gameplay no longer cycles through the tutorial's generic prompts by question position. Both clients look up bilingual hints by the actual source question ID in `assets/question_hints.json`. Source questions, choices, keys and progress data are unchanged.

`scripts/build_question_hints.py` builds this separate asset from the question's requested quantity and its imported mathematical skill. Fifteen strategies cover single operations and multi-step problems, including budgets, missing amounts and remainders. They follow the story document's approach: understand the situation and target, choose a strategy, then check the result. They contain no worked arithmetic or final answers.

Hints start closed, open only on request, and reset when moving to the next question. The box uses natural content height, a light-blue background, subtle border, heading, close control and the existing localized Read Aloud component. Changing language updates an open hint without changing selection or the attempt. Closing the box disposes its speech component and stops playback.

Verification covers all 1,500 bilingual hint mappings, hidden/open/closed state, live language changes, retained selection and submission, mobile and desktop layout, existing speech behavior, and tutorial separation.
