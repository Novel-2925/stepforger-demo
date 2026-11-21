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
  testWidgets('original artwork is shared by every costume category', (
    tester,
  ) async {
    await tester.runAsync(HairTexture.preloadAll);
    await tester.runAsync(() async {
      await AvatarBodyLayer.preload('assets/graphics/student_male.png', false);
      await AvatarBodyLayer.preload('assets/graphics/student_female.png', true);
    });
    tester.view.physicalSize = const Size(1400, 480);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final key = GlobalKey();
    final outfits = <Map<String, String>>[
      {},
      {'hat': 'hat-ocean-cap'},
      {'face': 'face-grin'},
      {'shirt': 'shirt-coral-varsity'},
      {'pants': 'pants-coral-cargo'},
      {'hair': 'hair-honey-bun'},
      {'hair': 'hair-honey-crop'},
      {'hair': 'hair-honey-waves'},
      {'shoes': 'shoes-ocean-boots'},
      {
        'hat': 'hat-salakot',
        'shirt': 'shirt-barong',
        'pants': 'pants-denim',
        'shoes': 'shoes-coral-sneakers',
      },
    ];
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
                        for (final outfit in outfits)
                          AvatarArt(
                            gender: gender,
                            equipped: {...defaultEquipped, ...outfit},
                            size: 138,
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
    expect(tester.takeException(), isNull);
    await tester.runAsync(() async {
      final image =
          await (key.currentContext!.findRenderObject()
                  as RenderRepaintBoundary)
              .toImage(pixelRatio: 2);
      final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
      final file = File('build/review/wardrobe-costume-quality.png');
      await file.parent.create(recursive: true);
      await file.writeAsBytes(bytes!.buffer.asUint8List());
      image.dispose();
    });
  });
}
