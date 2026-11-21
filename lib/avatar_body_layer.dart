import 'dart:async';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

/// Keep the selected avatar's original body texture, removing only baked-in
/// head/hair pixels. Two cached images serve all hairstyles and card previews.
class AvatarBodyLayer extends StatelessWidget {
  const AvatarBodyLayer({super.key, required this.asset, required this.female});
  final String asset;
  final bool female;
  static final _cache = <String, Future<AvatarBodyTexture>>{};
  static Future<AvatarBodyTexture> preload(String asset, bool female) =>
      _cache.putIfAbsent(asset, () => _decode(asset, female));

  static Future<AvatarBodyTexture> _decode(String asset, bool female) async {
    final data = await rootBundle.load(asset);
    final codec = await ui.instantiateImageCodec(
      data.buffer.asUint8List(data.offsetInBytes, data.lengthInBytes),
    );
    final source = (await codec.getNextFrame()).image;
    codec.dispose();
    final width = source.width, height = source.height;
    final rgba = (await source.toByteData(
      format: ui.ImageByteFormat.rawStraightRgba,
    ))!.buffer.asUint8List();
    final mask = Uint8List(rgba.length);
    final hairMask = Uint8List(rgba.length);
    final protectedFace = female
        ? (Path()..addPolygon(const [
            Offset(38, 30),
            Offset(48, 27),
            Offset(55, 23),
            Offset(58, 17),
            Offset(60, 21),
            Offset(61, 26),
            Offset(65, 26),
            Offset(65, 44),
            Offset(38, 44),
          ], true))
        : (Path()..addPolygon(const [
            Offset(36, 35),
            Offset(48, 31),
            Offset(49, 34),
            Offset(60, 27),
            Offset(62, 34),
            Offset(65, 33),
            Offset(65, 51),
            Offset(36, 51),
          ], true));
    final features = Path()
      ..addRect(Rect.fromLTRB(43, female ? 25 : 32, 59, female ? 42 : 48));
    for (var y = 0; y < height; y++) {
      final ny = y * 150 / height;
      if (ny > 74) break;
      for (var x = 0; x < width; x++) {
        final nx = x * 100 / width;
        if (nx < 16 || nx > 84) continue;
        final i = (y * width + x) * 4;
        final head = nx >= 20 && nx <= 80 && ny <= (female ? 45 : 52);
        final r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
        // Pink fabric is blue-biased; warm dark brown identifies the original
        // locks without removing the surrounding pink shirt or bare hands.
        final lock =
            female && ny <= 73 && r < 230 && r > g * 1.12 && g > b * 1.05;
        final point = Offset(nx, ny);
        if (ny <= (female ? 73 : 44) &&
            r < 220 &&
            g < r * .72 &&
            r > g * 1.2 &&
            g > b * 1.08 &&
            !protectedFace.contains(point) &&
            !features.contains(point)) {
          hairMask[i] = hairMask[i + 1] = hairMask[i + 2] = hairMask[i + 3] =
              255;
        }
        if (head || lock) {
          mask[i] = mask[i + 1] = mask[i + 2] = mask[i + 3] = 255;
        }
      }
    }
    final result = Completer<ui.Image>();
    ui.decodeImageFromPixels(
      _expandMask(mask, width, height),
      width,
      height,
      ui.PixelFormat.rgba8888,
      result.complete,
    );
    final hairResult = Completer<ui.Image>();
    ui.decodeImageFromPixels(
      _expandMask(hairMask, width, height, radiusPixels: 1),
      width,
      height,
      ui.PixelFormat.rgba8888,
      hairResult.complete,
    );
    return AvatarBodyTexture(
      source,
      await result.future,
      await hairResult.future,
    );
  }

  // Remove the anti-aliased brown fringe too, rather than leaving the original
  // hair's thin outline over a newly selected short hairstyle.
  static Uint8List _expandMask(
    Uint8List mask,
    int width,
    int height, {
    int? radiusPixels,
  }) {
    final radius = radiusPixels ?? (width * .006).ceil();
    final horizontal = Uint8List(width * height);
    for (var y = 0; y < height; y++) {
      var count = 0;
      for (var x = 0; x <= radius; x++) {
        if (mask[(y * width + x) * 4 + 3] > 0) count++;
      }
      for (var x = 0; x < width; x++) {
        if (count > 0) horizontal[y * width + x] = 1;
        final add = x + radius + 1, remove = x - radius;
        if (add < width && mask[(y * width + add) * 4 + 3] > 0) count++;
        if (remove >= 0 && mask[(y * width + remove) * 4 + 3] > 0) count--;
      }
    }
    final expanded = Uint8List(mask.length);
    for (var x = 0; x < width; x++) {
      var count = 0;
      for (var y = 0; y <= radius; y++) {
        count += horizontal[y * width + x];
      }
      for (var y = 0; y < height; y++) {
        if (count > 0) {
          final i = (y * width + x) * 4;
          expanded[i] = expanded[i + 1] = expanded[i + 2] = expanded[i + 3] =
              255;
        }
        final add = y + radius + 1, remove = y - radius;
        if (add < height) count += horizontal[add * width + x];
        if (remove >= 0) count -= horizontal[remove * width + x];
      }
    }
    return expanded;
  }

  @override
  Widget build(BuildContext context) => FutureBuilder<AvatarBodyTexture>(
    future: preload(asset, female),
    builder: (_, snapshot) => snapshot.hasData
        ? CustomPaint(painter: _BodyPainter(snapshot.data!))
        : const SizedBox(),
  );
}

class AvatarBodyTexture {
  AvatarBodyTexture(this.source, this.mask, this.hairMask);
  final ui.Image source, mask, hairMask;
}

class _BodyPainter extends CustomPainter {
  _BodyPainter(this.texture);
  final AvatarBodyTexture texture;
  @override
  void paint(Canvas canvas, Size size) {
    final source = Rect.fromLTWH(
      0,
      0,
      texture.source.width.toDouble(),
      texture.source.height.toDouble(),
    );
    final fitted = applyBoxFit(BoxFit.contain, source.size, size).destination;
    final target = Alignment.center.inscribe(fitted, Offset.zero & size);
    canvas.saveLayer(Offset.zero & size, Paint());
    canvas.drawImageRect(
      texture.source,
      source,
      target,
      Paint()..filterQuality = FilterQuality.high,
    );
    canvas.drawImageRect(
      texture.mask,
      source,
      target,
      Paint()
        ..filterQuality = FilterQuality.high
        ..blendMode = BlendMode.dstOut,
    );
    canvas.restore();
  }

  @override
  bool shouldRepaint(_BodyPainter old) => old.texture != texture;
}
