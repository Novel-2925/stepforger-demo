import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:stepforger/avatar_art.dart';
import 'package:stepforger/game_controller.dart';
import 'package:stepforger/game_data.dart';
import 'package:stepforger/station_tutorial.dart';
import 'package:stepforger/challenge_screens.dart';
import 'package:stepforger/ui.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    for (final family in ['Poppins', 'Roboto']) {
      await (FontLoader(
        family,
      )..addFont(rootBundle.load('assets/fonts/Poppins-Regular.ttf'))).load();
    }
  });

  for (final gender in ['male', 'female']) {
    testWidgets('$gender portrait survives save and a fresh login', (
      tester,
    ) async {
      SharedPreferences.setMockInitialValues({});
      Map<String, dynamic>? row;
      final client = MockClient((request) async {
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        if (request.url.path.endsWith('/create') ||
            request.url.path.endsWith('/save')) {
          row = {
            'id': 1,
            'displayName': body['username'],
            'gender': body['gender'],
            'avatarId': body['avatarId'],
            ...Map<String, dynamic>.from(body['data']),
          };
        }
        return http.Response(
          jsonEncode({
            'exists': row != null,
            'student': row,
            'studentToken': 'test-token',
          }),
          200,
        );
      });
      final game = GameController(client: client);
      await game.create('Learner', gender, 'blue');
      await game.saveNow();
      game.dispose();
      final restored = GameController(client: client);
      expect(await restored.enter('Learner'), isTrue);
      expect(restored.gender, gender);
      await tester.pumpWidget(MaterialApp(home: AvatarView(game: restored)));
      await tester.pumpAndSettle();
      final avatar = tester.widget<AvatarArt>(find.byType(AvatarArt));
      expect(avatar.gender, gender);
      expect(avatar.equipped, restored.equipped);
      expect(
        (tester.widget<Image>(find.byType(Image)).image as AssetImage)
            .assetName,
        AvatarArt.portraitAsset(gender),
      );
      // Equip an item in every category, then restore it from the profile.
      restored.coins = 100000;
      final outfit = <String, String>{};
      for (final slot in defaultEquipped.keys) {
        final item = shopItems.firstWhere(
          (i) => i.slot == slot && i.id != defaultEquipped[slot],
        );
        expect(restored.buy(item), isTrue);
        restored.equip(item);
        outfit[slot] = item.id;
      }
      final hairIds = shopItems.where((i) => i.slot == 'hair').map((i) => i.id);
      for (final hair in shopItems.where((i) => i.slot == 'hair')) {
        if (!restored.owned.contains(hair.id)) {
          expect(restored.buy(hair), isTrue);
        }
      }
      restored.updateProfile(gender == 'male' ? 'female' : 'male', 'purple');
      await restored.saveNow();
      final changed = GameController(client: client);
      expect(await changed.enter('Learner'), isTrue);
      expect(changed.gender, gender == 'male' ? 'female' : 'male');
      expect(changed.avatarId, 'purple');
      expect(changed.equipped, restored.equipped);
      expect(changed.equipped, outfit);
      expect(changed.owned, containsAll(outfit.values));
      expect(changed.owned, containsAll(hairIds));
      restored.dispose();
      changed.dispose();
    });
  }

  testWidgets('all five station hosts render at tutorial size', (tester) async {
    final gallery = GlobalKey();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: RepaintBoundary(
            key: gallery,
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                for (final station in stations)
                  SizedBox(
                    width: 86,
                    height: 114,
                    child: NpcCharacter(station: station),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
    await tester.runAsync(() async {
      for (final widget in tester.widgetList<Image>(find.byType(Image))) {
        await precacheImage(widget.image, gallery.currentContext!);
      }
    });
    await tester.pumpAndSettle();
    await tester.runAsync(() async {
      final image =
          await (gallery.currentContext!.findRenderObject()
                  as RenderRepaintBoundary)
              .toImage(pixelRatio: 3);
      final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
      final file = File('build/review/station-hosts.png');
      await file.parent.create(recursive: true);
      await file.writeAsBytes(bytes!.buffer.asUint8List());
      image.dispose();
    });
    expect(find.byType(NpcCharacter), findsNWidgets(5));
  });

  testWidgets('all station environments include a complete host', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1200, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final key = GlobalKey();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: RepaintBoundary(
            key: key,
            child: Wrap(
              children: [
                for (final compact in [false, true])
                  for (final station in stations)
                    SizedBox(
                      width: 400,
                      child: StationEnvironment(
                        station: station,
                        gender: 'female',
                        compact: compact,
                      ),
                    ),
              ],
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
    await tester.runAsync(() async {
      for (final widget in tester.widgetList<Image>(find.byType(Image))) {
        await precacheImage(widget.image, key.currentContext!);
      }
    });
    await tester.pumpAndSettle();
    await tester.runAsync(() async {
      final image =
          await (key.currentContext!.findRenderObject()
                  as RenderRepaintBoundary)
              .toImage();
      final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
      await File('build/review/station-environments.png')
          .writeAsBytes(bytes!.buffer.asUint8List());
      image.dispose();
    });
  });

  testWidgets('all station dialogue panels keep portraits clear of text', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1200, 2200);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.runAsync(Tutorials.load);
    final game = GameController();
    addTearDown(game.dispose);
    final key = GlobalKey();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: RepaintBoundary(
            key: key,
            child: Wrap(
              children: [
                for (final station in stations)
                  SizedBox(
                    width: 380,
                    child: StationTutorial(
                      game: game,
                      station: station,
                      onContinue: () {},
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.runAsync(() async {
      for (final widget in tester.widgetList<Image>(find.byType(Image))) {
        await precacheImage(widget.image, key.currentContext!);
      }
    });
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
    expect(find.byType(NpcCharacter), findsNWidgets(5));
    for (final station in stations) {
      final panel = find.byWidgetPredicate(
        (w) => w is StationTutorial && w.station.id == station.id,
      );
      final portrait = tester.getRect(
        find.descendant(of: panel, matching: find.byType(NpcCharacter)),
      );
      final name = tester.getRect(
        find.descendant(of: panel, matching: find.text(station.host)),
      );
      expect(portrait.overlaps(name), isFalse, reason: station.host);
      expect(tester.getRect(panel).contains(portrait.topLeft), isTrue);
      expect(tester.getRect(panel).contains(portrait.bottomRight), isTrue);
    }
    await tester.runAsync(() async {
      final image =
          await (key.currentContext!.findRenderObject()
                  as RenderRepaintBoundary)
              .toImage();
      final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
      await File('build/review/station-dialogue.png')
          .writeAsBytes(bytes!.buffer.asUint8List());
      image.dispose();
    });
  });
}
