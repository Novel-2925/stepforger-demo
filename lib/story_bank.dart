import 'dart:convert';
import 'dart:math';

import 'package:flutter/services.dart';

import 'game_data.dart';

class StoryQuestion {
  StoryQuestion(this.lines, this.options, this.answer);
  final List<String> lines, options;
  final int answer;
}

class StoryBank {
  static Map<String, dynamic>? _data;
  static Future<void> load() async => _data ??= jsonDecode(
    await rootBundle.loadString('assets/story_bank.json'),
  ) as Map<String, dynamic>;
  static StoryQuestion question(String station, GameMode mode, int level) {
    final bank = _data![station]![mode.name] as Map<String, dynamic>;
    final versions = (bank['levels'] as List)[level] as List;
    final picked =
        versions[Random().nextInt(versions.length)] as Map<String, dynamic>;
    final rawOptions = (picked['options'] as List)
        .map((e) => e.toString())
        .toList();
    final correct = rawOptions[(picked['answer'] as num).toInt()];
    rawOptions.shuffle();
    return StoryQuestion(
      (picked['lines'] as List).map((e) => e.toString()).toList(),
      rawOptions,
      rawOptions.indexOf(correct),
    );
  }

  static String speaker(String station, GameMode mode) =>
      _data![station]![mode.name]['speaker'].toString();
  static String intro(String station, GameMode mode) =>
      _data![station]![mode.name]['intro'].toString();
}
