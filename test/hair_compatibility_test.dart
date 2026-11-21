import 'dart:io';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:stepforger/game_data.dart';
import 'package:stepforger/wardrobe_art.dart';
import 'package:stepforger/avatar_body_layer.dart';
import 'package:stepforger/hair_texture.dart';

void main() {
  testWidgets(
    'every hairstyle preserves both avatars faces and visible outfit',
    (tester) async {
      final key = GlobalKey();
      Future<Uint8List> draw(String gender, String hair) async {
        await tester.runAsync(HairTexture.preloadAll);
        await tester.runAsync(() async {
          await AvatarBodyLayer.preload(
            'assets/graphics/student_male.png',
            false,
          );
          await AvatarBodyLayer.preload(
            'assets/graphics/student_female.png',
            true,
          );
        });
        await tester.runAsync(
          () => AvatarBodyLayer.preload(
            'assets/graphics/student_$gender.png',
            gender == 'female',
          ),
        );
        await tester.pumpWidget(
          MaterialApp(
            home: Center(
              child: RepaintBoundary(
                key: key,
                child: SizedBox(
                  width: 100,
                  height: 150,
                  child: WardrobeArt(
                    asset: 'assets/graphics/student_$gender.png',
                    gender: gender,
                    avatarId: 'blue',
                    equipped: {...defaultEquipped, 'hair': hair},
                  ),
                ),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();
        await tester.runAsync(() async {
          await AvatarBodyLayer.preload(
            'assets/graphics/student_$gender.png',
            gender == 'female',
          );
          for (final image in tester.widgetList<Image>(find.byType(Image))) {
            await precacheImage(image.image, key.currentContext!);
            expect(
              (image.image as AssetImage).assetName,
              'assets/graphics/student_$gender.png',
            );
          }
          for (final body in tester.widgetList<AvatarBodyLayer>(
            find.byType(AvatarBodyLayer),
          )) {
            expect(body.asset, 'assets/graphics/student_$gender.png');
          }
        });
        await tester.pumpAndSettle();
        return (await tester.runAsync(() async {
          final image =
              await (key.currentContext!.findRenderObject()
                      as RenderRepaintBoundary)
                  .toImage();
          final bytes = (await image.toByteData(
            format: ui.ImageByteFormat.rawRgba,
          ))!.buffer.asUint8List();
          image.dispose();
          return bytes;
        }))!;
      }

      List<int> region(Uint8List bytes, int x, int y, int w, int h) => [
        for (var yy = y; yy < y + h; yy++)
          for (var xx = x; xx < x + w; xx++)
            ...bytes.sublist((yy * 100 + xx) * 4, (yy * 100 + xx) * 4 + 4),
      ];
      void sameFeatures(List<int> actual, List<int> expected, String reason) {
        expect(actual.length, expected.length);
        for (var i = 0; i < actual.length; i++) {
          // The complete head makes semi-transparent source edge pixels
          // opaque. Allow that tiny blend difference, but reject missing eyes
          // or a different facial expression.
          expect(
            (actual[i] - expected[i]).abs(),
            lessThanOrEqualTo(12),
            reason: reason,
          );
        }
      }

      for (final gender in ['male', 'female']) {
        final baseline = await draw(gender, 'hair-auto');
        for (final item in shopItems.where((i) => i.slot == 'hair')) {
          final pixels = await draw(gender, item.id);
          final eyeY = gender == 'female' ? 27 : 34;
          final leftEye = gender == 'female' ? 45 : 46;
          final rightEye = gender == 'female' ? 54 : 55;
          for (final x in [leftEye, rightEye]) {
            sameFeatures(
              region(pixels, x, eyeY, 1, 3),
              region(baseline, x, eyeY, 1, 3),
              '$gender ${item.id}: visible eye',
            );
          }
          final mouthY = gender == 'female' ? 37 : 44;
          sameFeatures(
            region(pixels, 48, mouthY, 4, 2),
            region(baseline, 48, mouthY, 4, 2),
            '$gender ${item.id}: unchanged mouth',
          );
          final outfit = region(pixels, 0, 90, 100, 60);
          final originalOutfit = region(baseline, 0, 90, 100, 60);
          var maxDifference = 0;
          for (var i = 0; i < outfit.length; i++) {
            final difference = (outfit[i] - originalOutfit[i]).abs();
            if (difference > maxDifference) maxDifference = difference;
          }
          expect(
            maxDifference,
            lessThanOrEqualTo(2),
            reason:
                '$gender ${item.id}: unchanged hands, clothing, legs and shoes',
          );
          if (item.id != 'hair-auto') {
            expect(find.byKey(const ValueKey('hair-back')), findsOneWidget);
            expect(find.byKey(const ValueKey('hair-front')), findsOneWidget);
            expect(find.byKey(const ValueKey('avatar-face')), findsOneWidget);
          }
          expect(tester.takeException(), isNull);
        }
      }
    },
  );

  testWidgets('review all unisex hairstyles together', (tester) async {
    await tester.runAsync(HairTexture.preloadAll);
    await tester.runAsync(() async {
      await AvatarBodyLayer.preload('assets/graphics/student_male.png', false);
      await AvatarBodyLayer.preload('assets/graphics/student_female.png', true);
    });
    tester.view.physicalSize = const Size(1200, 500);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final key = GlobalKey();
    await tester.pumpWidget(
      MaterialApp(
        home: Center(
          child: RepaintBoundary(
            key: key,
            child: Container(
              color: const Color(0xffe4eaf2),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  for (final gender in ['male', 'female'])
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        for (final hair in shopItems.where(
                          (i) => i.slot == 'hair',
                        ))
                          SizedBox(
                            width: 118,
                            height: 177,
                            child: WardrobeArt(
                              asset: 'assets/graphics/student_$gender.png',
                              gender: gender,
                              avatarId: 'blue',
                              equipped: {...defaultEquipped, 'hair': hair.id},
                            ),
                          ),
                      ],
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.runAsync(() async {
      await AvatarBodyLayer.preload('assets/graphics/student_male.png', false);
      await AvatarBodyLayer.preload('assets/graphics/student_female.png', true);
      for (final image in tester.widgetList<Image>(find.byType(Image))) {
        await precacheImage(image.image, key.currentContext!);
      }
    });
    await tester.pumpAndSettle();
    await tester.runAsync(() async {
      final image =
          await (key.currentContext!.findRenderObject()
                  as RenderRepaintBoundary)
              .toImage(pixelRatio: 2);
      final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
      final file = File('build/review/hair-compatibility.png');
      await file.parent.create(recursive: true);
      await file.writeAsBytes(bytes!.buffer.asUint8List());
      image.dispose();
    });
    expect(tester.takeException(), isNull);
  });
}
