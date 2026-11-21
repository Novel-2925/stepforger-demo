import 'package:flutter/material.dart';

import 'game_controller.dart';
import 'game_data.dart';
import 'challenge_screens.dart';
import 'wardrobe_screen.dart';

class LevelScreen extends StatelessWidget {
  const LevelScreen({
    super.key,
    required this.game,
    required this.station,
    required this.mode,
    required this.index,
    required this.boost,
  });
  final GameController game;
  final Station station;
  final GameMode mode;
  final int index;
  final bool boost;
  @override
  Widget build(BuildContext context) =>
      ChallengeScreen(game: game, station: station, mode: mode);
}

class ShopScreen extends StatelessWidget {
  const ShopScreen({super.key, required this.game});
  final GameController game;
  @override
  Widget build(BuildContext context) => WardrobeScreen(game: game);
}

class LockerScreen extends StatelessWidget {
  const LockerScreen({super.key, required this.game});
  final GameController game;
  @override
  Widget build(BuildContext context) => WardrobeScreen(game: game);
}
