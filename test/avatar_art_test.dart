import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:stepforger/avatar_art.dart';
import 'package:stepforger/game_data.dart';
import 'package:stepforger/avatar_body_layer.dart';
import 'package:stepforger/hair_texture.dart';

void main() {
  testWidgets(
    'portrait-style avatars keep every wardrobe slot visually functional',
    (tester) async {
      final key = GlobalKey();
      Future<List<int>> draw(
        String gender,
        Map<String, String> equipped,
      ) async {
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
                child: AvatarArt(equipped: equipped, gender: gender, size: 180),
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
          for (final widget in tester.widgetList<Image>(find.byType(Image))) {
            await precacheImage(widget.image, key.currentContext!);
          }
        });
        await tester.pumpAndSettle();
        return (await tester.runAsync(() async {
          final image =
              await (key.currentContext!.findRenderObject()
                      as RenderRepaintBoundary)
                  .toImage();
          final bytes = (await image.toByteData(
            format: ui.ImageByteFormat.png,
          ))!.buffer.asUint8List().toList();
          image.dispose();
          return bytes;
        }))!;
      }

      final boy = await draw('male', defaultEquipped);
      final girl = await draw('female', defaultEquipped);
      expect(girl, isNot(orderedEquals(boy)));
      for (final gender in ['male', 'female']) {
        final base = await draw(gender, defaultEquipped);
        for (final item in shopItems.where(
          (i) => i.id != defaultEquipped[i.slot],
        )) {
          final slot = item.slot;
          final customized = await draw(gender, {
            ...defaultEquipped,
            slot: item.id,
          });
          expect(
            customized,
            isNot(orderedEquals(base)),
            reason: '$gender ${item.id} must visibly update',
          );
        }
      }
      await tester.pumpWidget(
        MaterialApp(
          home: Center(
            child: RepaintBoundary(
              key: key,
              child: Container(
                width: 520,
                height: 350,
                color: const Color(0xffc4dddb),
                child: const Row(
                  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                  children: [
                    AvatarArt(
                      equipped: defaultEquipped,
                      gender: 'male',
                      size: 220,
                    ),
                    AvatarArt(
                      equipped: defaultEquipped,
                      gender: 'female',
                      size: 220,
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
        final image =
            await (key.currentContext!.findRenderObject()
                    as RenderRepaintBoundary)
                .toImage(pixelRatio: 2);
        final data = await image.toByteData(format: ui.ImageByteFormat.png);
        final file = File('build/review/avatar-reference-update.png');
        await file.parent.create(recursive: true);
        await file.writeAsBytes(data!.buffer.asUint8List());
        image.dispose();
      });
      expect(tester.takeException(), isNull);
    },
  );
}
