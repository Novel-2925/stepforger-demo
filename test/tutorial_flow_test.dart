import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:stepforger/challenge_screens.dart';
import 'package:stepforger/challenges.dart';
import 'package:stepforger/forge_guide.dart';
import 'package:stepforger/game_choice_button.dart';
import 'package:stepforger/game_controller.dart';
import 'package:stepforger/game_data.dart';
import 'package:stepforger/localization.dart';
import 'package:stepforger/station_tutorial.dart';
import 'package:stepforger/story_dialogue.dart';
import 'package:stepforger/guide_screens.dart';
import 'package:stepforger/ui.dart';

class MemoryGame extends GameController {
  @override
  void changed() => notifyListeners();
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    await QuestionBank.load();
    await Tutorials.load();
  });
  setUp(() {
    SharedPreferences.setMockInitialValues({});
    appLocale.value = 'en';
  });
  Future<void> tap(WidgetTester tester, String label) async {
    final f = find.byWidgetPredicate(
      (w) => w is StepButton && w.label == label,
    );
    await tester.ensureVisible(f);
    await tester.tap(f);
    await tester.pumpAndSettle();
  }

  for (final fil in [false, true]) {
    testWidgets(
      '${fil ? 'Tagalog' : 'English'} world story leads through Home, mode discussion and real questions',
      (tester) async {
        tester.view.physicalSize = const Size(900, 1000);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);
        final game = MemoryGame()
          ..language = fil ? 'fil' : 'en'
          ..gender = 'female'
          ..playerName = 'Mia';
        appLocale.value = game.language;
        final coins = game.coins;
        await tester.pumpWidget(MaterialApp(home: GuideMapScreen(game: game)));
        await tester.pumpAndSettle();
        for (final sceneId in ['world:intro', 'home:intro']) {
          final turns = Tutorials.scenes[sceneId]['turns'] as List;
          for (var i = 0; i < turns.length; i++) {
            final turn = turns[i] as Map;
            expect(find.text(turn[fil ? 'fil' : 'en']), findsOneWidget);
            expect(game.attempts, isEmpty);
            expect(game.progress, isEmpty);
            expect(game.coins, coins);
            await tap(
              tester,
              i + 1 < turns.length
                  ? (turn['speaker'] == 'student'
                        ? (fil ? 'Sabihin ito' : 'Say this')
                        : (fil ? 'Susunod' : 'Next'))
                  : sceneId == 'world:intro'
                  ? (fil ? 'Pumunta sa Bahay' : 'Visit Home')
                  : (fil ? 'Magpatuloy' : 'Continue'),
            );
          }
          expect(game.storySeen, contains(sceneId));
        }
        final easy = find.text(fil ? 'Madali' : 'Easy');
        await tester.ensureVisible(easy);
        await tester.tap(easy);
        await tester.pumpAndSettle();
        expect(find.byType(ForgeGuide), findsNothing);
        expect(find.byType(StationTutorial), findsOneWidget);
        await tap(
          tester,
          fil ? 'Magpatuloy sa mga tanong' : 'Continue to questions',
        );
        expect(game.storySeen, contains('home:mode:easy'));
        expect(find.byType(GameChoiceButton), findsNWidgets(4));
        final attempt = game.attempts[challengeKey('home', GameMode.easy)]!;
        for (final q in attempt['questions'] as List) {
          final source = (QuestionBank.data['home']['easy'] as List)
              .singleWhere((s) => s['id'] == q['id']);
          expect(q['en'], source['en']);
          expect(q['options'], source['options']);
          expect(q['answer'], source['answer']);
        }
        expect(attempt['answers'], isEmpty);
        expect(game.coins, coins);
        await tester.pumpWidget(const SizedBox());
        game.dispose();
        appLocale.value = 'en';
      },
    );
  }
  for (final station in stations) {
    testWidgets(
      '${station.id} story keeps the turn during language and wardrobe changes; replay is unscored',
      (tester) async {
        final game = MemoryGame()
          ..gender = 'male'
          ..playerName = 'Ben';
        final sceneId = '${station.id}:intro';
        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: StoryGate(
                game: game,
                station: station,
                sceneId: sceneId,
                child: const Text('Modes'),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();
        final turns = Tutorials.scenes[sceneId]['turns'] as List;
        await tap(tester, 'Next');
        game.setLanguage('fil');
        game.equipped['hat'] = 'hat-cap';
        game.changed();
        await tester.pumpAndSettle();
        expect(find.text(turns[1]['fil']), findsOneWidget);
        expect(find.text(turns[0]['fil']), findsNothing);
        for (var i = 1; i < turns.length; i++) {
          await tap(
            tester,
            i + 1 == turns.length
                ? 'Magpatuloy'
                : turns[i]['speaker'] == 'student'
                ? 'Sabihin ito'
                : 'Susunod',
          );
        }
        expect(game.storySeen, contains(sceneId));
        expect(find.text('Modes'), findsOneWidget);
        await tester.tap(find.text('Ulitin ang kuwento'));
        await tester.pumpAndSettle();
        expect(find.text(turns[0]['fil']), findsOneWidget);
        expect(game.progress, isEmpty);
        expect(game.scores, isEmpty);
        expect(game.attempts, isEmpty);
        await tester.pumpWidget(const SizedBox());
        game.dispose();
        appLocale.value = 'en';
      },
    );
  }
  testWidgets('returning student skips viewed discussion and retains attempt', (
    tester,
  ) async {
    final game = MemoryGame()..storySeen = ['home:mode:easy'];
    final key = challengeKey('home', GameMode.easy),
        attempt = QuestionBank.attempt('home', GameMode.easy);
    game.attempts[key] = attempt;
    await tester.pumpWidget(
      MaterialApp(
        home: ChallengeScreen(
          game: game,
          station: stations.first,
          mode: GameMode.easy,
          resume: true,
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.byType(StoryDialogue), findsNothing);
    expect(find.byType(GameChoiceButton), findsNWidgets(4));
    expect(game.attempts[key]!['id'], attempt['id']);
    await tester.pumpWidget(const SizedBox());
    game.dispose();
  });
  testWidgets('worked tutorial stays unscored outside station progression', (
    tester,
  ) async {
    final game = MemoryGame();
    var done = false;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: SingleChildScrollView(
            child: ForgeGuide(
              game: game,
              onComplete: () {
                game.completeGuide();
                done = true;
              },
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    final steps = Tutorials.guide['steps'] as List;
    for (var i = 0; i < steps.length; i++) {
      final step = steps[i] as Map;
      if (step['answer'] != -1) {
        await tap(tester, step['options'][step['answer']]);
      }
      expect(game.attempts, isEmpty);
      expect(game.progress, isEmpty);
      expect(game.storySeen, isEmpty);
      await tap(
        tester,
        i + 1 == steps.length ? 'Continue to questions' : 'Continue',
      );
    }
    expect(done, isTrue);
    expect(game.guideCompleted, isTrue);
    await tester.pumpWidget(const SizedBox());
    game.dispose();
  });
}
