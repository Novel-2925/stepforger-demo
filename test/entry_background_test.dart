import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:stepforger/game_controller.dart';
import 'package:stepforger/game_scope.dart';
import 'package:stepforger/localization.dart';
import 'package:stepforger/student_screens.dart';
import 'package:stepforger/ui.dart';

class EntryGame extends GameController {
  String? createdName, createdGender;
  @override
  Future<bool> enter(String name) async => false;
  @override
  Future<void> create(
    String name,
    String selectedGender,
    String selectedAvatar,
  ) async {
    createdName = name;
    createdGender = selectedGender;
  }
}

void main() {
  for (final size in [
    const Size(360, 740),
    const Size(640, 360),
    const Size(740, 360),
    const Size(960, 540),
    const Size(1440, 900),
  ]) {
    testWidgets('existing entry flow uses dashboard scenery at $size', (
      tester,
    ) async {
      tester.view.physicalSize = size;
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      appLocale.value = 'en';
      final game = EntryGame();
      await tester.pumpWidget(
        GameScope(
          game: game,
          child: MaterialApp(home: WelcomeScreen(game: game)),
        ),
      );
      await tester.pumpAndSettle();
      final background = find.byWidgetPredicate(
        (w) =>
            w is Image &&
            w.image is AssetImage &&
            (w.image as AssetImage).assetName ==
                'assets/graphics/village_background.png',
      );
      expect(background, findsOneWidget);
      expect(tester.widget<Image>(background).fit, BoxFit.cover);
      final logo = find.byType(StepForgeLogo);
      expect(tester.widget<StepForgeLogo>(logo).showMark, false);
      expect(
        find.descendant(of: logo, matching: find.byType(Transform)),
        findsNothing,
      );
      expect(tester.getSize(logo).height, 72);
      expect(find.text('STEPFORGER'), findsOneWidget);
      expect(find.text('TEACHER'), findsNothing);
      await tester.ensureVisible(find.text('STUDENT'));
      await tester.tap(find.text('STUDENT'));
      await tester.pumpAndSettle();
      expect(find.byType(OnboardingScreen), findsOneWidget);
      expect(background, findsOneWidget);
      expect(find.text('Choose Your Character'), findsOneWidget);
      expect(
        find.descendant(
          of: find.byType(OnboardingScreen),
          matching: find.byType(Card),
        ),
        findsNothing,
      );
      expect(
        find.descendant(
          of: find.byType(OnboardingScreen),
          matching: find.byType(BackdropFilter),
        ),
        findsNothing,
      );
      await tester.ensureVisible(find.text('Female'));
      await tester.tap(find.text('Female'));
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.text('Male'));
      await tester.tap(find.text('Male'));
      await tester.ensureVisible(find.byType(TextField));
      await tester.enterText(find.byType(TextField), 'Learner');
      await tester.ensureVisible(find.text('START'));
      await tester.tap(find.text('START'));
      await tester.pumpAndSettle();
      expect(game.createdName, 'Learner');
      expect(game.createdGender, 'male');
      expect(find.byType(WelcomeScreen), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
      game.dispose();
    });
  }
}
