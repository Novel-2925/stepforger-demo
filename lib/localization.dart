import 'package:flutter/material.dart';

import 'interface_strings.dart';

final appLocale = ValueNotifier<String>('en');
String translateInterface(String text) {
  if (appLocale.value != 'fil') return text;
  final translated = interfaceStrings[text.toLowerCase()];
  if (translated != null) {
    return text == text.toUpperCase() ? translated.toUpperCase() : translated;
  }
  var result = text;
  for (final entry in const {
    'coins': 'barya',
    'energy': 'enerhiya',
    'cleared': 'natapos',
    'unlocked': 'bukas',
    'stations': 'istasyon',
    'level': 'antas',
    'points': 'puntos',
    'correct': 'tama',
    'incorrect': 'mali',
  }.entries) {
    result = result.replaceAll(
      RegExp('\\b${entry.key}\\b', caseSensitive: false),
      entry.value,
    );
  }
  return result;
}

/// Text stays reactive even on an already-open navigation route or dialogue.
class GameText extends StatelessWidget {
  const GameText(
    this.data, {
    super.key,
    this.style,
    this.textAlign,
    this.maxLines,
    this.overflow,
    this.softWrap,
    this.semanticsLabel,
    this.localize = true,
  });
  final String data;
  final TextStyle? style;
  final TextAlign? textAlign;
  final int? maxLines;
  final TextOverflow? overflow;
  final bool? softWrap;
  final String? semanticsLabel;
  final bool localize;
  @override
  Widget build(BuildContext context) => ValueListenableBuilder<String>(
    valueListenable: appLocale,
    builder: (_, _, _) => Text(
      localize ? translateInterface(data) : data,
      style: style,
      textAlign: textAlign,
      maxLines: maxLines,
      overflow: overflow,
      softWrap: softWrap,
      semanticsLabel: semanticsLabel,
    ),
  );
}
