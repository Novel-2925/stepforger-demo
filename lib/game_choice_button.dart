import 'package:flutter/material.dart';

import 'localization.dart';
import 'ui.dart';

/// Raised block button shared by the four answer choices.
class GameChoiceButton extends StatefulWidget {
  const GameChoiceButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.selected = false,
    this.color = blue,
    this.height = 80,
  });
  final String label;
  final VoidCallback? onPressed;
  final bool selected;
  final Color color;
  final double height;
  @override
  State<GameChoiceButton> createState() => _GameChoiceButtonState();
}

class _GameChoiceButtonState extends State<GameChoiceButton> {
  bool hovering = false, pressed = false, focused = false;
  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    selected: widget.selected,
    enabled: widget.onPressed != null,
    child: AnimatedContainer(
      duration: const Duration(milliseconds: 100),
      transform: Matrix4.translationValues(0, pressed ? 3 : 0, 0),
      decoration: BoxDecoration(
        color: Color.lerp(
          widget.color,
          Colors.white,
          widget.selected
              ? .22
              : hovering
              ? .1
              : 0,
        ),
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: Colors.black, width: 2),
        boxShadow: [
          BoxShadow(
            color: const Color(0xff07547a),
            offset: Offset(0, pressed ? 1 : 5),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(4),
          onTap: widget.onPressed,
          onHover: (value) => setState(() => hovering = value),
          onHighlightChanged: (value) => setState(() => pressed = value),
          onFocusChange: (value) => setState(() => focused = value),
          child: Container(
            height: widget.height,
            alignment: Alignment.center,
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(
              border: Border.all(
                color: focused || widget.selected
                    ? Colors.white
                    : Colors.transparent,
                width: 2,
              ),
              borderRadius: BorderRadius.circular(4),
            ),
            child: GameText(
              widget.label,
              localize: false,
              textAlign: TextAlign.center,
              style: const TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.w800,
                fontSize: 15,
              ),
            ),
          ),
        ),
      ),
    ),
  );
}
