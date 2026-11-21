import 'package:flutter/material.dart';

import 'game_controller.dart';

class GameScope extends InheritedNotifier<GameController> {
  const GameScope({
    super.key,
    required GameController game,
    required super.child,
  }) : super(notifier: game);
  static GameController? maybeOf(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<GameScope>()?.notifier;
}
