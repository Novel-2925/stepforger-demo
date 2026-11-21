import 'localization.dart';

import 'package:flutter/material.dart';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter_tts/flutter_tts.dart';

import 'game_controller.dart';

class ReadAloud extends StatefulWidget {
  const ReadAloud({
    super.key,
    required this.game,
    required this.text,
    this.themed = false,
  });
  final GameController game;
  final String text;
  final bool themed;
  @override
  State<ReadAloud> createState() => _ReadAloudState();
}

class _ReadAloudState extends State<ReadAloud> {
  final FlutterTts tts = FlutterTts();
  bool playing = false, paused = false;
  String? message;
  late String _language;
  int _request = 0;
  @override
  void initState() {
    super.initState();
    _language = widget.game.language;
    tts.setCompletionHandler(() {
      if (mounted) {
        setState(() {
          playing = false;
          paused = false;
        });
      }
    });
    tts.setErrorHandler((_) {
      if (mounted) {
        setState(() {
          playing = false;
          message = widget.game.language == 'fil'
              ? 'Hindi magamit ang boses ng device.'
              : 'Device speech is unavailable.';
        });
      }
    });
  }

  @override
  void didUpdateWidget(ReadAloud old) {
    super.didUpdateWidget(old);
    if (old.text != widget.text ||
        _language != widget.game.language ||
        !widget.game.readAloud) {
      _language = widget.game.language;
      _request++;
      tts.stop().catchError((_) => null);
      playing = paused = false;
    }
  }

  Future<void> play({bool replay = false}) async {
    final request = ++_request;
    final text = widget.text;
    try {
      final fil = widget.game.language == 'fil';
      var locale = fil ? 'fil-PH' : 'en-US';
      if (await tts.isLanguageAvailable(locale) != true) {
        locale = fil ? 'tl-PH' : 'en-GB';
        if (await tts.isLanguageAvailable(locale) != true) {
          final voices = await tts.getVoices;
          if (voices is List && voices.isNotEmpty && voices.first is Map) {
            final voice = Map<String, dynamic>.from(voices.first as Map);
            locale = (voice['locale'] ?? 'en-US').toString();
            if (voice['name'] != null) {
              await tts.setVoice({
                'name': voice['name'].toString(),
                'locale': locale,
              });
            }
          } else {
            // Let the device choose its default available voice for the same text.
            locale = 'en-US';
          }
        }
      }
      if (!paused || replay) await tts.stop();
      await tts.setLanguage(locale);
      // Web uses the browser multiplier directly; Android doubles this value.
      // Keep both near a natural conversational pace instead of 0.45x on web.
      await tts.setSpeechRate(kIsWeb ? 1.0 : .55);
      await tts.setPitch(1.0);
      if (!mounted || request != _request) return;
      await tts.speak(text);
      if (mounted) {
        setState(() {
          playing = true;
          paused = false;
          message = null;
        });
      }
    } catch (_) {
      if (mounted) {
        setState(
          () => message = widget.game.language == 'fil'
              ? 'Hindi sinusuportahan ang pagbasa nang malakas sa device na ito.'
              : 'Read Aloud is unavailable on this device.',
        );
      }
    }
  }

  Future<void> pause() async {
    try {
      await tts.pause();
      if (mounted) {
        setState(() {
          playing = false;
          paused = true;
        });
      }
    } catch (_) {
      if (mounted) {
        setState(
          () => message = widget.game.language == 'fil'
              ? 'Hindi sinusuportahan ang pag-pause sa device na ito.'
              : 'Pause is unavailable on this device.',
        );
      }
    }
  }

  @override
  void dispose() {
    tts.stop().catchError((_) => null);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (!widget.game.readAloud) return const SizedBox.shrink();
    final fil = widget.game.language == 'fil';
    final controls = Padding(
      padding: const EdgeInsets.symmetric(vertical: 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _controls([
            OutlinedButton.icon(
              onPressed: playing ? null : () => play(),
              icon: const Icon(Icons.volume_up),
              label: GameText(
                paused
                    ? (fil ? 'Ituloy' : 'Resume')
                    : (fil ? 'Basahin' : 'Read Aloud'),
              ),
            ),
            IconButton(
              tooltip: fil ? 'I-pause' : 'Pause',
              onPressed: playing ? pause : null,
              icon: const Icon(Icons.pause),
            ),
            IconButton(
              tooltip: fil ? 'Ulitin' : 'Replay',
              onPressed: () => play(replay: true),
              icon: const Icon(Icons.replay),
            ),
          ]),
          if (message != null)
            GameText(
              message!,
              style: TextStyle(
                fontSize: 12,
                color: widget.themed ? Colors.white : null,
              ),
            ),
        ],
      ),
    );
    if (!widget.themed) return controls;
    return Theme(
      data: Theme.of(context).copyWith(
        outlinedButtonTheme: OutlinedButtonThemeData(
          style: OutlinedButton.styleFrom(
            foregroundColor: const Color(0xffa0f1dc),
            disabledForegroundColor: const Color(0xff91a9a5),
            side: const BorderSide(color: Color(0xff79bfae)),
            textStyle: const TextStyle(
              fontFamily: 'Poppins',
              fontSize: 12,
              fontWeight: FontWeight.w600,
            ),
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
            ),
          ),
        ),
        iconButtonTheme: IconButtonThemeData(
          style: IconButton.styleFrom(
            foregroundColor: const Color(0xffa0f1dc),
            disabledForegroundColor: const Color(0xff91a9a5),
          ),
        ),
        textTheme: Theme.of(context).textTheme
            .apply(bodyColor: Colors.white, displayColor: Colors.white),
      ),
      child: controls,
    );
  }

  Widget _controls(List<Widget> buttons) => widget.themed
      ? Row(
          children: [
            Expanded(child: buttons.first),
            const SizedBox(width: 6),
            ...buttons.skip(1),
          ],
        )
      : Wrap(
          spacing: 6,
          runSpacing: 8,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: buttons,
        );
}
