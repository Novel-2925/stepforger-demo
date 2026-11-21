import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:stepforger/challenges.dart';
import 'package:stepforger/challenge_screens.dart';
import 'package:stepforger/game_controller.dart';
import 'package:stepforger/game_data.dart';
import 'package:stepforger/localization.dart';
import 'package:stepforger/read_aloud.dart';
import 'package:stepforger/station_tutorial.dart';
import 'package:stepforger/ui.dart';
import 'package:stepforger/story_dialogue.dart';

class LayoutGame extends GameController {
  @override
  void changed() => notifyListeners();
}

void main() {
  setUpAll(() async {
    await QuestionBank.load();
    await Tutorials.load();
  });
  for (final size in [
    const Size(320, 700),
    const Size(640, 360),
    const Size(1280, 800),
  ]) {
    testWidgets('lesson content and controls stay inside one panel at $size', (
      tester,
    ) async {
      tester.view.physicalSize = size;
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final game = LayoutGame();
      for (final station in stations) {
        for (final language in ['en', 'fil']) {
          game.storySeen = [];
          game.language = language;
          appLocale.value = language;
          await tester.pumpWidget(
            MaterialApp(
              home: ChallengeScreen(
                key: UniqueKey(),
                game: game,
                station: station,
                mode: GameMode.easy,
              ),
            ),
          );
          await tester.pumpAndSettle();
          final panel = find.byType(StoryDialogue);
          expect(panel, findsOneWidget);
          final text =
              Tutorials
                      .scenes['${station.id}:mode:easy']['turns'][0][language ==
                          'fil'
                      ? 'fil'
                      : 'en']
                  as String;
          final panelRect = tester.getRect(panel);
          final textRect = tester.getRect(find.text(text));
          expect(textRect.left, greaterThan(panelRect.left));
          expect(textRect.right, lessThan(panelRect.right));
          expect(textRect.top, greaterThan(panelRect.top));
          expect(textRect.bottom, lessThan(panelRect.bottom));
          final audio = find.byType(ReadAloud);
          await tester.ensureVisible(audio);
          await tester.pumpAndSettle();
          final play = find.descendant(
            of: audio,
            matching: find.byType(OutlinedButton),
          );
          final pause = find.byTooltip(language == 'fil' ? 'I-pause' : 'Pause');
          final replay = find.byTooltip(
            language == 'fil' ? 'Ulitin' : 'Replay',
          );
          for (final control in [play, pause, replay]) {
            final rect = tester.getRect(control);
            expect(rect.left, greaterThanOrEqualTo(panelRect.left));
            expect(rect.right, lessThanOrEqualTo(panelRect.right));
          }
          if (size.width > 320) {
            expect(
              tester.getCenter(play).dy,
              closeTo(tester.getCenter(pause).dy, 1),
            );
            expect(
              tester.getCenter(pause).dy,
              closeTo(tester.getCenter(replay).dy, 1),
            );
          }
          final proceed = find.byWidgetPredicate(
            (w) =>
                w is StepButton &&
                (w.label == 'Continue to questions' ||
                    w.label == 'Magpatuloy sa mga tanong'),
          );
          expect(
            tester.getRect(proceed).top,
            greaterThan(tester.getRect(audio).bottom),
          );
          await tester.ensureVisible(proceed);
          await tester.tap(proceed);
          await tester.pumpAndSettle();
          expect(find.byType(StationTutorial), findsNothing);
          expect(tester.takeException(), isNull);
        }
      }
      await tester.pumpWidget(const SizedBox());
      game.dispose();
      appLocale.value = 'en';
    });
    testWidgets(
      'difficulty cards keep locks, score alignment and navigation at $size',
      (tester) async {
        tester.view.physicalSize = size;
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);
        appLocale.value = 'en';
        final game = LayoutGame()..storySeen = ['home:intro'];
        await tester.pumpWidget(
          MaterialApp(
            home: DifficultyScreen(game: game, station: stations.first),
          ),
        );
        await tester.pumpAndSettle();
        final easy = find.text('Easy'), medium = find.text('Medium');
        expect(find.byIcon(Icons.lock_rounded), findsNWidgets(2));
        expect(
          tester.getRect(easy).left,
          closeTo(tester.getRect(medium).left, 1),
        );
        final initialEnergy = game.energy;
        await tester.ensureVisible(medium);
        await tester.tap(medium);
        await tester.pumpAndSettle();
        expect(find.byType(ChallengeScreen), findsNothing);
        expect(game.energy, initialEnergy);
        game.progress[challengeKey('home', GameMode.easy)] = 3;
        game.changed();
        await tester.pumpAndSettle();
        expect(find.byIcon(Icons.lock_rounded), findsOneWidget);
        expect(find.text('3/5'), findsOneWidget);
        await tester.ensureVisible(medium);
        await tester.tap(medium);
        await tester.pumpAndSettle();
        expect(find.byType(StationTutorial), findsOneWidget);
        expect(game.energy, initialEnergy - 6);
        expect(tester.takeException(), isNull);
        await tester.pumpWidget(const SizedBox());
        game.dispose();
      },
    );
  }
}
