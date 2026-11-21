import 'package:flutter/material.dart';

import 'avatar_art.dart';
import 'game_controller.dart';
import 'game_data.dart';
import 'localization.dart';
import 'read_aloud.dart';
import 'station_tutorial.dart';
import 'ui.dart';

/// Unscored narrative. Language and wardrobe updates preserve the current turn.
class StoryDialogue extends StatefulWidget {
  const StoryDialogue({
    super.key,
    required this.game,
    required this.sceneId,
    required this.onComplete,
    this.station,
    this.finishLabel,
  });
  final GameController game;
  final String sceneId;
  final Station? station;
  final VoidCallback onComplete;
  final String? finishLabel;
  @override
  State<StoryDialogue> createState() => _StoryDialogueState();
}

class _StoryDialogueState extends State<StoryDialogue> {
  int position = 0;
  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: widget.game,
    builder: (context, _) {
      final game = widget.game, fil = game.language == 'fil';
      final studentName = game.playerName ?? '';
      final scene = Tutorials.scenes[widget.sceneId] as Map;
      final turns = scene['turns'] as List, turn = turns[position] as Map;
      final who = turn['speaker'];
      final name = who == 'forge'
          ? 'Forge'
          : who == 'npc'
          ? widget.station!.host
          : studentName.isEmpty
          ? (fil ? 'Ikaw' : 'You')
          : studentName;
      final text = turn[fil ? 'fil' : 'en'].toString();
      return Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              GameText(
                scene[fil ? 'titleFil' : 'title'].toString(),
                localize: false,
                style: const TextStyle(
                  fontSize: 21,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 12),
              if (widget.sceneId == 'libuacan:completion')
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 10),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(
                      5,
                      (i) => const Icon(
                        Icons.star_rounded,
                        color: Color(0xffffb800),
                        size: 32,
                      ),
                    ),
                  ),
                ),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  for (final actor in [
                    'forge',
                    if (widget.station != null) 'npc',
                    'student',
                  ])
                    Flexible(
                      child: AnimatedContainer(
                        duration: MediaQuery.disableAnimationsOf(context)
                            ? Duration.zero
                            : const Duration(milliseconds: 180),
                        padding: const EdgeInsets.all(5),
                        decoration: BoxDecoration(
                          color: actor == who
                              ? const Color(0xffe5f4fa)
                              : Colors.transparent,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            SizedBox(
                              height: 130,
                              width: 90,
                              child: actor == 'forge'
                                  ? Image.asset(
                                      'assets/graphics/forge_companion.png',
                                      semanticLabel: 'Forge',
                                      fit: BoxFit.contain,
                                    )
                                  : actor == 'npc'
                                  ? NpcCharacter(station: widget.station!)
                                  : AvatarView(game: game, size: 85),
                            ),
                            GameText(
                              actor == 'forge'
                                  ? 'Forge'
                                  : actor == 'npc'
                                  ? widget.station!.host
                                  : studentName.isEmpty
                                  ? (fil ? 'Ikaw' : 'You')
                                  : studentName,
                              localize: false,
                              textAlign: TextAlign.center,
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 14),
              AnimatedSwitcher(
                duration: MediaQuery.disableAnimationsOf(context)
                    ? Duration.zero
                    : const Duration(milliseconds: 180),
                child: Container(
                  key: ValueKey(position),
                  width: double.infinity,
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: const Color(0xffe5f4fa),
                    border: Border.all(color: const Color(0xffb9dce9)),
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      GameText(
                        name,
                        localize: false,
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Semantics(
                        liveRegion: true,
                        child: GameText(
                          text,
                          localize: false,
                          style: const TextStyle(fontSize: 18, height: 1.5),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              ReadAloud(game: game, text: '$name. $text'),
              GameText(
                '${position + 1}/${turns.length}',
                localize: false,
                style: const TextStyle(fontSize: 12),
              ),
              StepButton(
                label: position + 1 < turns.length
                    ? (who == 'student'
                          ? (fil ? 'Sabihin ito' : 'Say this')
                          : (fil ? 'Susunod' : 'Next'))
                    : widget.finishLabel ?? (fil ? 'Magpatuloy' : 'Continue'),
                color: green,
                onPressed: () {
                  if (position + 1 < turns.length) {
                    setState(() => position++);
                  } else {
                    game.completeStory(widget.sceneId);
                    widget.onComplete();
                  }
                },
              ),
            ],
          ),
        ),
      );
    },
  );
}

/// Replays are local UI state and never grant rewards or change mastery locks.
class StoryGate extends StatefulWidget {
  const StoryGate({
    super.key,
    required this.game,
    required this.sceneId,
    required this.child,
    this.station,
    this.onFirstComplete,
    this.finishLabel,
    this.replayLabel,
  });
  final GameController game;
  final String sceneId;
  final Widget child;
  final Station? station;
  final VoidCallback? onFirstComplete;
  final String? finishLabel, replayLabel;
  @override
  State<StoryGate> createState() => _StoryGateState();
}

class _StoryGateState extends State<StoryGate> {
  bool replay = false;
  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: widget.game,
    builder: (context, _) {
      final fil = widget.game.language == 'fil';
      if (replay || !widget.game.storySeen.contains(widget.sceneId)) {
        return SingleChildScrollView(
          padding: const EdgeInsets.all(12),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 680),
              child: StoryDialogue(
                key: ValueKey(widget.sceneId),
                game: widget.game,
                sceneId: widget.sceneId,
                station: widget.station,
                finishLabel: replay
                    ? (fil ? 'Bumalik' : 'Return')
                    : widget.finishLabel,
                onComplete: () {
                  final wasReplay = replay;
                  setState(() => replay = false);
                  if (!wasReplay) widget.onFirstComplete?.call();
                },
              ),
            ),
          ),
        );
      }
      return Column(
        children: [
          Align(
            alignment: Alignment.centerRight,
            child: TextButton(
              onPressed: () => setState(() => replay = true),
              child: GameText(
                widget.replayLabel ??
                    (fil ? 'Ulitin ang kuwento' : 'Replay Story'),
                localize: false,
              ),
            ),
          ),
          Expanded(child: widget.child),
        ],
      );
    },
  );
}

class StationCompletionGate extends StatelessWidget {
  const StationCompletionGate({
    super.key,
    required this.game,
    required this.station,
    required this.child,
  });
  final GameController game;
  final Station station;
  final Widget child;
  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: game,
    builder: (context, _) => stationCleared(game.progress, station.id) < 3
        ? child
        : StoryGate(
            game: game,
            station: station,
            sceneId: '${station.id}:completion',
            replayLabel: game.language == 'fil'
                ? 'Ulitin ang pagtatapos'
                : 'Replay completion',
            finishLabel: game.language == 'fil'
                ? 'Bumalik sa mapa'
                : 'Return to map',
            onFirstComplete: () => Navigator.popUntil(
              context,
              (route) => route.settings.name == 'world-map' || route.isFirst,
            ),
            child: child,
          ),
  );
}

Future<void> showStoryReplay(
  BuildContext context,
  GameController game,
  Station station,
  String sceneId,
) => showDialog<void>(
  context: context,
  builder: (context) => Dialog(
    child: ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 680),
      child: SingleChildScrollView(
        child: StoryDialogue(
          game: game,
          station: station,
          sceneId: sceneId,
          finishLabel: game.language == 'fil' ? 'Bumalik' : 'Return',
          onComplete: () => Navigator.pop(context),
        ),
      ),
    ),
  ),
);
