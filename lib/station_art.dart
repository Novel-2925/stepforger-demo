import 'package:flutter/material.dart';

import 'game_data.dart';
import 'avatar_art.dart';

/// Scene artwork and its host are composed separately to preserve image caching.
class StationIllustration extends StatelessWidget {
  const StationIllustration(this.station, {super.key, this.bannerHeight = 42});
  final Station station;
  final double bannerHeight;

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, bounds) {
      final hostHeight = bounds.maxHeight * 84 / 230;
      return Stack(
        children: [
          Positioned.fill(
            child: CustomPaint(painter: StationIllustrationPainter(station)),
          ),
          Positioned(
            left: bounds.maxWidth * 48 / 400,
            bottom: bannerHeight,
            width: hostHeight * 62 / 84,
            height: hostHeight,
            child: NpcCharacter(station: station),
          ),
        ],
      );
    },
  );
}

class StationIllustrationPainter extends CustomPainter {
  StationIllustrationPainter(this.station);
  final Station station;
  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.scale(size.width / 400, size.height / 230);
    const ink = Color(0xff334257);
    final line = Paint()
      ..color = ink
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3
      ..strokeJoin = StrokeJoin.round;
    void rect(double x, double y, double w, double h, Color c, {double r = 2}) {
      final shape = RRect.fromRectAndRadius(
        Rect.fromLTWH(x, y, w, h),
        Radius.circular(r),
      );
      canvas.drawRRect(
        shape,
        Paint()
          ..shader = LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [
              Color.lerp(c, Colors.white, .22)!,
              c,
              Color.lerp(c, Colors.black, .16)!,
            ],
          ).createShader(shape.outerRect),
      );
      canvas.drawRRect(shape, line);
      if (w > 10 && h > 10) {
        canvas.drawLine(
          Offset(x + 3, y + 3),
          Offset(x + w - 3, y + 3),
          Paint()
            ..color = Colors.white.withValues(alpha: .35)
            ..strokeWidth = 1.5,
        );
      }
    }

    void path(Path p, Color c) {
      canvas.drawPath(
        p,
        Paint()
          ..shader = LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [
              Color.lerp(c, Colors.white, .25)!,
              c,
              Color.lerp(c, Colors.black, .2)!,
            ],
          ).createShader(p.getBounds()),
      );
      canvas.drawPath(p, line);
    }

    void window(double x, double y) {
      rect(x - 3, y - 3, 28, 31, const Color(0xffffedce));
      rect(x, y, 22, 25, const Color(0xffb9e5f5));
      canvas.drawLine(Offset(x + 11, y), Offset(x + 11, y + 25), line);
      canvas.drawLine(Offset(x, y + 12), Offset(x + 22, y + 12), line);
    }

    canvas.drawRect(
      const Rect.fromLTWH(0, 0, 400, 230),
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0xff83c9f0), Color(0xffdcf5f5)],
        ).createShader(const Rect.fromLTWH(0, 0, 400, 230)),
    );
    canvas.drawCircle(
      const Offset(350, 35),
      21,
      Paint()..color = const Color(0xffffdf88),
    );
    canvas.drawRect(
      const Rect.fromLTWH(18, 31, 65, 13),
      Paint()..color = Colors.white,
    );
    canvas.drawRect(
      const Rect.fromLTWH(34, 21, 32, 15),
      Paint()..color = Colors.white,
    );
    canvas.drawPath(
      Path()
        ..moveTo(0, 153)
        ..lineTo(90, 120)
        ..lineTo(178, 144)
        ..lineTo(290, 115)
        ..lineTo(400, 152)
        ..lineTo(400, 230)
        ..lineTo(0, 230)
        ..close(),
      Paint()..color = const Color(0xff82cc75),
    );
    canvas.drawPath(
      Path()
        ..moveTo(161, 230)
        ..lineTo(193, 175)
        ..lineTo(221, 175)
        ..lineTo(262, 230)
        ..close(),
      Paint()..color = const Color(0xffedcc9a),
    );
    switch (station.id) {
      case 'home':
        path(
          Path()
            ..moveTo(286, 96)
            ..lineTo(309, 83)
            ..lineTo(309, 178)
            ..lineTo(286, 191)
            ..close(),
          const Color(0xffc5926c),
        );
        rect(108, 183, 182, 10, const Color(0xffad8b75));
        rect(247, 48, 21, 47, const Color(0xffad6c68));
        rect(112, 96, 174, 93, const Color(0xffffd4a6));
        path(
          Path()
            ..moveTo(96, 100)
            ..lineTo(199, 38)
            ..lineTo(303, 100)
            ..close(),
          const Color(0xffe87176),
        );
        rect(181, 131, 38, 58, const Color(0xff7392bf));
        window(129, 119);
        window(241, 119);
        rect(166, 190, 66, 7, const Color(0xffbf9f87));
        rect(157, 198, 84, 7, const Color(0xffc9ac8a));
        rect(150, 206, 98, 6, const Color(0xffdec39c));
        for (final x in [125.0, 151.0, 177.0, 223.0, 249.0, 275.0]) {
          canvas.drawLine(
            Offset(199, 42),
            Offset(x, 96),
            Paint()
              ..color = const Color(0xffbd5a60)
              ..strokeWidth = 1.4,
          );
        }
        rect(99, 98, 201, 7, const Color(0xffc85e5a));
        for (final x in [117.0, 275.0]) {
          rect(x, 106, 5, 81, const Color(0xfff9ebcb));
        }
        for (final x in [124.0, 263.0]) {
          rect(x, 116, 6, 31, const Color(0xff78a293));
        }
        rect(185, 134, 30, 8, const Color(0xffa7d7e1));
        canvas.drawCircle(
          const Offset(211, 163),
          2,
          Paint()..color = const Color(0xffffd66f),
        );
        // A Filipino parol above the front door.
        canvas.drawLine(const Offset(201, 105), const Offset(201, 113), line);
        path(
          Path()
            ..moveTo(201, 111)
            ..lineTo(204, 117)
            ..lineTo(211, 117)
            ..lineTo(206, 122)
            ..lineTo(208, 129)
            ..lineTo(201, 125)
            ..lineTo(194, 129)
            ..lineTo(196, 122)
            ..lineTo(191, 117)
            ..lineTo(198, 117)
            ..close(),
          const Color(0xffffdc7b),
        );
        for (final x in [45.0, 59.0, 73.0]) {
          rect(x, 155, 5, 35, const Color(0xfffff6df));
        }
        rect(40, 165, 44, 5, const Color(0xfffff6df));
        for (final x in [308.0, 323.0, 338.0]) {
          rect(x, 163, 6, 35, const Color(0xfffff6df));
        }
        rect(302, 175, 45, 5, const Color(0xfffff6df));
        break;
      case 'school':
        path(
          Path()
            ..moveTo(327, 77)
            ..lineTo(344, 67)
            ..lineTo(344, 182)
            ..lineTo(327, 192)
            ..close(),
          const Color(0xffc2a76f),
        );
        rect(72, 190, 259, 7, const Color(0xffad9b81));
        rect(75, 77, 252, 115, const Color(0xfff9dfa1));
        rect(67, 63, 268, 14, const Color(0xff5d91c7));
        rect(162, 47, 77, 145, const Color(0xff86b0d9));
        path(
          Path()
            ..moveTo(153, 48)
            ..lineTo(201, 21)
            ..lineTo(248, 48)
            ..close(),
          const Color(0xffe87578),
        );
        for (final x in [94.0, 129.0, 254.0, 289.0]) {
          window(x, 91);
          window(x, 138);
        }
        rect(184, 144, 34, 48, const Color(0xff3f648b));
        canvas.drawCircle(
          const Offset(201, 66),
          12,
          Paint()..color = const Color(0xfffff8df),
        );
        canvas.drawLine(const Offset(201, 58), const Offset(201, 67), line);
        canvas.drawLine(const Offset(201, 67), const Offset(207, 67), line);
        break;
      case 'barangay':
        path(
          Path()
            ..moveTo(304, 83)
            ..lineTo(321, 74)
            ..lineTo(321, 182)
            ..lineTo(304, 192)
            ..close(),
          const Color(0xff8fb89a),
        );
        rect(97, 83, 207, 108, const Color(0xffd8efcf));
        path(
          Path()
            ..moveTo(81, 84)
            ..lineTo(201, 37)
            ..lineTo(320, 84)
            ..close(),
          const Color(0xff5cae8f),
        );
        rect(99, 88, 203, 27, const Color(0xfff6fae6));
        window(117, 130);
        window(261, 130);
        rect(180, 133, 42, 58, const Color(0xff598b82));
        for (final x in [151.0, 233.0]) {
          rect(x, 115, 12, 76, const Color(0xfffffbe9));
        }
        rect(164, 193, 75, 6, const Color(0xffb2b5ac));
        rect(155, 201, 93, 6, const Color(0xffb2b5ac));
        rect(337, 51, 3, 139, ink);
        rect(340, 52, 40, 15, const Color(0xff427bd3));
        rect(340, 67, 40, 15, const Color(0xffdf626a));
        path(
          Path()
            ..moveTo(340, 52)
            ..lineTo(359, 67)
            ..lineTo(340, 82)
            ..close(),
          Colors.white,
        );
        canvas.drawCircle(
          const Offset(346, 67),
          3,
          Paint()..color = const Color(0xffffd44d),
        );
        canvas.drawCircle(
          const Offset(201, 71),
          9,
          Paint()..color = const Color(0xffffe6a0),
        );
        break;
      case 'church':
        path(
          Path()
            ..moveTo(286, 104)
            ..lineTo(305, 94)
            ..lineTo(305, 182)
            ..lineTo(286, 192)
            ..close(),
          const Color(0xffb2a0c6),
        );
        rect(119, 104, 167, 88, const Color(0xffeee2f6));
        path(
          Path()
            ..moveTo(107, 105)
            ..lineTo(202, 48)
            ..lineTo(298, 105)
            ..close(),
          const Color(0xffa582bb),
        );
        rect(89, 64, 43, 128, const Color(0xffd4c3e5));
        path(
          Path()
            ..moveTo(83, 65)
            ..lineTo(110, 31)
            ..lineTo(138, 65)
            ..close(),
          const Color(0xffa582bb),
        );
        rect(108, 10, 4, 25, ink);
        rect(101, 18, 18, 4, ink);
        rect(100, 75, 20, 25, const Color(0xfff8e7b7), r: 10);
        rect(186, 138, 32, 54, const Color(0xff7c6693), r: 15);
        for (final x in [144.0, 239.0]) {
          rect(x, 116, 20, 35, const Color(0xff9dcfe6), r: 10);
        }
        canvas.drawCircle(
          const Offset(201, 98),
          12,
          Paint()..color = const Color(0xffe8bfcf),
        );
        canvas.drawCircle(const Offset(201, 98), 12, line);
        rect(175, 197, 55, 6, const Color(0xffb8acc1));
        rect(168, 205, 69, 6, const Color(0xffb8acc1));
        break;
      default:
        canvas.drawPath(
          Path()
            ..moveTo(30, 155)
            ..quadraticBezierTo(115, 116, 190, 157)
            ..quadraticBezierTo(280, 190, 385, 152)
            ..lineTo(400, 230)
            ..lineTo(24, 230)
            ..close(),
          Paint()..color = const Color(0xff48c6ce),
        );
        rect(99, 99, 62, 58, const Color(0xffb78856));
        for (final y in [110.0, 121.0, 132.0, 143.0]) {
          canvas.drawLine(
            Offset(101, y),
            Offset(159, y),
            Paint()
              ..color = const Color(0xff9c724b)
              ..strokeWidth = 1,
          );
        }
        path(
          Path()
            ..moveTo(84, 101)
            ..lineTo(131, 67)
            ..lineTo(177, 101)
            ..close(),
          const Color(0xffdcc485),
        );
        rect(118, 123, 23, 34, const Color(0xff5c7c67));
        path(
          Path()
            ..moveTo(199, 166)
            ..quadraticBezierTo(250, 124, 309, 161)
            ..lineTo(309, 176)
            ..lineTo(199, 180)
            ..close(),
          const Color(0xffc9915d),
        );
        for (final x in [199.0, 236.0, 273.0, 309.0]) {
          rect(x, 145, 3, 29, const Color(0xff9a653e));
        }
        canvas.drawArc(
          const Rect.fromLTWH(198, 130, 115, 40),
          3.14,
          3.14,
          false,
          line,
        );
        rect(48, 144, 30, 26, const Color(0xff83b5a2));
    }
    for (final x in [26.0, 364.0]) {
      rect(x, 139, 11, 47, const Color(0xffad8056));
      rect(x - 16, 99, 44, 51, const Color(0xff429d66), r: 13);
      rect(x - 9, 86, 30, 32, const Color(0xff70bc78), r: 12);
    }
    // Shared foreground details keep the buildings grounded in their settings.
    for (final y in [215.0, 225.0]) {
      rect(184 - (y - 215) / 2, y, 38 + (y - 215), 4, const Color(0xffddbd91));
    }
    for (final x in [100.0, 285.0]) {
      canvas.drawOval(
        Rect.fromLTWH(x - 7, 198, 33, 6),
        Paint()..color = const Color(0x22304835),
      );
      rect(x, 184, 18, 15, const Color(0xffbd7351));
      rect(x - 2, 181, 22, 5, const Color(0xffd88c61));
      for (final dx in [1.0, 9.0, 17.0]) {
        rect(x + dx - 5, 168 - dx % 3, 10, 14, const Color(0xff4d9867), r: 4);
        canvas.drawCircle(
          Offset(x + dx, 168 - dx % 3),
          3,
          Paint()..color = const Color(0xffffd290),
        );
      }
    }
    switch (station.id) {
      case 'school':
        rect(82, 176, 64, 7, const Color(0xffb78558));
        rect(87, 183, 5, 14, const Color(0xff7e614a));
        rect(135, 183, 5, 14, const Color(0xff7e614a));
        rect(177, 98, 49, 16, const Color(0xfff8edc7));
        rect(181, 102, 18, 8, const Color(0xff6c9d9a));
        rect(204, 102, 18, 8, const Color(0xff6c9d9a));
      case 'barangay':
        rect(176, 92, 48, 19, const Color(0xffb7d8b0));
        canvas.drawCircle(
          const Offset(200, 102),
          7,
          Paint()..color = const Color(0xffe7c66b),
        );
        rect(240, 160, 25, 22, const Color(0xff64876f));
        rect(242, 162, 21, 12, const Color(0xffffefd2));
      case 'church':
        for (final x in [145.0, 240.0]) {
          canvas.drawLine(Offset(x + 9, 118), Offset(x + 9, 147), line);
          canvas.drawLine(Offset(x + 1, 133), Offset(x + 17, 133), line);
        }
        rect(89, 102, 43, 4, const Color(0xffb3a1c6));
        rect(84, 187, 207, 6, const Color(0xffc4b4cf));
      case 'libuacan':
        for (final x in [50.0, 170.0, 330.0]) {
          for (final dx in [0.0, 6.0, 12.0]) {
            rect(x + dx, 170, 3, 24, const Color(0xff4f8e67));
          }
        }
        for (final x in [175.0, 245.0, 322.0]) {
          canvas.drawOval(
            Rect.fromLTWH(x, 193, 23, 9),
            Paint()..color = const Color(0xff91c3c2),
          );
        }
      default:
        break;
    }
    canvas.restore();
  }

  @override
  bool shouldRepaint(StationIllustrationPainter old) =>
      old.station.id != station.id;
}
