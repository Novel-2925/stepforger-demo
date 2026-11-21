import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:stepforger/challenges.dart';
import 'package:stepforger/challenge_screens.dart';
import 'package:stepforger/game_controller.dart';
import 'package:stepforger/game_data.dart';
import 'package:stepforger/station_tutorial.dart';

class TestGame extends GameController {
  @override
  void changed() => notifyListeners();
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    await QuestionBank.load();
    await Tutorials.load();
  });
  test('all banks contain 100 unique bilingual questions and retries avoid previous set', () {
    for (final station in stations) {
      for (final mode in GameMode.values) {
        final bank = QuestionBank.data[station.id][mode.name] as List;
        expect(bank.length, 100);
        expect(bank.map((q) => q['en']).toSet().length, 100);
        expect(bank.map((q) => q['fil']).toSet().length, 100);
        final first = QuestionBank.attempt(station.id, mode);
        final retry = QuestionBank.attempt(station.id, mode, first);
        final ids = (first['questions'] as List).map((q) => q['id']).toSet();
        expect(ids.length, 5);
        expect(
          (retry['questions'] as List).any((q) => ids.contains(q['id'])),
          false,
        );
      }
    }
  });
  test('unlock thresholds are local to each station; best scores survive failed retries', () {
    final game = TestGame();
    for (final station in stations) {
      for (var score = 0; score <= 5; score++) {
        final p = {
          challengeKey(station.id, GameMode.easy): score,
          challengeKey(station.id, GameMode.normal): score,
        };
        expect(difficultyUnlocked(p, station.id, GameMode.easy), true);
        expect(difficultyUnlocked(p, station.id, GameMode.normal), score >= 3);
        expect(difficultyUnlocked(p, station.id, GameMode.hard), score >= 3);
        expect(
          difficultyUnlocked(
            p,
            stations.firstWhere((s) => s.id != station.id).id,
            GameMode.normal,
          ),
          false,
        );
      }
      for (final score in [5, 0]) {
        final a = QuestionBank.attempt(station.id, GameMode.easy);
        a['answers'] = (a['questions'] as List)
            .asMap()
            .entries
            .map(
              (e) => {
                'questionId': e.value['id'],
                'selected': e.key < score
                    ? e.value['answer']
                    : ((e.value['answer'] as int) + 1) % 4,
                'correct': e.key < score,
              },
            )
            .toList();
        a['finished'] = true;
        game.saveAttempt(a);
      }
      expect(game.progress[challengeKey(station.id, GameMode.easy)], 5);
    }
    game.dispose();
  });
  for (final station in stations) {
    testWidgets(
      '${station.id}: Filipino cards resume on a small landscape phone without energy',
      (tester) async {
        tester.view.physicalSize = const Size(740, 360);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);
        final game = TestGame()
          ..language = 'fil'
          ..energy = 0;
        final saved = QuestionBank.attempt(station.id, GameMode.easy);
        final q = (saved['questions'] as List).first;
        saved['answers'] = [
          {'questionId': q['id'], 'selected': q['answer'], 'correct': true},
        ];
        game.saveAttempt(saved);
        await tester.pumpWidget(
          MaterialApp(
            home: DifficultyScreen(game: game, station: station),
          ),
        );
        await tester.pumpAndSettle();
        await tester.ensureVisible(find.text('Madali'));
        await tester.tap(find.text('Madali'));
        await tester.pumpAndSettle();
        expect(find.text('Tanong 2/5     ★ 1/5'), findsOneWidget);
        expect(game.energy, 0);
        expect(tester.takeException(), isNull);
        await tester.pumpWidget(const SizedBox());
        game.dispose();
      },
    );
    for (final mode in GameMode.values) {
      for (final target in [0, 2, 3, 5]) {
        testWidgets(
          '${station.id}/${mode.name}: five questions, $target stars, landscape',
          (tester) async {
            tester.view.physicalSize = const Size(960, 540);
            tester.view.devicePixelRatio = 1;
            addTearDown(tester.view.resetPhysicalSize);
            addTearDown(tester.view.resetDevicePixelRatio);
            final game = TestGame();
            if (mode != GameMode.easy) {
              game.progress[challengeKey(
                    station.id,
                    GameMode.values[mode.index - 1],
                  )] =
                  3;
            }
            await tester.pumpWidget(
              MaterialApp(
                home: ChallengeScreen(game: game, station: station, mode: mode),
              ),
            );
            await tester.pumpAndSettle();
            final key = challengeKey(station.id, mode);
            expect(find.text('CONTINUE TO QUESTIONS'), findsOneWidget);
            await tester.ensureVisible(find.text('CONTINUE TO QUESTIONS'));
            await tester.tap(find.text('CONTINUE TO QUESTIONS'));
            await tester.pumpAndSettle();
            for (var i = 0; i < 5; i++) {
              final q = (game.attempts[key]!['questions'] as List)[i];
              final correct = q['answer'] as int;
              final selected = i < target ? correct : (correct + 1) % 4;
              final label = '${'ABCD'[selected]}. ${q['options'][selected]}'
                  .toUpperCase();
              await tester.ensureVisible(find.text(label));
              await tester.tap(find.text(label));
              await tester.pumpAndSettle();
              final next = find.text(i == 4 ? 'SEE RESULTS' : 'NEXT QUESTION');
              await tester.ensureVisible(next);
              await tester.tap(next);
              await tester.pumpAndSettle();
            }
            expect(game.progress[key], target);
            expect(game.attempts[key]!['finished'], true);
            expect((game.attempts[key]!['answers'] as List).length, 5);
            expect(
              find.text('CONTINUE'),
              target >= 3 ? findsOneWidget : findsNothing,
            );
            expect(find.text('RETRY'), findsOneWidget);
            if (target == 2) {
              final oldIds = (game.attempts[key]!['questions'] as List)
                  .map((q) => q['id'])
                  .toSet();
              await tester.ensureVisible(find.text('RETRY'));
              await tester.tap(find.text('RETRY'));
              await tester.pumpAndSettle();
              expect((game.attempts[key]!['answers'] as List).isEmpty, true);
              expect(
                (game.attempts[key]!['questions'] as List).any(
                  (q) => oldIds.contains(q['id']),
                ),
                false,
              );
              expect(game.progress[key], 2);
            }
            if (target == 3 && mode != GameMode.hard) {
              await tester.ensureVisible(find.text('CONTINUE'));
              await tester.tap(find.text('CONTINUE'));
              await tester.pumpAndSettle();
              final nextKey = challengeKey(
                station.id,
                GameMode.values[mode.index + 1],
              );
              expect(game.attempts[nextKey], isNotNull);
              expect(
                (game.attempts[nextKey]!['answers'] as List).isEmpty,
                true,
              );
            }
            expect(tester.takeException(), isNull);
            await tester.pumpWidget(const SizedBox());
            game.dispose();
          },
        );
      }
    }
  }
}
