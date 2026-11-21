import 'package:flutter/material.dart';

import 'game_controller.dart';
import 'station_tutorial.dart';
import 'read_aloud.dart';
import 'ui.dart';
import 'localization.dart';

class ForgeGuide extends StatefulWidget {
  const ForgeGuide({
    super.key,
    required this.game,
    required this.onComplete,
    this.onExit,
    this.help = false,
  });
  final GameController game;
  final VoidCallback onComplete;
  final VoidCallback? onExit;
  final bool help;
  @override
  State<ForgeGuide> createState() => _ForgeGuideState();
}

class _ForgeGuideState extends State<ForgeGuide> {
  int position = 0;
  int? selected;
  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: widget.game,
    builder: (context, _) => _content(context),
  );
  Widget _content(BuildContext context) {
    final fil = widget.game.language == 'fil';
    final guide = Tutorials.guideFor(fil);
    final steps = guide['steps'] as List;
    final step = steps[position] as Map;
    final options = List<String>.from(step['options'] as List);
    final correct = selected == step['answer'];
    final ready = step['answer'] == -1 || correct;
    final feedback = selected == null
        ? ''
        : (correct ? step['feedback'] : step['retry']).toString();
    final text =
        '${position == 0 ? guide['introduction'] : ''}\n${guide['problem']}\n${step['text']}';
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            GameText(
              '${fil ? 'Gabay ni Forge · Hakbang' : 'Forge tutorial · Step'} ${position + 1}/${steps.length}',
              style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
            ),
            GameText(
              fil
                  ? 'Halimbawa para sa pagsasanay lamang. Hindi ito tanong sa istasyon at hindi ito kasama sa iskor.'
                  : 'Practice example only. This is not a station question and does not count toward your score.',
            ),
            GameText(text, style: const TextStyle(fontSize: 18, height: 1.5)),
            ReadAloud(
              game: widget.game,
              text: '$text. ${options.join('. ')}. $feedback',
            ),
            for (final entry in options.asMap().entries)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 5),
                child: StepButton(
                  label: entry.value,
                  color: selected == entry.key ? (correct ? green : red) : blue,
                  onPressed: () => setState(() => selected = entry.key),
                ),
              ),
            if (feedback.isNotEmpty) GameText(feedback),
            StepButton(
              label: position + 1 == steps.length
                  ? (widget.help
                        ? (fil ? 'Bumalik sa tulong' : 'Return to help')
                        : (fil
                              ? 'Magpatuloy sa mga tanong'
                              : 'Continue to questions'))
                  : (fil ? 'Magpatuloy' : 'Continue'),
              color: green,
              onPressed: !ready
                  ? null
                  : () {
                      if (position + 1 == steps.length) {
                        widget.onComplete();
                      } else {
                        setState(() {
                          position++;
                          selected = null;
                        });
                      }
                    },
            ),
            if (widget.onExit != null) ...[
              const SizedBox(height: 12),
              StepButton(
                label: widget.help
                    ? (fil ? 'Bumalik sa tulong' : 'Return to help')
                    : fil
                    ? 'Bumalik sa pagpapakilala'
                    : 'Back to station introduction',
                onPressed: widget.onExit,
              ),
            ],
          ],
        ),
      ),
    );
  }
}
