Teacher Portal (retained backend reference)
===========================================

The application now shows student access only. Teacher buttons and teacher route navigation have been removed from the active UI. The account tables, APIs, and standalone teacher source files are retained to preserve existing data; the descriptions below document that retained implementation.

Start the shared SQLite API before using either client:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-api.ps1
```

The script starts a hidden local Node process and checks `/api/health`. Logs are in `build/server-logs/`. Alternatively keep `npm run server` running in a second terminal. Node 22.5+ is required. Flutter web uses `http://localhost:3001`; for a phone use `flutter run --dart-define=STEPFORGER_API=http://YOUR_PC_LAN_IP:3001`. For hosted HTTPS deployments, configure an HTTPS API address using the same define. The API must remain running to log in and save progress.

Teachers register their own username/password/confirmation from the landing page. Passwords use scrypt with unique random salts; the database stores session-token hashes. No default teacher is created. Teacher list, summary, details, and recovery-code APIs require a valid teacher session. Sessions expire after 30 days; logout revokes them. Both Flutter and React dashboards load on entry and refresh every 15 seconds, with manual refresh, search, sorting and student details.

Database migration
------------------

Startup automatically applies an additive SQLite migration (`user_version = 2`). `students` gains `display_name`, `access_hash`, and `last_activity`; `attempt_history` stores each verified attempt by student ID and attempt ID. Existing row IDs, original names, JSON progress, coins, inventory and customization remain intact. No tables or profiles are deleted. Back up the SQLite database before deploying upgrades as usual.

The old system identified students by name alone. The updated clients retain an ID and a private profile credential on their device. Logging out clears the active session but retains the saved-profile chooser. New students with the same display name can use **Create a separate student profile** and receive distinct `SF-<id>` identifiers. Opening or refreshing a menu does not award resources or create another record.

Existing profiles from before this upgrade have no device credential. A teacher opens that student's details, selects **Create profile access code**, and privately supplies the code to that student. On the student screen, enter the existing name and expand **Restore a profile on a new device**, paste the code, then START. The existing profile is loaded without resetting progress. This also supports transferring a profile to another device. Issuing a new code replaces old device credentials; treat the code like a password. Name-only requests cannot read or write an existing student's data.

Progress definitions
--------------------

- Completion: at least 3/5 best stars in a station difficulty; 15 possible difficulties overall. Average progress is the mean of student completion percentages.
- Total stars: the sum of saved best stars across the 15 station difficulties, not an invented lifetime total.
- Active: a saved gameplay attempt within the last 7 days. Profile creation, shopping and passive energy regeneration do not make a student active.
- Questions/correct/incorrect: verified answers from retained attempts and attempts saved since migration, including retries. Old versions retained only the latest attempt per difficulty, so overwritten historical attempts cannot be reconstructed; the details screen explicitly explains this limitation.
- Existing legacy numbered-level entries remain in stored progress. They are not counted as mastery of the new five-question difficulties.

Main implementation files: `lib/teacher_api.dart`, `lib/teacher_portal.dart`, `lib/student_screens.dart`, `lib/game_controller.dart`, `src/pages/TeacherAuth.tsx`, `src/pages/TeacherDashboard.tsx`, `src/lib/api.ts`, and `server/index.mjs`.
