import 'dart:convert';
import 'dart:math';

import 'package:flutter/services.dart';

import 'game_data.dart';

String challengeKey(String station, GameMode mode) =>
    '$station:${mode.name}:100';
int masteryRequired(int total) => (total * .6).ceil();
int masteryScore(Map<String, dynamic> attempt) {
  final total = (attempt['questions'] as List).length;
  final correct = (attempt['answers'] as List)
      .where((a) => a['correct'] == true)
      .length;
  return total == 0 ? 0 : (5 * correct / total).floor();
}

bool difficultyUnlocked(
  Map<String, int> progress,
  String station,
  GameMode mode,
) =>
    mode == GameMode.easy ||
    (progress[challengeKey(station, GameMode.values[mode.index - 1])] ?? 0) >=
        3;

class QuestionBank {
  static Map<String, dynamic> hints = {};
  static String hint(Map question, bool fil) =>
      hints[question['id']]?[fil ? 'fil' : 'en']?.toString() ??
      (fil
          ? 'Basahin muli ang problema. Aling mga dami ang kailangan mong gamitin?'
          : 'Read the problem again. Which quantities do you need to use?');
  static Map<String, dynamic> data = {};
  static final Map<String, Map> _byId = {};
  static Map<String, dynamic> display(Map question, bool fil) {
    final source = _byId[question['id']] ?? question;
    final originalOptions = List<String>.from(source['options'] as List);
    final options = (question['options'] as List).asMap().entries.map((entry) {
      final index = originalOptions.indexOf(entry.value.toString());
      return fil && index >= 0
          ? (source['optionsFil'] as List)[index].toString()
          : entry.value.toString();
    }).toList();
    return {
      'text': source[fil ? 'fil' : 'en'].toString(),
      'options': options,
      'explanation': source[fil ? 'explanationFil' : 'explanation'].toString(),
    };
  }

  static bool hasUnanswered(
    String station,
    GameMode mode,
    List<String> answered,
  ) => (data[station][mode.name] as List).any(
    (q) => !answered.contains(q['id']),
  );
  static Future<void> load() async {
    hints = jsonDecode(
      await rootBundle.loadString('assets/question_hints.json'),
    ) as Map<String, dynamic>;
    data = jsonDecode(
      await rootBundle.loadString('assets/question_bank.json'),
    ) as Map<String, dynamic>;
    _byId.clear();
    for (final station in data.values) {
      for (final questions in (station as Map).values) {
        for (final q in questions as List) {
          _byId[q['id'].toString()] = q as Map;
        }
      }
    }
  }

  static Map<String, dynamic> attempt(
    String station,
    GameMode mode, [
    Map<String, dynamic>? previous,
    List<String> answeredQuestionIds = const [],
  ]) {
    final used =
        ((previous?['questions'] as List?) ?? []).map((q) => q['id']).toSet()
          ..addAll(answeredQuestionIds);
    final questions =
        (data[station][mode.name] as List)
            .where((q) => !used.contains(q['id']))
            .map((q) {
              final options = List<String>.from(q['options'] as List);
              return <String, dynamic>{
                ...Map<String, dynamic>.from(q as Map),
                'options': options,
              };
            })
            .toList()
          ..shuffle();
    final startedAt = max(
      DateTime.now().millisecondsSinceEpoch,
      ((previous?['startedAt'] as num?)?.toInt() ?? 0) + 1,
    );
    return {
      'id': '$startedAt-${Random().nextInt(1000000)}',
      'stationId': station,
      'mode': mode.name,
      'questions': questions.take(5).toList(),
      'answers': <dynamic>[],
      'finished': false,
      'startedAt': startedAt,
    };
  }
}
