import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'game_controller.dart';
import 'game_data.dart';
import 'story_dialogue.dart';

class Tutorials {
  static Map<String, dynamic> data = {};
  static Map<String, dynamic> guide = {};
  static Map<String, dynamic> scenes = {};
  static Map<String, dynamic> station(String id, bool fil) {
    final source = Map<String, dynamic>.from(data[id] as Map? ?? {});
    return fil
        ? {
            ...source,
            ...Map<String, dynamic>.from(source['tagalog'] as Map? ?? {}),
          }
        : source;
  }

  static Map<String, dynamic> guideFor(bool fil) =>
      fil ? Map<String, dynamic>.from(guide['tagalog'] as Map) : guide;
  static Future<void> load() async {
    scenes = jsonDecode(
      await rootBundle.loadString('assets/story_scenes.json'),
    ) as Map<String, dynamic>;
    data = jsonDecode(
      await rootBundle.loadString('assets/tutorials.json'),
    ) as Map<String, dynamic>;
    guide = jsonDecode(
      await rootBundle.loadString('assets/forge_guide.json'),
    ) as Map<String, dynamic>;
  }
}

class StationTutorial extends StatelessWidget {
  const StationTutorial({
    super.key,
    required this.game,
    required this.station,
    required this.onContinue,
    this.mode = GameMode.easy,
  });
  final GameController game;
  final Station station;
  final VoidCallback onContinue;
  final GameMode mode;
  @override
  Widget build(BuildContext context) => StoryDialogue(
    game: game,
    station: station,
    sceneId: '${station.id}:mode:${mode.name}',
    onComplete: onContinue,
    finishLabel: game.language == 'fil'
        ? 'Magpatuloy sa mga tanong'
        : 'Continue to questions',
  );
}
