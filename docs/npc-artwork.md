# NPC character artwork

Generated with the built-in image generation tool. All five transparent 1024 × 1536 PNGs are stored in `assets/graphics/npc_<station>.png` and consumed by Flutter and Vite without modifying player artwork.

Reference images: `assets/graphics/student_female.png` and `assets/graphics/student_male.png`, used for style and proportions only.

## Shared prompt

Use case: stylized-concept. Create ONE production ready isolated full body NPC sprite for StepForger. Reference images are STYLE AND PROPORTION REFERENCES ONLY: preserve their polished Roblox-inspired 3D render quality, beveled block torso arms legs hands, rectangular rounded head, layered sculpted hair, soft upper-left lighting, ambient occlusion, rich material texture and crisp silhouette. Create a UNIQUE adult Filipino character, not a copied student face or student outfit. Front-facing neutral standing pose, arms slightly away at sides, no held items. Entire body including hair/hat tips and both shoe soles visible, centered, 5% clear padding, portrait 2:3 canvas, feet at same baseline. True transparent background, no glow backdrop, no text, no scenery, no ground plane. Fine polished details readable as a small game sprite. Subject: 

## Character prompts

- `npc_home.png`: Nanay Rosa, elderly Filipino grandmother, warm caring small smile, subtle crow feet and age lines, silver gray hair swept into a detailed bun, coral traditional modest blouse with small embroidered floral pattern, beige apron with pocket stitching folds and ties, muted plum trousers, comfortable brown flat slippers, slightly mature posture
- `npc_school.png`: Ma'am Santos, adult Filipino professional female teacher, friendly intelligent smile, chestnut medium-length layered bob hair, thin dimensional brown glasses, royal blue professional collared blouse with seam details, teacher lanyard with small blank ID card, navy trousers and polished black low heel professional shoes
- `npc_barangay.png`: Kapitan Ramon, middle-aged Filipino male barangay captain, confident approachable broad mature face and warm smile, neatly side parted dark brown short hair with a few gray temples, cream barong-inspired formal shirt with delicate vertical embroidery collar buttons and fabric folds, tiny green gold badge, charcoal tailored trousers, dark brown formal shoes
- `npc_church.png`: Father Miguel, adult Filipino male priest, calm welcoming gentle smile and distinct slightly narrow face, neatly combed short black hair, dark charcoal clerical shirt with very clearly visible white clerical collar at throat, small silver cross pendant necklace, dark trousers and polished black formal shoes
- `npc_libuacan.png`: Mang Isko, middle-aged Filipino male community worker, friendly hardworking broad smile and subtle laugh lines, traditional woven straw salakot hat with textured radial weave and shaded layered wide brim, short dark hair beneath, forest green shirt, brown work vest with dimensional pockets, crossbody utility bag and strap, dark charcoal trousers and sturdy brown work boots


## Integration files

- `lib/avatar_art.dart`: replaces the obsolete NPC paint rig with the shared `NpcCharacter` image widget; retains the player avatar and wardrobe renderer.
- `lib/station_art.dart`: composes the existing scenery and NPC artwork as separate layers with contained proportions and space for the host-name banner.
- `lib/station_tutorial.dart`: uses the same NPC images in dialogue panels.
- `lib/challenge_screens.dart` and `lib/guide_screens.dart`: use the scene composition in game scenes and map cards.
- `src/components/NpcCharacter.tsx`: shares the five source images with Vite, including asset hashing for production.
- `src/components/StationScene.tsx`: displays the station host in scene artwork.
- `src/components/StationNode.tsx`, `src/components/StationTutorial.tsx`, `src/pages/Station.tsx`, and `src/pages/Level.tsx`: replace simple host avatars with the shared artwork.
- `test/character_consistency_test.dart`: captures the five portraits, ten full/compact scenes and five dialogue panels; checks that portraits stay inside their panels and clear of host names.

## Validation

Passed: React production build, TypeScript check, React student create/save/re-entry UI regression, Flutter web production build, Dart analysis of changed files, and all three station rendering tests.

Visual captures are saved to `build/review/station-hosts.png`, `build/review/station-environments.png`, and `build/review/station-dialogue.png`. The test harness substitutes fonts in some text; these are review captures, not new game assets.

The production builds retain non-blocking warnings for the existing Vite JavaScript chunk size and `flutter_tts` WebAssembly dry-run compatibility. The normal Flutter JavaScript web build succeeds.

NPC names, dialogue, station backgrounds, questions, player artwork/customization and gameplay data were not edited. Restart the Flutter debug session to load the newly added assets.
