# Interactive Community Fair story

Narrative source: `StepForger_Story_Scenarios_Grade4_Readability (4).docx`, including the overall mission, all five station scenarios, mode discussions, completion moments, and dialogue presentation guidance. The source document was read in full. Its sample mathematics remains learning help, separate from the 1,500-question bank.

The world-map introduction introduces Maglambing, Tagbina and leads to Nanay Rosa at Home. Each station shows its scenario before the existing difficulty choices. Each unviewed mode discussion appears before its actual quiz. Completing all three existing mastery requirements opens the station completion conversation and returns to the map. School, Barangay Hall, Church and Libuacan continue in the existing order. Libuacan ends with the source's final Forge message and a celebration panel.

`assets/story_scenes.json` contains 26 bilingual scenes. `scripts/build-story-scenes.py` documents their narrative adaptation and copies mode discussions from the imported source content without changing their wording. `StoryDialogue` in both clients shows one turn, speaker, current equipped avatar, Forge and the station NPC, with localized speech and navigation. Student turns use a “Say this” response. Language and wardrobe changes preserve the current turn. Motion is brief and honors reduced motion.

`storySeen` stores completed world, station, mode and completion scene IDs on each student account. The shared server validates IDs and unions them with stored IDs to protect against stale saves. Legacy accounts default to no viewed scenes. Destination availability continues to come from the existing mastery progress, avoiding a second unlocking rule. Replays do not start attempts, spend energy or award coins. Incomplete scenes can restart after a page refresh; completed scenes do not automatically repeat.

The eight-step worked guide is now available through Help → Practice with Forge. It neither opens automatically nor has a separate station-introduction button. Leaving or completing it returns to Help.

New Forge artwork: `assets/graphics/forge_companion.png`, generated with the imagegen skill. Existing NPCs, player artwork, equipment rendering, station backgrounds, world-map artwork and wardrobe are reused without replacement.

Validation includes map-to-Home-to-quiz flow in both languages, all five NPC conversations and transitions, source mode discussions, live avatar/language updates, current-turn speech, replay, returning students, actual quiz completion triggering the story, saved-scene persistence across server restart/login, stale-save preservation, unchanged question-bank values and scoring, and mobile/landscape/desktop layout.
