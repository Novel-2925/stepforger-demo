import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:stepforger/avatar_art.dart';
import 'package:stepforger/game_controller.dart';
import 'package:stepforger/game_data.dart';
import 'package:stepforger/challenges.dart';
import 'package:stepforger/challenge_screens.dart';
import 'package:stepforger/localization.dart';
import 'package:stepforger/read_aloud.dart';
import 'package:stepforger/station_tutorial.dart';
import 'package:stepforger/wardrobe_screen.dart';
import 'package:stepforger/guide_screens.dart';
import 'package:stepforger/game_scope.dart';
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
  tearDown(() => appLocale.value = 'en');
  for (final gender in ['male', 'female']) {
    testWidgets(
      '$gender six category filters, left preview, Buy and Equip, and Tagalog update',
      (tester) async {
        tester.view.physicalSize = const Size(800, 400);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);
        final game = MemoryGame()
          ..playerName = 'School'
          ..gender = gender;
        await tester.pumpWidget(MaterialApp(home: WardrobeScreen(game: game)));
        await tester.pumpAndSettle();
        for (final entry in {
          'Hats': 'hat',
          'Faces': 'face',
          'Shirts': 'shirt',
          'Pants': 'pants',
          'Hair': 'hair',
          'Shoes': 'shoes',
        }.entries) {
          await tester.ensureVisible(find.text(entry.key));
          await tester.tap(find.text(entry.key));
          await tester.pumpAndSettle();
          final previews = tester
              .widgetList<AvatarArt>(find.byType(AvatarArt))
              .toList();
          expect(previews.length, greaterThan(1));
          expect(
            previews.every(
              (a) => a.gender == gender && a.avatarId == game.avatarId,
            ),
            isTrue,
          );
          expect(
            tester.getTopLeft(find.byType(AvatarArt).first).dx,
            lessThan(200),
          );
          final tiles = find
              .byType(InkWell)
              .evaluate()
              .where((e) => e.widget.key.toString().contains('preview-'));
          expect(
            tiles.every(
              (e) =>
                  (e.widget.key as ValueKey<String>).value.startsWith(
                    'preview-${entry.value}-',
                  ) ||
                  shopItems
                      .where((i) => i.slot == entry.value)
                      .any(
                        (i) =>
                            (e.widget.key as ValueKey<String>).value ==
                            'preview-${i.id}',
                      ),
            ),
            true,
          );
        }
        await tester.tap(find.text('Hair'));
        await tester.pumpAndSettle();
        final preview = find.byKey(
          const ValueKey('preview-hair-chestnut-crop'),
        );
        await tester.ensureVisible(preview);
        await tester.tap(preview);
        await tester.pumpAndSettle();
        expect(game.equipped['hair'], 'hair-auto');
        expect(
          tester
              .widget<AvatarArt>(find.byType(AvatarArt).first)
              .equipped['hair'],
          'hair-chestnut-crop',
        );
        final action = find.byKey(const ValueKey('action-hair-chestnut-crop'));
        await tester.ensureVisible(action);
        await tester.tap(action);
        await tester.pumpAndSettle();
        expect(game.coins, 220);
        expect(game.owned.contains('hair-chestnut-crop'), true);
        await tester.tap(action);
        await tester.pumpAndSettle();
        expect(game.equipped['hair'], 'hair-chestnut-crop');
        expect(game.coins, 220);
        game.setLanguage('fil');
        await tester.pumpAndSettle();
        expect(find.text('Buhok'), findsOneWidget);
        expect(find.text('School'), findsOneWidget);
        expect(tester.takeException(), isNull);
        await tester.pumpWidget(const SizedBox());
        game.dispose();
      },
    );
  }
  testWidgets('home menu and language/speech toolbar fit a landscape phone', (
    tester,
  ) async {
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final game = MemoryGame();
    for (final size in [
      const Size(640, 360),
      const Size(740, 360),
      const Size(960, 540),
      const Size(1440, 900),
    ]) {
      tester.view.physicalSize = size;
      await tester.pumpWidget(
        GameScope(
          game: game,
          child: MaterialApp(home: GuideHomeScreen(game: game)),
        ),
      );
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      expect(find.byTooltip('Read Aloud'), findsOneWidget);
      expect(find.text('HOST'), findsNothing);
      expect(find.text('JOIN'), findsNothing);
      expect(find.text('300'), findsOneWidget);
      expect(find.text('50/50'), findsOneWidget);
      game.coins = 240;
      game.energy = 44;
      game.progress['home:easy:100'] = 3;
      game.changed();
      await tester.pumpAndSettle();
      expect(find.text('240'), findsOneWidget);
      expect(find.text('44/50'), findsOneWidget);
      expect(find.text('3'), findsOneWidget);
      game.coins = 300;
      game.energy = 50;
      game.progress.clear();
      game.changed();
      await tester.pumpAndSettle();
      await tester.tap(find.byTooltip('Help'));
      await tester.pumpAndSettle();
      expect(find.text('How to play'), findsOneWidget);
      game.setLanguage('fil');
      await tester.pumpAndSettle();
      expect(find.text('Paano maglaro'), findsOneWidget);
      game.setLanguage('en');
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.text('Close'));
      await tester.tap(find.text('Close'));
      await tester.pumpAndSettle();
      final play = find.byWidgetPredicate(
        (w) => w is StepButton && w.label == 'Play',
      );
      final shop = find.byWidgetPredicate(
        (w) => w is StepButton && w.label == 'Shop',
      );
      final settings = find.byWidgetPredicate(
        (w) => w is StepButton && w.label == 'Settings',
      );
      final boxes = [play, shop, settings].map(tester.getRect).toList();
      expect(boxes[0].left, closeTo(boxes[1].left, .01));
      expect(boxes[1].left, closeTo(boxes[2].left, .01));
      expect(boxes[0].height, closeTo(boxes[1].height, .01));
      expect(boxes[1].height, closeTo(boxes[2].height, .01));
      expect(
        boxes[1].top - boxes[0].bottom,
        closeTo(boxes[2].top - boxes[1].bottom, .01),
      );
      expect(boxes.last.bottom, lessThanOrEqualTo(size.height));
      expect(
        tester.getCenter(find.byType(AvatarView).last).dx,
        lessThan(boxes.first.left),
      );
      await tester.tap(play);
      await tester.pumpAndSettle();
      expect(find.byType(GuideMapScreen), findsOneWidget);
      Navigator.of(tester.element(find.byType(GuideMapScreen))).pop();
      await tester.pumpAndSettle();
      await tester.tap(shop);
      await tester.pumpAndSettle();
      expect(find.byType(WardrobeScreen), findsOneWidget);
      Navigator.of(tester.element(find.byType(WardrobeScreen))).pop();
      await tester.pumpAndSettle();
      await tester.tap(settings);
      await tester.pumpAndSettle();
      expect(find.byType(SettingsScreen), findsOneWidget);
      Navigator.of(tester.element(find.byType(SettingsScreen))).pop();
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
    }
    await tester.pumpWidget(const SizedBox());
    game.dispose();
  });
  test('purchases cannot overspend or equip an unowned item', () {
    final game = MemoryGame()..coins = 0;
    final shoes = itemById('shoes-ocean-boots');
    expect(game.buy(shoes), false);
    game.equip(shoes);
    expect(game.equipped['shoes'], 'shoes-white');
    expect(game.coins, 0);
    game.dispose();
  });
  testWidgets(
    'source lesson and question remain intact while controls switch languages',
    (tester) async {
      tester.view.physicalSize = const Size(800, 500);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final game = MemoryGame()..guideCompleted = true;
      await tester.pumpWidget(
        MaterialApp(
          home: ChallengeScreen(
            game: game,
            station: stations[1],
            mode: GameMode.easy,
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Organizing the Class Contribution'), findsOneWidget);
      game.setLanguage('fil');
      await tester.pumpAndSettle();
      expect(find.text('Pag-aayos ng Ambag ng Klase'), findsOneWidget);
      await tester.ensureVisible(find.text('MAGPATULOY SA MGA TANONG'));
      await tester.tap(find.text('MAGPATULOY SA MGA TANONG'));
      await tester.pumpAndSettle();
      final a = game.attempts[challengeKey('school', GameMode.easy)]!,
          q = (a['questions'] as List).first;
      expect(find.text(q['fil'] as String), findsOneWidget);
      game.setLanguage('en');
      await tester.pumpAndSettle();
      expect(find.text(q['en'] as String), findsOneWidget);
      expect(
        game.attempts[challengeKey('school', GameMode.easy)]!['id'],
        a['id'],
      );
      await tester.pumpWidget(const SizedBox());
      game.dispose();
    },
  );
  testWidgets(
    'real TTS channel receives language, speak, pause, replay and stop',
    (tester) async {
      final calls = <MethodCall>[];
      const channel = MethodChannel('flutter_tts');
      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
          .setMockMethodCallHandler(channel, (call) async {
            calls.add(call);
            return call.method == 'isLanguageAvailable' ? true : 1;
          });
      addTearDown(
        () => TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
            .setMockMethodCallHandler(channel, null),
      );
      final game = MemoryGame();
      Widget screen(String text) => MaterialApp(
        home: Scaffold(
          body: ReadAloud(game: game, text: text),
        ),
      );
      await tester.pumpWidget(screen('Hello, learner'));
      await tester.tap(find.text('Read Aloud'));
      await tester.pumpAndSettle();
      expect(
        calls.any((c) => c.method == 'setLanguage' && c.arguments == 'en-US'),
        true,
      );
      expect(calls.any((c) => c.method == 'speak'), true);
      expect(
        calls.any((c) => c.method == 'setSpeechRate' && c.arguments == .55),
        true,
      );
      expect(
        calls.any((c) => c.method == 'setPitch' && c.arguments == 1.0),
        true,
      );
      await tester.tap(find.byTooltip('Pause'));
      await tester.pumpAndSettle();
      expect(calls.any((c) => c.method == 'pause'), true);
      await tester.tap(find.text('Resume'));
      await tester.pumpAndSettle();
      game.setLanguage('fil');
      await tester.pumpWidget(screen('Kumusta, mag-aaral'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Basahin'));
      await tester.pumpAndSettle();
      expect(
        calls.any((c) => c.method == 'setLanguage' && c.arguments == 'fil-PH'),
        true,
      );
      await tester.tap(find.byTooltip('Ulitin'));
      await tester.pumpAndSettle();
      expect(calls.where((c) => c.method == 'speak').length, 4);
      await tester.pumpWidget(const SizedBox());
      await tester.pumpAndSettle();
      expect(calls.last.method, 'stop');
      game.dispose();
    },
  );
}
