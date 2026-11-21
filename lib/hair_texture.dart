import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/services.dart';

/// Dedicated, transparent painted hair. Bounds and the face opening are read
/// once from alpha so the same artwork fits either original avatar uniformly.
class HairTexture {
  HairTexture(this.image, this.bounds, this.fringeY, this.openingWidth);
  final ui.Image image;
  final ui.Rect bounds;
  final double fringeY, openingWidth;
  static final _cache = <String, Future<HairTexture>>{};
  static const assets = {
    'short': 'assets/graphics/hair-side-sweep-v2.png',
    'long': 'assets/graphics/hair-long-waves-v2.png',
    'buns': 'assets/graphics/hair-space-buns-v2.png',
  };
  static Future<HairTexture> preload(String design) =>
      _cache.putIfAbsent(design, () => _load(assets[design]!));
  static Future<void> preloadAll() async {
    await Future.wait(assets.keys.map(preload));
  }

  static Future<HairTexture> _load(String asset) async {
    final data = await rootBundle.load(asset);
    final codec = await ui.instantiateImageCodec(
      data.buffer.asUint8List(data.offsetInBytes, data.lengthInBytes),
    );
    final image = (await codec.getNextFrame()).image;
    codec.dispose();
    final rgba = (await image.toByteData(format: ui.ImageByteFormat.rawRgba))!
        .buffer
        .asUint8List();
    final w = image.width, h = image.height, center = image.width ~/ 2;
    int alpha(int x, int y) => rgba[(y * w + x) * 4 + 3];
    var minX = w, maxX = 0, minY = h, maxY = 0, fringe = 0;
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        if (alpha(x, y) <= 32) continue;
        minX = math.min(minX, x);
        maxX = math.max(maxX, x);
        minY = math.min(minY, y);
        maxY = math.max(maxY, y);
        if ((x - center).abs() <= 1) fringe = y;
      }
    }
    final row = math.min(h - 1, fringe + (h * .08).round());
    var left = center, right = center;
    while (left > 0 && alpha(left, row) <= 32) {
      left--;
    }
    while (right < w - 1 && alpha(right, row) <= 32) {
      right++;
    }
    final opening = right - left >= w * .9
        ? (maxX - minX) * .5
        : (right - left).toDouble();
    return HairTexture(
      image,
      ui.Rect.fromLTRB(
        minX.toDouble(),
        minY.toDouble(),
        maxX.toDouble(),
        maxY.toDouble(),
      ),
      fringe.toDouble(),
      opening,
    );
  }
}
