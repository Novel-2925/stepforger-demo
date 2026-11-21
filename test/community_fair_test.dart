import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:stepforger/challenges.dart';
import 'package:stepforger/game_controller.dart';
import 'package:stepforger/game_data.dart';
import 'package:stepforger/forge_guide.dart';
import 'package:stepforger/station_tutorial.dart';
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

  test(
    'all 1500 imported questions remain unique across twenty attempts per mode',
    () {
      final game = MemoryGame();
      final all = <String>{};
      for (final station in stations) {
        for (final mode in GameMode.values) {
          Map<String, dynamic>? previous;
          for (var run = 0; run < 20; run++) {
            final attempt = QuestionBank.attempt(
              station.id,
              mode,
              previous,
              game.answeredQuestionIds,
            );
            expect(attempt['questions'], hasLength(5));
            final questions = attempt['questions'] as List;
            for (final q in questions) {
              expect(all.add(q['id'] as String), isTrue);
              final original =
                  (QuestionBank.data[station.id][mode.name] as List).firstWhere(
                    (o) => o['id'] == q['id'],
                  );
              expect(q['options'], original['options']);
              expect(q['answer'], original['answer']);
            }
            attempt['answers'] = questions
                .asMap()
                .entries
                .map(
                  (e) => {
                    'questionId': e.value['id'],
                    'selected': e.key.isEven
                        ? e.value['answer']
                        : (e.value['answer'] + 1) % 4,
                    'correct': e.key.isEven,
                  },
                )
                .toList();
            attempt['finished'] = true;
            game.saveAttempt(attempt);
            previous = attempt;
          }
          expect(
            QuestionBank.hasUnanswered(
              station.id,
              mode,
              game.answeredQuestionIds,
            ),
            isFalse,
          );
          expect(
            QuestionBank.attempt(
              station.id,
              mode,
              previous,
              game.answeredQuestionIds,
            )['questions'],
            isEmpty,
          );
        }
      }
      expect(all, hasLength(1500));
      expect(game.answeredQuestionIds.toSet(), all);
      game.dispose();
    },
  );

  test('mastery rounds up for every possible set size', () {
    for (var total = 1; total <= 5; total++) {
      for (var correct = 0; correct <= total; correct++) {
        final attempt = {
          'questions': List.filled(total, {}),
          'answers': List.generate(total, (i) => {'correct': i < correct}),
        };
        expect(masteryScore(attempt) >= 3, correct >= masteryRequired(total));
      }
    }
  });

  testWidgets(
    'Forge guide provides feedback before advancing and completes once',
    (tester) async {
      final game = MemoryGame();
      var completed = 0;
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: SingleChildScrollView(
              child: ForgeGuide(game: game, onComplete: () => completed++),
            ),
          ),
        ),
      );
      final steps = Tutorials.guide['steps'] as List;
      for (var i = 0; i < steps.length; i++) {
        final step = steps[i] as Map;
        if (step['answer'] != -1) {
          final options = step['options'] as List;
          final wrong = options[((step['answer'] as int) + 1) % options.length];
          final wrongButton = find.byWidgetPredicate(
            (w) => w is StepButton && w.label == wrong,
          );
          await tester.ensureVisible(wrongButton);
          await tester.tap(wrongButton);
          await tester.pumpAndSettle();
          expect(find.text(step['retry']), findsOneWidget);
          final correctButton = find.byWidgetPredicate(
            (w) => w is StepButton && w.label == options[step['answer'] as int],
          );
          await tester.ensureVisible(correctButton);
          await tester.tap(correctButton);
          await tester.pumpAndSettle();
          expect(find.text(step['feedback']), findsOneWidget);
        }
        final next = find.byWidgetPredicate(
          (w) =>
              w is StepButton &&
              w.label ==
                  (i + 1 == steps.length
                      ? 'Continue to questions'
                      : 'Continue'),
        );
        await tester.ensureVisible(next);
        await tester.tap(next);
        await tester.pumpAndSettle();
      }
      expect(completed, 1);
      expect(tester.takeException(), isNull);
      game.dispose();
    },
  );
}
