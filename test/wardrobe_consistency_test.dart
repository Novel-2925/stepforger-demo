import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:stepforger/avatar_art.dart';
import 'package:stepforger/game_controller.dart';
import 'package:stepforger/game_data.dart';
import 'package:stepforger/wardrobe_screen.dart';

class _LocalGame extends GameController {
  @override
  void changed() => notifyListeners();
}

void main() {
  for (final gender in ['male', 'female']) {
    testWidgets('$gender can preview, buy and equip all six categories', (
      tester,
    ) async {
      tester.view.physicalSize = const Size(1000, 700);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final game = _LocalGame()
        ..gender = gender
        ..avatarId = 'green'
        ..coins = 100000;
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
        final chip = find.widgetWithText(ChoiceChip, entry.key);
        await tester.ensureVisible(chip);
        await tester.tap(chip);
        await tester.pumpAndSettle();
        final item = shopItems.firstWhere(
          (i) => i.slot == entry.value && i.id != defaultEquipped[entry.value],
        );
        final before = Map<String, String>.from(game.equipped);
        final preview = find.byKey(ValueKey('preview-${item.id}'));
        await tester.ensureVisible(preview);
        await tester.pumpAndSettle();
        await tester.tap(preview);
        await tester.pumpAndSettle();
        expect(game.equipped, before, reason: 'Preview must not equip an item');
        final shown = tester.widget<AvatarArt>(find.byType(AvatarArt).first);
        expect(shown.gender, gender);
        expect(shown.avatarId, 'green');
        expect(shown.equipped, {...before, item.slot: item.id});
        final action = find.byKey(ValueKey('action-${item.id}'));
        await tester.ensureVisible(action);
        await tester.pumpAndSettle();
        await tester.tap(action);
        await tester.pumpAndSettle();
        expect(game.owned, contains(item.id));
        expect(game.equipped, before);
        await tester.tap(action);
        await tester.pumpAndSettle();
        expect(game.equipped[item.slot], item.id);
        for (final avatar in tester.widgetList<AvatarArt>(
          find.byType(AvatarArt),
        )) {
          expect(avatar.gender, gender);
          expect(avatar.avatarId, 'green');
          for (final other in before.keys.where((s) => s != item.slot)) {
            expect(avatar.equipped[other], game.equipped[other]);
          }
        }
      }
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
      game.dispose();
    });
  }
}
