import 'package:flutter/material.dart';

import 'game_data.dart';
import 'hairstyle_art.dart';
import 'avatar_body_layer.dart';

/// Costume layers use the original student's silhouette and painted texture.
/// Coordinates are normalized to the original 1024 x 1536 artwork.
class WardrobeArt extends StatelessWidget {
  const WardrobeArt({
    super.key,
    required this.asset,
    required this.gender,
    required this.equipped,
    required this.avatarId,
  });
  final String asset;
  final String? gender;
  final Map<String, String> equipped;
  final String avatarId;

  @override
  Widget build(BuildContext context) {
    final female = gender == 'female';
    Widget artwork() => Image.asset(
      asset,
      fit: BoxFit.contain,
      filterQuality: FilterQuality.high,
      gaplessPlayback: true,
    );
    final hair = itemById(equipped['hair'] ?? 'hair-auto');
    final customHair = hair.id != 'hair-auto';
    final geometry = HairGeometry(female);
    final shirt = itemById(equipped['shirt'] ?? 'shirt-noob');
    final shirtColor = shirt.id == 'shirt-noob'
        ? switch (avatarId) {
            'red' => const Color(0xffed5a75),
            'green' => const Color(0xff29b797),
            'purple' => const Color(0xff9872db),
            _ => female ? const Color(0xfffa75a4) : const Color(0xff087bfa),
          }
        : shirt.color;
    final layers = <Widget>[
      if (customHair) ...[
        AvatarHairLayer(
          key: const ValueKey('hair-back'),
          design: hair.design,
          color: hair.color,
          female: female,
          back: true,
        ),
        CustomPaint(
          painter: HairFreeBasePainter(female: female, shirt: shirtColor),
        ),
        AvatarBodyLayer(asset: asset, female: female),
      ] else
        artwork(),
    ];
    for (final slot in ['shirt', 'pants', 'shoes']) {
      final id = equipped[slot] ?? defaultEquipped[slot]!;
      if (id == defaultEquipped[slot] &&
          !(slot == 'shirt' && avatarId != 'blue')) {
        continue;
      }
      final color = slot == 'shirt' ? shirtColor : itemById(id).color;
      final gain = slot == 'pants'
          ? 2.4
          : slot == 'shirt' && !female
          ? 3.0
          : 1.45;
      final layer = ClipPath(
        clipper: _CostumeMask(slot, female),
        child: _tint(
          customHair
              ? AvatarBodyLayer(asset: asset, female: female)
              : artwork(),
          color,
          gain,
        ),
      );
      layers.add(layer);
    }
    if (customHair) {
      layers.add(
        ClipPath(
          key: const ValueKey('avatar-face'),
          clipper: HairRegionClipper(geometry.faceFeatures),
          child: artwork(),
        ),
      );
      layers.add(
        AvatarHairLayer(
          key: const ValueKey('hair-front'),
          design: hair.design,
          color: hair.color,
          female: female,
          back: false,
        ),
      );
    }
    layers.add(CustomPaint(painter: _CostumeDetails(equipped, female)));
    return FittedBox(
      fit: BoxFit.contain,
      child: SizedBox(
        width: 100,
        height: 150,
        child: Stack(fit: StackFit.expand, children: layers),
      ),
    );
  }
}

Path _polygon(List<Offset> points) => Path()..addPolygon(points, true);

Widget _tint(Widget image, Color color, double gain) {
  final r = color.r * gain, g = color.g * gain, b = color.b * gain;
  return ColorFiltered(
    colorFilter: ColorFilter.matrix([
      .2126 * r,
      .7152 * r,
      .0722 * r,
      0,
      0,
      .2126 * g,
      .7152 * g,
      .0722 * g,
      0,
      0,
      .2126 * b,
      .7152 * b,
      .0722 * b,
      0,
      0,
      0,
      0,
      0,
      1,
      0,
    ]),
    child: image,
  );
}

Path _hairMask(bool female) {
  if (!female) {
    final cap = _polygon(const [
      Offset(22, 3),
      Offset(73, 3),
      Offset(78, 32),
      Offset(66, 43),
      Offset(62, 26),
      Offset(49, 31),
      Offset(36, 43),
      Offset(30, 41),
      Offset(24, 28),
    ]);
    return Path.combine(
      PathOperation.difference,
      cap,
      Path()..addRect(const Rect.fromLTRB(35, 28, 66, 51)),
    );
  }
  final cap = Path()
    ..moveTo(27, 28)
    ..cubicTo(24, 3, 42, 2, 51, 6)
    ..cubicTo(68, 1, 72, 12, 72, 29)
    ..lineTo(63, 26)
    ..lineTo(59, 16)
    ..quadraticBezierTo(56, 28, 38, 30)
    ..close();
  cap.addPath(
    _polygon(const [
      Offset(28, 22),
      Offset(39, 25),
      Offset(37, 49),
      Offset(34, 65),
      Offset(38, 70),
      Offset(31, 68),
      Offset(27, 61),
      Offset(27, 48),
      Offset(20, 59),
      Offset(25, 39),
    ]),
    Offset.zero,
  );
  cap.addPath(
    _polygon(const [
      Offset(63, 21),
      Offset(70, 26),
      Offset(72, 43),
      Offset(79, 61),
      Offset(72, 58),
      Offset(71, 67),
      Offset(65, 71),
      Offset(64, 59),
      Offset(65, 40),
    ]),
    Offset.zero,
  );
  final faceMasked = Path.combine(
    PathOperation.difference,
    cap,
    _polygon(const [
      Offset(38, 30),
      Offset(48, 27),
      Offset(55, 23),
      Offset(58, 17),
      Offset(60, 21),
      Offset(61, 26),
      Offset(65, 26),
      Offset(65, 44),
      Offset(38, 44),
    ]),
  );
  // Preserve the dark outline around the long locks without tinting the pink
  // sleeves behind them. This also keeps the hair layer clear of bare skin.
  return Path.combine(
    PathOperation.difference,
    faceMasked,
    Path()
      ..addRect(const Rect.fromLTRB(72, 45, 85, 71))
      ..addRect(const Rect.fromLTRB(15, 45, 27, 71)),
  );
}

class _CostumeMask extends CustomClipper<Path> {
  _CostumeMask(this.slot, this.female);
  final String slot;
  final bool female;
  @override
  Path getClip(Size size) {
    Path mask;
    switch (slot) {
      case 'hair':
        mask = _hairMask(female);
      case 'shirt':
        mask = female
            ? _polygon(const [
                Offset(11, 84),
                Offset(17, 64),
                Offset(24, 49),
                Offset(38, 45),
                Offset(45, 44),
                Offset(55, 44),
                Offset(64, 45),
                Offset(77, 49),
                Offset(83, 64),
                Offset(88, 84),
                Offset(77, 89),
                Offset(71, 72),
                Offset(69, 86),
                Offset(31, 87),
                Offset(29, 72),
                Offset(23, 89),
              ])
            : _polygon(const [
                Offset(8, 91),
                Offset(18, 55),
                Offset(30, 53),
                Offset(30, 48),
                Offset(38, 46),
                Offset(42, 51),
                Offset(50, 55),
                Offset(58, 51),
                Offset(64, 47),
                Offset(71, 49),
                Offset(71, 53),
                Offset(81, 55),
                Offset(92, 91),
                Offset(74, 95),
                Offset(69, 76),
                Offset(71, 95),
                Offset(29, 95),
                Offset(30, 76),
                Offset(26, 95),
              ]);
        mask = Path.combine(PathOperation.difference, mask, _hairMask(female));
      case 'pants':
        mask = female
            ? _polygon(const [
                Offset(31, 86),
                Offset(69, 86),
                Offset(74, 128),
                Offset(55, 131),
                Offset(50, 103),
                Offset(45, 131),
                Offset(26, 128),
              ])
            : _polygon(const [
                Offset(30, 94),
                Offset(69, 94),
                Offset(78, 132),
                Offset(55, 133),
                Offset(50, 112),
                Offset(45, 133),
                Offset(21, 132),
              ]);
      default:
        mask = Path()..addRect(Rect.fromLTRB(16, female ? 127 : 131, 84, 146));
    }
    return mask.transform(
      Matrix4.diagonal3Values(size.width / 100, size.height / 150, 1).storage,
    );
  }

  @override
  bool shouldReclip(_CostumeMask old) =>
      old.slot != slot || old.female != female;
}

class _CostumeDetails extends CustomPainter {
  _CostumeDetails(this.eq, this.female);
  final Map<String, String> eq;
  final bool female;
  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.scale(size.width / 100, size.height / 150);
    const ink = Color(0xff3c2c29);
    Color light(Color c) => Color.lerp(c, Colors.white, .32)!;
    Color dark(Color c) => Color.lerp(c, Colors.black, .35)!;
    void line(Offset a, Offset b, Color c, [double width = .5]) =>
        canvas.drawLine(
          a,
          b,
          Paint()
            ..color = c
            ..strokeWidth = width
            ..strokeCap = StrokeCap.round,
        );
    void shape(Path p, Color c) {
      canvas.drawPath(
        p,
        Paint()
          ..shader = LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [light(c), c, dark(c)],
            stops: const [0, .45, 1],
          ).createShader(p.getBounds()),
      );
      canvas.drawPath(
        p,
        Paint()
          ..color = dark(c)
          ..style = PaintingStyle.stroke
          ..strokeWidth = .6
          ..strokeJoin = StrokeJoin.round,
      );
    }

    void block(Rect r, Color c, [double radius = .8]) => shape(
      Path()..addRRect(RRect.fromRectAndRadius(r, Radius.circular(radius))),
      c,
    );
    final shirt = itemById(eq['shirt'] ?? 'shirt-noob');
    final torsoTop = female ? 51.0 : 57.0;
    final hem = female ? 85.0 : 94.0;
    if (shirt.id != 'shirt-noob') {
      // Details are clipped under the original front hair locks.
      canvas.save();
      canvas.clipPath(
        Path.combine(
          PathOperation.difference,
          Path()..addRect(Rect.fromLTRB(30, torsoTop, 70, hem)),
          _hairMask(female),
        ),
      );
      if (shirt.design == 'varsity') {
        block(Rect.fromLTRB(48, torsoTop, 52, hem - 1), light(shirt.color));
        line(Offset(50, torsoTop), Offset(50, hem), dark(shirt.color), .4);
        for (double y = torsoTop + 8; y < hem - 2; y += 6) {
          canvas.drawCircle(Offset(52.5, y), .7, Paint()..color = Colors.white);
        }
        block(Rect.fromLTWH(59, torsoTop + 8, 5, 7), const Color(0xfff5e7c4));
        line(
          Offset(60, torsoTop + 9),
          Offset(62, torsoTop + 13),
          shirt.color,
          .7,
        );
        for (final x in [35.0, 61.0]) {
          line(Offset(x, hem - 11), Offset(x + 4, hem - 15), ink, .7);
        }
      } else if (shirt.design == 'stripe') {
        for (double y = torsoTop + 9; y < hem - 1; y += 7) {
          block(Rect.fromLTRB(30, y, 70, y + 2), const Color(0xbbfff4e9), .2);
        }
      } else if (shirt.id == 'shirt-barong') {
        block(
          Rect.fromLTRB(45, torsoTop - 1, 55, torsoTop + 4),
          const Color(0xfff9f0d5),
        );
        line(Offset(50, torsoTop + 4), Offset(50, hem), dark(shirt.color));
        for (final x in [43.0, 57.0]) {
          line(
            Offset(x, torsoTop + 5),
            Offset(x, hem - 3),
            dark(shirt.color),
            .35,
          );
          for (double y = torsoTop + 8; y < hem - 3; y += 4) {
            line(
              Offset(x - 1.5, y),
              Offset(x + 1.5, y + 2),
              dark(shirt.color),
              .4,
            );
          }
        }
      } else if (shirt.id.contains('ninja')) {
        line(Offset(37, torsoTop), Offset(61, hem), light(shirt.color), 2);
        block(Rect.fromLTRB(30, hem - 5, 70, hem - 1), ink);
      } else if (shirt.id.contains('knight') || shirt.id.contains('datu')) {
        block(Rect.fromLTRB(30, hem - 5, 70, hem - 1), dark(shirt.color));
        block(Rect.fromLTWH(47, hem - 6, 6, 5), const Color(0xffe5c466));
        shape(
          _polygon([
            Offset(44, torsoTop + 9),
            Offset(56, torsoTop + 9),
            Offset(55, torsoTop + 18),
            Offset(50, torsoTop + 22),
            Offset(45, torsoTop + 18),
          ]),
          const Color(0xffe5c466),
        );
      } else if (shirt.id.contains('galaxy')) {
        for (final p in [
          Offset(43, torsoTop + 8),
          Offset(57, torsoTop + 15),
          Offset(40, hem - 7),
          Offset(62, hem - 4),
        ]) {
          line(p - const Offset(1, 0), p + const Offset(1, 0), Colors.white);
          line(p - const Offset(0, 1), p + const Offset(0, 1), Colors.white);
        }
      }
      canvas.restore();
    }
    final pants = itemById(eq['pants'] ?? 'pants-noob');
    if (pants.id != 'pants-noob') {
      final top = female ? 88.0 : 97.0;
      for (final x in [37.0, 63.0]) {
        line(Offset(x, top + 3), Offset(x, 124), light(pants.color), .4);
        if (pants.design == 'cargo') {
          block(Rect.fromLTWH(x - 5, top + 10, 9, 10), pants.color);
          block(Rect.fromLTWH(x - 5, top + 10, 9, 2), light(pants.color));
          canvas.drawCircle(Offset(x, top + 11), .5, Paint()..color = ink);
        } else {
          line(
            Offset(x - 5, top + 3),
            Offset(x - 3, top + 8),
            dark(pants.color),
          );
        }
      }
    }
    final shoes = itemById(eq['shoes'] ?? 'shoes-white');
    if (shoes.id != 'shoes-white') {
      final y = female ? 130.0 : 133.0;
      for (final x in [35.0, 65.0]) {
        if (shoes.design == 'boots') {
          block(Rect.fromLTWH(x - 7, y - 7, 14, 8), shoes.color, 1.3);
          block(Rect.fromLTWH(x - 6, y - 6, 12, 2), dark(shoes.color));
        }
        for (final dy in [1.0, 3.0, 5.0]) {
          line(
            Offset(x - 4, y + dy),
            Offset(x + 4, y + dy - .7),
            const Color(0xfffff5e6),
            .8,
          );
        }
        line(
          Offset(x - 9, 142),
          Offset(x + 9, 142),
          const Color(0xfff2eee6),
          1.4,
        );
      }
    }
    final face = eq['face'] ?? 'face-smile';
    final eyeY = female ? 29.0 : 35.8;
    if (face == 'face-glasses' || face == 'face-cool') {
      for (final x in [female ? 45.0 : 47.0, female ? 55.0 : 55.5]) {
        block(
          Rect.fromLTWH(x - 4.2, eyeY - 4, 8.4, 8),
          face == 'face-cool'
              ? const Color(0xff263449)
              : const Color(0x4448a6c7),
          2,
        );
        line(
          Offset(x - 2.5, eyeY - 2.7),
          Offset(x + 1.5, eyeY - 2.7),
          const Color(0xffb4e2ec),
          .5,
        );
      }
      line(Offset(49, eyeY - 1), Offset(52, eyeY - 1), ink, .8);
    } else if (face == 'face-wink') {
      block(Rect.fromLTWH(52, eyeY - 4, 6.8, 8.2), const Color(0xffffc993), 2);
      final wink = Path()
        ..moveTo(53, eyeY + .8)
        ..quadraticBezierTo(55.2, eyeY - 1.7, 57.3, eyeY + .8);
      canvas.drawPath(
        wink,
        Paint()
          ..color = ink
          ..style = PaintingStyle.stroke
          ..strokeWidth = .8
          ..strokeCap = StrokeCap.round,
      );
    } else if (face == 'face-grin') {
      final mouthY = female ? 36.0 : 43.0;
      shape(
        Path()
          ..moveTo(45, mouthY)
          ..lineTo(56, mouthY)
          ..quadraticBezierTo(55, mouthY + 8, 50.5, mouthY + 8)
          ..quadraticBezierTo(46, mouthY + 8, 45, mouthY)
          ..close(),
        ink,
      );
      block(Rect.fromLTWH(46, mouthY + .6, 9, 2), const Color(0xfffff9e8), .6);
    }
    final hat = itemById(eq['hat'] ?? 'hat-none');
    if (hat.id != 'hat-none') {
      final top = female ? 6.0 : 7.0;
      if (hat.id.contains('crown') || hat.id == 'datu-hat') {
        shape(
          _polygon([
            Offset(30, top + 9),
            Offset(28, top - 3),
            Offset(40, top + 3),
            Offset(50, top - 6),
            Offset(61, top + 3),
            Offset(73, top - 3),
            Offset(70, top + 9),
          ]),
          hat.color,
        );
        block(Rect.fromLTWH(30, top + 7, 40, 4), hat.color);
        for (final x in [38.0, 50.0, 62.0]) {
          block(
            Rect.fromLTWH(x - 1.1, top + 7.5, 2.2, 2.2),
            const Color(0xffd55068),
            .5,
          );
        }
      } else if (hat.id.contains('salakot')) {
        shape(
          Path()
            ..moveTo(21, top + 13)
            ..quadraticBezierTo(32, top + 6, 50, top - 3)
            ..quadraticBezierTo(68, top + 6, 80, top + 13)
            ..quadraticBezierTo(50, top + 19, 21, top + 13)
            ..close(),
          hat.color,
        );
        for (final x in [31.0, 40.0, 60.0, 70.0]) {
          line(Offset(50, top - 1), Offset(x, top + 13), dark(hat.color), .4);
        }
        line(Offset(30, top + 12), Offset(71, top + 12), light(hat.color), .8);
      } else if (hat.id.contains('tophat')) {
        block(Rect.fromLTWH(32, top - 4, 36, 22), hat.color, 2);
        block(Rect.fromLTWH(32, top + 11, 36, 4), const Color(0xffa95768));
        shape(Path()..addOval(Rect.fromLTWH(24, top + 15, 52, 7)), hat.color);
      } else if (hat.id == 'knight-hat') {
        block(Rect.fromLTWH(29, top, 43, 25), hat.color, 7);
        block(Rect.fromLTWH(29, top + 18, 7, 13), hat.color, 1);
        block(Rect.fromLTWH(65, top + 18, 7, 13), hat.color, 1);
        block(Rect.fromLTWH(48, top - 2, 5, 21), light(hat.color), 1);
      } else if (hat.id == 'ninja-hat') {
        block(Rect.fromLTWH(28, top, 44, 20), hat.color, 6);
        block(Rect.fromLTWH(29, top + 19, 6, 18), hat.color, 2);
        block(Rect.fromLTWH(66, top + 19, 6, 18), hat.color, 2);
        block(Rect.fromLTWH(36, eyeY + 6, 29, 9), hat.color, 2);
      } else {
        shape(
          Path()
            ..moveTo(28, top + 14)
            ..lineTo(29, top + 5)
            ..cubicTo(32, top - 4, 66, top - 4, 70, top + 5)
            ..lineTo(72, top + 14)
            ..close(),
          hat.color,
        );
        block(Rect.fromLTWH(28, top + 12, 45, 4), dark(hat.color), 1);
        shape(
          Path()
            ..moveTo(52, top + 14)
            ..quadraticBezierTo(75, top + 11, 81, top + 18)
            ..quadraticBezierTo(68, top + 22, 51, top + 18)
            ..close(),
          hat.color,
        );
        line(Offset(50, top + 1), Offset(50, top + 12), light(hat.color), .5);
        shape(
          _polygon([
            Offset(41, top + 5),
            Offset(42, top + 7),
            Offset(44, top + 7),
            Offset(42.5, top + 8.5),
            Offset(43, top + 10.5),
            Offset(41, top + 9.5),
            Offset(39, top + 10.5),
            Offset(39.5, top + 8.5),
            Offset(38, top + 7),
            Offset(40, top + 7),
          ]),
          const Color(0xffffe7ae),
        );
      }
    }
    canvas.restore();
  }

  @override
  bool shouldRepaint(_CostumeDetails old) => true;
}
