import 'localization.dart';

import 'dart:async';

import 'package:flutter/material.dart';

import 'game_controller.dart';
import 'game_data.dart';
import 'avatar_art.dart';
import 'game_scope.dart';
import 'read_aloud.dart';

// A high-contrast, block-world palette inspired by Roblox experiences.
const ink = Color(0xff191b1d),
    cream = Color(0xffe9eef2),
    green = Color(0xff00a95c),
    blue = Color(0xff00a2ff),
    yellow = Color(0xffffc800),
    red = Color(0xffe2231a),
    steel = Color(0xff393b3d),
    panel = Color(0xfff7f7f8);

class StepButton extends StatelessWidget {
  const StepButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.color = blue,
    this.icon,
    this.big = false,
    this.polished = false,
    this.labelFontSize,
  });
  final String label;
  final VoidCallback? onPressed;
  final Color color;
  final IconData? icon;
  final bool big;
  final bool polished;
  final double? labelFontSize;
  @override
  Widget build(BuildContext context) => SizedBox(
    height: big ? 64 : 50,
    child: polished
        ? ElevatedButton.icon(
            onPressed: onPressed == null
                ? null
                : () {
                    GameScope.maybeOf(context)?.playEffect('click');
                    onPressed!();
                  },
            icon: icon == null ? const SizedBox.shrink() : Icon(icon, size: 25),
            label: GameText(label.toUpperCase()),
            style: ButtonStyle(
              animationDuration: const Duration(milliseconds: 180),
              backgroundColor: WidgetStateProperty.resolveWith(
                (states) => states.contains(WidgetState.hovered)
                    ? Color.lerp(color, Colors.white, .16)
                    : color,
              ),
              foregroundColor: const WidgetStatePropertyAll(Colors.white),
              elevation: WidgetStateProperty.resolveWith(
                (states) => states.contains(WidgetState.hovered) ? 10 : 5,
              ),
              shadowColor: const WidgetStatePropertyAll(Color(0x99122b36)),
              shape: WidgetStatePropertyAll(
                RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16),
                  side: BorderSide(color: Colors.white.withValues(alpha: .5)),
                ),
              ),
              textStyle: WidgetStatePropertyAll(
                TextStyle(
                  fontFamily: 'Poppins',
                  fontSize: labelFontSize ?? 19,
                  fontWeight: FontWeight.w600,
                  letterSpacing: 1.5,
                  shadows: [
                    Shadow(
                      color: Color(0x66122835),
                      blurRadius: 3,
                      offset: Offset(0, 1),
                    ),
                  ],
                ),
              ),
            ),
          )
        : Container(
            decoration: BoxDecoration(
              color: onPressed == null
                  ? const Color(0xff9b9b9b)
                  : _darken(color),
              borderRadius: BorderRadius.circular(7),
              border: Border.all(color: ink, width: 2),
            ),
            padding: const EdgeInsets.only(bottom: 5),
            child: ElevatedButton.icon(
              onPressed: onPressed == null
                  ? null
                  : () {
                      GameScope.maybeOf(context)?.playEffect('click');
                      onPressed!();
                    },
              icon: icon == null ? const SizedBox.shrink() : Icon(icon),
              label: GameText(label.toUpperCase()),
              style: ElevatedButton.styleFrom(
                backgroundColor: color,
                disabledBackgroundColor: const Color(0xffb7b7b7),
                foregroundColor: color.computeLuminance() > .6
                    ? ink
                    : Colors.white,
                disabledForegroundColor: Colors.white70,
                textStyle: TextStyle(
                  fontSize: big ? 19 : 14,
                  fontWeight: FontWeight.w900,
                  letterSpacing: .7,
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(4),
                ),
                elevation: 0,
              ),
            ),
          ),
  );
}

Color _darken(Color color) => Color.lerp(color, Colors.black, .22)!;

class GameScaffold extends StatelessWidget {
  const GameScaffold({
    super.key,
    required this.child,
    this.title,
    this.back,
    this.scene = false,
  });
  final Widget child;
  final String? title;
  final VoidCallback? back;
  final bool scene;
  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: cream,
    appBar: title == null && GameScope.maybeOf(context) == null
        ? null
        : AppBar(
            backgroundColor: steel,
            surfaceTintColor: steel,
            foregroundColor: Colors.white,
            leading: back == null
                ? null
                : IconButton(
                    onPressed: back,
                    icon: const Icon(Icons.arrow_back_rounded),
                  ),
            title: GameText(
              title ?? 'StepForger',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontWeight: FontWeight.w900,
                letterSpacing: .5,
              ),
            ),
            actions: [
              if (GameScope.maybeOf(context) case final game?) ...[
                DropdownButtonHideUnderline(
                  child: DropdownButton<String>(
                    value: game.language,
                    dropdownColor: steel,
                    style: const TextStyle(color: Colors.white),
                    items: const [
                      DropdownMenuItem(value: 'en', child: GameText('English')),
                      DropdownMenuItem(
                        value: 'fil',
                        child: GameText('Tagalog'),
                      ),
                    ],
                    onChanged: (v) {
                      if (v != null) game.setLanguage(v);
                    },
                  ),
                ),
                IconButton(
                  tooltip: translateInterface('Read Aloud'),
                  onPressed: () {
                    final texts = <String>[];
                    void collect(Element element) {
                      if (element.widget is Text) {
                        final text = (element.widget as Text).data;
                        if (text != null && text.isNotEmpty) texts.add(text);
                      }
                      element.visitChildElements(collect);
                    }

                    context.visitChildElements(collect);
                    showModalBottomSheet<void>(
                      context: context,
                      isScrollControlled: true,
                      builder: (sheet) => SafeArea(
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const GameText('In-app Read Aloud'),
                              ReadAloud(game: game, text: texts.join('. ')),
                              SwitchListTile(
                                title: const GameText('Read Aloud'),
                                value: game.readAloud,
                                onChanged: (v) {
                                  game.setReadAloud(v);
                                  Navigator.pop(sheet);
                                },
                              ),
                              TextButton(
                                onPressed: () => Navigator.pop(sheet),
                                child: const GameText('Close'),
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                  icon: const Icon(Icons.volume_up),
                ),
              ],
            ],
          ),
    body: SafeArea(
      child: scene ? SceneBackdrop(child: child) : BlockBackdrop(child: child),
    ),
  );
}

class SceneBackdrop extends StatelessWidget {
  const SceneBackdrop({super.key, required this.child});
  final Widget child;
  @override
  Widget build(BuildContext context) => Stack(
    fit: StackFit.expand,
    children: [
      Image.asset('assets/graphics/village_background.png', fit: BoxFit.cover),
      Container(color: Colors.white.withValues(alpha: .06)),
      child,
    ],
  );
}

class PlayerHud extends StatelessWidget {
  const PlayerHud({super.key, required this.game, this.showEnergy = true});
  final GameController game;
  final bool showEnergy;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
    decoration: BoxDecoration(
      color: steel.withValues(alpha: .94),
      border: Border.all(color: Colors.white, width: 2),
      borderRadius: BorderRadius.circular(7),
    ),
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        const Icon(Icons.face, color: Colors.white),
        const SizedBox(width: 5),
        GameText(
          game.playerName ?? 'Player',
          localize: false,
          style: const TextStyle(
            color: Colors.white,
            fontWeight: FontWeight.w900,
          ),
        ),
        const SizedBox(width: 12),
        const Icon(Icons.monetization_on, color: yellow),
        GameText(
          ' ${game.coins}',
          style: const TextStyle(
            color: Colors.white,
            fontWeight: FontWeight.w900,
          ),
        ),
        if (showEnergy) ...[
          const SizedBox(width: 10),
          const Icon(Icons.bolt, color: blue),
          GameText(
            ' ${game.energy}',
            style: const TextStyle(
              color: Colors.white,
              fontWeight: FontWeight.w900,
            ),
          ),
        ],
      ],
    ),
  );
}

class CharacterArtwork extends StatelessWidget {
  const CharacterArtwork({super.key, required this.gender, this.height = 260});
  final String? gender;
  final double height;
  @override
  Widget build(BuildContext context) =>
      AvatarArt(equipped: defaultEquipped, gender: gender, size: height / 1.35);
}

class BlockBackdrop extends StatelessWidget {
  const BlockBackdrop({super.key, required this.child});
  final Widget child;
  @override
  Widget build(BuildContext context) => CustomPaint(
    painter: _StudPainter(),
    child: SizedBox.expand(child: child),
  );
}

class _StudPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = const Color(0xffdbe2e8);
    const gap = 44.0;
    for (double y = 12; y < size.height; y += gap) {
      for (double x = 12; x < size.width; x += gap) {
        canvas.drawRect(Rect.fromLTWH(x, y, 7, 7), paint);
      }
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class StepForgeLogo extends StatelessWidget {
  const StepForgeLogo({
    super.key,
    this.compact = false,
    this.showMark = true,
    this.titleStyle,
  });
  final bool compact;
  final bool showMark;
  final TextStyle? titleStyle;
  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      if (showMark) ...[
        Transform.rotate(
          angle: -.16,
          child: Container(
            width: compact ? 34 : 72,
            height: compact ? 34 : 72,
            color: red,
            alignment: Alignment.center,
            child: Container(
              width: compact ? 12 : 25,
              height: compact ? 12 : 25,
              color: cream,
            ),
          ),
        ),
        SizedBox(width: compact ? 10 : 18),
      ] else
        SizedBox(height: compact ? 34 : 72),
      GameText(
        'STEPFORGER',
        style: TextStyle(
          fontSize: compact ? 22 : 39,
          fontWeight: FontWeight.w900,
          letterSpacing: compact ? .4 : 1.2,
          color: ink,
        ).merge(titleStyle),
      ),
    ],
  );
}

void showMessage(BuildContext context, String message) =>
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: GameText(message), behavior: SnackBarBehavior.floating),
    );

class AvatarView extends StatelessWidget {
  const AvatarView({super.key, required this.game, this.size = 130});
  final GameController game;
  final double size;
  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: game,
    builder: (_, _) => AvatarArt(
      equipped: game.equipped,
      gender: game.gender,
      avatarId: game.avatarId,
      size: size,
    ),
  );
}

Future<T?> push<T>(BuildContext context, Widget page, {String? routeName}) =>
    Navigator.of(context).push<T>(
      MaterialPageRoute(
        settings: RouteSettings(name: routeName),
        builder: (_) => page,
      ),
    );
