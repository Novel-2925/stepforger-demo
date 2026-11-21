import 'package:flutter/material.dart';

import 'hair_texture.dart';

import 'dart:math' as math;

/// Hair coordinates are shared by every style. Gender affects head anchors,
/// never which hairstyle, face, clothing image or body model is selected.
class HairGeometry {
  HairGeometry(this.female);
  final bool female;
  double get eyeY => female ? 29 : 35.8;
  double get shift => female ? 0 : 6.8;
  Rect get head => female
      ? const Rect.fromLTRB(36.5, 17, 65, 43.5)
      : const Rect.fromLTRB(35, 24, 66, 51);

  Path get removedHair {
    final path = Path()..addRect(const Rect.fromLTRB(20, 0, 80, 45));
    if (female) {
      // Remove the complete baked-in locks, including their narrow tips and
      // back wisps. A style must never inherit fragments of the starter hair.
      path.addRect(const Rect.fromLTRB(17, 25, 41, 73));
      path.addRect(const Rect.fromLTRB(62, 25, 82, 73));
      path.addPolygon(const [
        Offset(27, 23),
        Offset(39, 25),
        Offset(38, 49),
        Offset(35, 65),
        Offset(39, 71),
        Offset(31, 69),
        Offset(26, 62),
        Offset(19, 60),
        Offset(23, 45),
      ], true);
      path.addPolygon(const [
        Offset(62, 22),
        Offset(71, 24),
        Offset(73, 44),
        Offset(80, 62),
        Offset(73, 60),
        Offset(72, 69),
        Offset(64, 72),
        Offset(63, 57),
      ], true);
    } else {
      path.addRect(const Rect.fromLTRB(29, 24, 70, 52));
    }
    return path;
  }

  Path get faceFeatures {
    final path = Path();
    if (female) {
      path.addOval(const Rect.fromLTRB(44, 25, 47.5, 33));
      path.addOval(const Rect.fromLTRB(53, 25, 56, 32.5));
      path.addRRect(
        RRect.fromRectAndRadius(
          const Rect.fromLTRB(44.7, 34.5, 54.5, 41),
          const Radius.circular(.6),
        ),
      );
    } else {
      path.addOval(const Rect.fromLTRB(45.2, 32, 48.8, 39.6));
      path.addOval(const Rect.fromLTRB(53.7, 32, 57.2, 39.6));
      path.addRRect(
        RRect.fromRectAndRadius(
          const Rect.fromLTRB(44.8, 42, 57, 47.2),
          const Radius.circular(.6),
        ),
      );
    }
    return path;
  }
}

class HairRegionClipper extends CustomClipper<Path> {
  HairRegionClipper(this.path);
  final Path path;
  @override
  Path getClip(Size size) => path.transform(
    Matrix4.diagonal3Values(size.width / 100, size.height / 150, 1).storage,
  );
  @override
  bool shouldReclip(HairRegionClipper old) => true;
}

/// Repair only areas formerly hidden by the baked-in hair. The visible body,
/// hands, trousers and shoes still come from the selected student's own image.
class HairFreeBasePainter extends CustomPainter {
  HairFreeBasePainter({required this.female, required this.shirt});
  final bool female;
  final Color shirt;
  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.scale(size.width / 100, size.height / 150);
    final geometry = HairGeometry(female);
    if (female) {
      canvas.save();
      canvas.clipPath(geometry.removedHair);
      final body = Path()
        ..moveTo(17, 64)
        ..lineTo(24, 49)
        ..quadraticBezierTo(38, 43, 45, 44)
        ..lineTo(55, 44)
        ..quadraticBezierTo(65, 43, 77, 49)
        ..lineTo(83, 64)
        ..lineTo(88, 84)
        ..lineTo(77, 89)
        ..lineTo(71, 72)
        ..lineTo(69, 87)
        ..lineTo(31, 87)
        ..lineTo(29, 72)
        ..lineTo(23, 89)
        ..lineTo(11, 84)
        ..close();
      canvas.drawPath(
        body,
        Paint()
          ..shader = LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [
              Color.lerp(shirt, Colors.white, .3)!,
              shirt,
              Color.lerp(shirt, Colors.black, .23)!,
            ],
          ).createShader(const Rect.fromLTRB(15, 44, 85, 88)),
      );
      canvas.drawPath(
        body,
        Paint()
          ..color = Color.lerp(shirt, Colors.black, .4)!
          ..style = PaintingStyle.stroke
          ..strokeWidth = .4,
      );
      for (final x in [30.0, 70.0]) {
        canvas.drawLine(
          Offset(x, 51),
          Offset(x + (x < 50 ? -3 : 3), 70),
          Paint()
            ..color = Color.lerp(shirt, Colors.black, .15)!
            ..strokeWidth = .5,
        );
      }
      canvas.restore();
    }
    // A complete head is independent from the selected hairstyle. Its facial
    // features are sampled separately from the unchanged original avatar.
    final head = geometry.head;
    final neck = female
        ? const Rect.fromLTRB(44, 41, 56, 49)
        : const Rect.fromLTRB(44, 48, 57, 55);
    canvas.drawRect(neck, Paint()..color = const Color(0xffffca96));
    canvas.drawRRect(
      RRect.fromRectAndRadius(head, const Radius.circular(4)),
      Paint()
        ..shader = const LinearGradient(
          colors: [
            Color(0xffefb17c),
            Color(0xffffd4a0),
            Color(0xffffdcae),
            Color(0xffefb17c),
          ],
          stops: [0, .18, .75, 1],
        ).createShader(head),
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(head, const Radius.circular(4)),
      Paint()
        ..color = const Color(0xffcb956a)
        ..style = PaintingStyle.stroke
        ..strokeWidth = .35,
    );
    canvas.restore();
  }

  @override
  bool shouldRepaint(HairFreeBasePainter old) =>
      old.female != female || old.shirt != shirt;
}

/// The same high-resolution, hair-only artwork is used for both avatars and
/// both preview sizes. The starter avatar PNGs are never modified.
class AvatarHairLayer extends StatelessWidget {
  const AvatarHairLayer({
    super.key,
    required this.design,
    required this.color,
    required this.female,
    required this.back,
  });
  final String design;
  final Color color;
  final bool female, back;
  @override
  Widget build(BuildContext context) => FutureBuilder<HairTexture>(
    future: HairTexture.preload(design),
    builder: (_, snapshot) => snapshot.hasData
        ? CustomPaint(
            painter: _DimensionalHairPainter(
              snapshot.data!,
              color,
              female,
              back,
            ),
          )
        : const SizedBox(),
  );
}

class _DimensionalHairPainter extends CustomPainter {
  _DimensionalHairPainter(this.texture, this.color, this.female, this.back);
  final HairTexture texture;
  final Color color;
  final bool female, back;
  @override
  void paint(Canvas canvas, Size size) {
    final head = HairGeometry(female);
    final fringe = head.eyeY - 5;
    final topFit = (fringe - 2) / (texture.fringeY - texture.bounds.top);
    final bottomFit =
        (86 - fringe) / math.max(1, texture.bounds.bottom - texture.fringeY);
    final scale = math.min(
      head.head.width / math.max(1, texture.openingWidth),
      math.min(topFit, bottomFit),
    );
    final dx = 50 - texture.image.width * .5 * scale;
    final dy = fringe - texture.fringeY * scale;
    final target = Rect.fromLTWH(
      dx,
      dy,
      texture.image.width * scale,
      texture.image.height * scale,
    );
    final original = Rect.fromLTWH(
      0,
      0,
      texture.image.width.toDouble(),
      texture.image.height.toDouble(),
    );
    canvas.save();
    canvas.scale(size.width / 100, size.height / 150);
    final front = Path()
      ..addRect(Rect.fromLTRB(0, 0, 100, head.eyeY - 1))
      ..addRect(Rect.fromLTRB(26, head.eyeY - 1, 41, 89))
      ..addRect(Rect.fromLTRB(60, head.eyeY - 1, 75, 89));
    canvas.clipPath(
      back
          ? Path.combine(
              PathOperation.difference,
              Path()..addRect(const Rect.fromLTWH(0, 0, 100, 150)),
              front,
            )
          : front,
    );
    // Protect the original eyes/mouth even when different hair silhouettes
    // have narrower face openings. No face pixels are sampled from hair art.
    if (!back) {
      canvas.clipPath(
        Path.combine(
          PathOperation.difference,
          Path()..addRect(const Rect.fromLTWH(0, 0, 100, 150)),
          Path()..addRect(
            Rect.fromLTRB(41, head.eyeY - 4, 60, head.head.bottom + 1),
          ),
        ),
      );
    }
    final paint = Paint()..filterQuality = FilterQuality.high;
    // Chestnut uses the actual painted colors unchanged. Other colorways use
    // channel-preserving dye: specular ridges, warm/cool shading and occlusion
    // remain in the artwork instead of being reduced to a single luminance.
    if (color == const Color(0xff282a40)) {
      paint.colorFilter = const ColorFilter.matrix([
        .28,
        0,
        0,
        0,
        1,
        0,
        .36,
        0,
        0,
        3,
        0,
        0,
        .55,
        0,
        8,
        0,
        0,
        0,
        1,
        0,
      ]);
    } else if (color == const Color(0xffc68c42)) {
      paint.colorFilter = const ColorFilter.matrix([
        1.10,
        0,
        0,
        0,
        12,
        0,
        1.35,
        0,
        0,
        8,
        0,
        0,
        1.35,
        0,
        0,
        0,
        0,
        0,
        1,
        0,
      ]);
    }
    canvas.drawImageRect(texture.image, original, target, paint);
    canvas.restore();
  }

  @override
  bool shouldRepaint(_DimensionalHairPainter old) =>
      old.texture != texture ||
      old.color != color ||
      old.female != female ||
      old.back != back;
}
