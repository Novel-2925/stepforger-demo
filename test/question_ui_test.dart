import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:stepforger/challenges.dart';
import 'package:stepforger/challenge_screens.dart';
import 'package:stepforger/game_choice_button.dart';
import 'package:stepforger/game_controller.dart';
import 'package:stepforger/game_data.dart';
import 'package:stepforger/station_tutorial.dart';
import 'package:stepforger/ui.dart';
import 'package:stepforger/read_aloud.dart';

class MemoryGame extends GameController {
  @override
  void changed() => notifyListeners();
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUp(() => SharedPreferences.setMockInitialValues({}));
  setUpAll(() async {
    await QuestionBank.load();
    await Tutorials.load();
    for (final family in ['Poppins', 'Roboto']) {
      await (FontLoader(
        family,
      )..addFont(rootBundle.load('assets/fonts/Poppins-Regular.ttf'))).load();
    }
  });
  testWidgets(
    'speech uses fallback voice without translating the spoken text and stops on language change',
    (tester) async {
      final calls = <MethodCall>[];
      const channel = MethodChannel('flutter_tts');
      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
          .setMockMethodCallHandler(channel, (call) async {
            calls.add(call);
            if (call.method == 'isLanguageAvailable') return false;
            if (call.method == 'getVoices') {
              return [
                {'name': 'Fallback', 'locale': 'en-US'},
              ];
            }
            return 1;
          });
      addTearDown(
        () => TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
            .setMockMethodCallHandler(channel, null),
      );
      final game = MemoryGame()..language = 'fil';
      const text = 'Ano ang kailangan nating hanapin sa problemang ito?';
      Widget screen() => MaterialApp(
        home: Scaffold(
          body: ReadAloud(game: game, text: text),
        ),
      );
      await tester.pumpWidget(screen());
      await tester.tap(find.text('Basahin'));
      await tester.pumpAndSettle();
      expect(calls.any((c) => c.method == 'setVoice'), isTrue);
      expect(
        calls.where((c) => c.method == 'speak').single.arguments.toString(),
        contains(text),
      );
      final stops = calls.where((c) => c.method == 'stop').length;
      game.language = 'en';
      await tester.pumpWidget(screen());
      await tester.pumpAndSettle();
      expect(calls.where((c) => c.method == 'stop').length, greaterThan(stops));
      await tester.pumpWidget(const SizedBox());
      game.dispose();
    },
  );
  for (final width in [390.0, 1280.0]) {
    testWidgets(
      'question buttons, hint and live translation preserve selection at width $width',
      (tester) async {
        tester.view.physicalSize = Size(width, 1100);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);
        final game = MemoryGame()..guideCompleted = true;
        final bank = QuestionBank.data['home']['easy'] as List;
        final q = bank[11] as Map;
        final attempt = {
          'id': 'ui-review',
          'stationId': 'home',
          'mode': 'easy',
          'questions': [q, ...bank.take(4)],
          'answers': <dynamic>[],
          'finished': false,
          'startedAt': 1,
        };
        final key = challengeKey('home', GameMode.easy);
        game.attempts[key] = attempt;
        final boundary = GlobalKey();
        await tester.pumpWidget(
          MaterialApp(
            theme: ThemeData(fontFamily: 'Poppins'),
            home: RepaintBoundary(
              key: boundary,
              child: ChallengeScreen(
                game: game,
                station: stations.first,
                mode: GameMode.easy,
                resume: true,
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();
        final proceed = find.byWidgetPredicate(
          (w) => w is StepButton && w.label == 'Continue to questions',
        );
        await tester.ensureVisible(proceed);
        await tester.tap(proceed);
        await tester.pumpAndSettle();
        final choices = find.byType(GameChoiceButton);
        expect(choices, findsNWidgets(4));
        final rects = List.generate(4, (i) => tester.getRect(choices.at(i)));
        expect(rects[0].top, rects[1].top);
        expect(rects[2].top, rects[3].top);
        expect(rects[0].width, closeTo(rects[3].width, .01));
        expect(rects[0].height, rects[3].height);
        final hint = find.byWidgetPredicate(
          (w) => w is StepButton && w.label == 'Hint',
        );
        expect(find.text("Forge's Hint"), findsNothing);
        final hintRect = tester.getRect(hint),
            questionRect = tester.getRect(find.text(q['en'].toString()));
        expect(questionRect.overlaps(hintRect), isFalse);
        if (width > 1000) {
          expect(hintRect.left, greaterThan(questionRect.right));
        }
        await tester.ensureVisible(choices.at(q['answer'] as int));
        await tester.tap(choices.at(q['answer'] as int));
        await tester.pumpAndSettle();
        expect((game.attempts[key]!['answers'] as List), isEmpty);
        await tester.ensureVisible(hint);
        await tester.tap(hint);
        await tester.pumpAndSettle();
        final coins = game.coins;
        for (final language in ['en', 'fil', 'en']) {
          game.setLanguage(language);
          await tester.pumpAndSettle();
          expect(
            find.text(q[language == 'fil' ? 'fil' : 'en'].toString()),
            findsOneWidget,
          );
          expect(
            tester
                .widget<GameChoiceButton>(choices.at(q['answer'] as int))
                .selected,
            isTrue,
          );
          expect(game.coins, coins);
          expect(game.attempts[key]!['id'], 'ui-review');
          expect((game.attempts[key]!['answers'] as List), isEmpty);
          final hintText = QuestionBank.hint(q, language == 'fil');
          expect(find.text(hintText), findsOneWidget);
          final box = tester.getRect(find.text(hintText));
          final firstChoice = tester.getRect(choices.first);
          expect(box.bottom, lessThan(firstChoice.top));
          await tester.runAsync(() async {
            final image =
                await (boundary.currentContext!.findRenderObject()
                        as RenderRepaintBoundary)
                    .toImage();
            final bytes = await image.toByteData(
              format: ui.ImageByteFormat.png,
            );
            final file = File(
              'build/review/question-${width.toInt()}-$language.png',
            );
            await file.parent.create(recursive: true);
            await file.writeAsBytes(bytes!.buffer.asUint8List());
            image.dispose();
          });
        }
        await tester.ensureVisible(find.byTooltip('Hide hint'));
        await tester.tap(find.byTooltip('Hide hint'));
        await tester.pumpAndSettle();
        expect(find.text(QuestionBank.hint(q, false)), findsNothing);
        final submit = find.byWidgetPredicate(
          (w) => w is StepButton && w.label == 'Submit answer',
        );
        await tester.ensureVisible(submit);
        await tester.tap(submit);
        await tester.pumpAndSettle();
        expect((game.attempts[key]!['answers'] as List), hasLength(1));
        expect(
          (game.attempts[key]!['answers'] as List).first['correct'],
          isTrue,
        );
        expect(tester.takeException(), isNull);
        await tester.pumpWidget(const SizedBox());
        game.dispose();
      },
    );
  }
}
