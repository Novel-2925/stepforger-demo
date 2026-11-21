import 'game_choice_button.dart';
import 'story_dialogue.dart';
import 'station_art.dart';
import 'localization.dart';

import 'package:flutter/material.dart';

import 'challenges.dart';
import 'game_controller.dart';
import 'game_data.dart';
import 'ui.dart';
import 'read_aloud.dart';
import 'station_tutorial.dart';

class DifficultyScreen extends StatelessWidget {
  const DifficultyScreen({
    super.key,
    required this.game,
    required this.station,
  });
  final GameController game;
  final Station station;
  Future<void> start(BuildContext context, GameMode mode) async {
    if (!difficultyUnlocked(game.progress, station.id, mode)) return;
    final saved = game.attempts[challengeKey(station.id, mode)];
    final resume = saved != null && saved['finished'] != true;
    if (!resume &&
        !QuestionBank.hasUnanswered(
          station.id,
          mode,
          game.answeredQuestionIds,
        )) {
      showMessage(
        context,
        game.language == 'fil'
            ? 'Nasagutan mo na ang lahat ng tanong sa antas na ito. Naka-save ang iyong pag-unlad.'
            : 'You have answered every available question in this mode. Your progress is saved.',
      );
      return;
    }
    if (!resume && !game.spendEnergy()) {
      showMessage(
        context,
        game.language == 'fil'
            ? 'Kailangan ng 6 enerhiya. Bisitahin ang tindahan.'
            : 'You need 6 energy. Visit the Shop or wait for energy to refill.',
      );
      return;
    }
    await push(
      context,
      ChallengeScreen(game: game, station: station, mode: mode, resume: resume),
    );
  }

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: game,
    builder: (_, _) {
      final fil = game.language == 'fil';
      return GameScaffold(
        title: fil ? station.nameFil : station.name,
        back: () => Navigator.pop(context),
        scene: true,
        child: StoryGate(
          game: game,
          sceneId: '${station.id}:intro',
          station: station,
          child: StationCompletionGate(
            game: game,
            station: station,
            child: LayoutBuilder(
              builder: (context, bounds) {
                final cards = Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    GameText(
                      fil ? 'Piliin ang iyong hamon' : 'Choose your adventure',
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        fontFamily: 'Orbitron',
                        fontSize: 29,
                        fontWeight: FontWeight.w900,
                        height: 1.3,
                        color: Color(0xfffff1cd),
                        shadows: [
                          Shadow(
                            color: Color(0xff15343b),
                            blurRadius: 6,
                            offset: Offset(0, 2),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                    for (final mode in GameMode.values)
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 7),
                        child: _card(context, mode),
                      ),
                    Wrap(
                      spacing: 8,
                      children: [
                        for (final mode in GameMode.values)
                          if (game.storySeen.contains(
                            '${station.id}:mode:${mode.name}',
                          ))
                            TextButton(
                              onPressed: () => showStoryReplay(
                                context,
                                game,
                                station,
                                '${station.id}:mode:${mode.name}',
                              ),
                              child: GameText(
                                '${fil ? 'Ulitin ang talakayan' : 'Replay discussion'}: ${fil ? ['Madali', 'Katamtaman', 'Mahirap'][mode.index] : mode.label}',
                                localize: false,
                              ),
                            ),
                      ],
                    ),
                    GameText(
                      fil
                          ? '5 tanong · 1 bituin bawat tamang sagot · 6 enerhiya'
                          : '5 questions · 1 star per correct answer · 6 energy',
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        fontFamily: 'Poppins',
                        color: Colors.white,
                        height: 1.6,
                        shadows: [
                          Shadow(color: Color(0xff15343b), blurRadius: 5),
                        ],
                      ),
                    ),
                  ],
                );
                return SingleChildScrollView(
                  padding: const EdgeInsets.all(16),
                  child: bounds.maxWidth > 900
                      ? Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(
                              flex: 2,
                              child: StationEnvironment(
                                station: station,
                                gender: game.gender,
                                game: game,
                              ),
                            ),
                            const SizedBox(width: 18),
                            Expanded(flex: 3, child: cards),
                          ],
                        )
                      : Column(
                          children: [
                            StationEnvironment(
                              station: station,
                              gender: game.gender,
                              game: game,
                              compact: true,
                            ),
                            const SizedBox(height: 12),
                            cards,
                          ],
                        ),
                );
              },
            ),
          ),
        ),
      );
    },
  );
  Widget _card(BuildContext context, GameMode mode) {
    final open = difficultyUnlocked(game.progress, station.id, mode),
        fil = game.language == 'fil';
    final stars = game.progress[challengeKey(station.id, mode)] ?? 0;
    final label = fil
        ? ['Madali', 'Katamtaman', 'Mahirap'][mode.index]
        : mode.label;
    final accent = [
      const Color(0xff5bdfb8),
      const Color(0xff75bcff),
      const Color(0xffffac75),
    ][mode.index];
    return Semantics(
      button: true,
      enabled: open,
      child: Material(
        color: const Color(0xff15343e).withValues(alpha: open ? .89 : .83),
        borderRadius: BorderRadius.circular(18),
        elevation: 4,
        shadowColor: const Color(0x6612252b),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          borderRadius: BorderRadius.circular(18),
          hoverColor: accent.withValues(alpha: .14),
          splashColor: accent.withValues(alpha: .2),
          onTap: open ? () => start(context, mode) : null,
          child: Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(18),
              border: Border.all(
                color: accent.withValues(alpha: open ? .85 : .4),
                width: 1.5,
              ),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                Icon(
                  open
                      ? [
                          Icons.eco_rounded,
                          Icons.explore_rounded,
                          Icons.local_fire_department_rounded,
                        ][mode.index]
                      : Icons.lock_rounded,
                  color: accent,
                  size: 30,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      GameText(
                        label,
                        style: TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 21,
                          fontWeight: FontWeight.w600,
                          color: accent,
                        ),
                      ),
                      const SizedBox(height: 5),
                      GameText(
                        open
                            ? (fil
                                  ? 'Simulan \u00b7 5 tanong'
                                  : 'Play \u00b7 5 questions')
                            : (fil
                                  ? 'Kumuha ng 3/5 sa nakaraang hamon'
                                  : 'Earn 3/5 in the previous difficulty'),
                        style: const TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 13,
                          height: 1.5,
                          color: Color(0xffe0eae7),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 12),
                SizedBox(
                  width: 84,
                  child: Column(
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: List.generate(
                          5,
                          (i) => Icon(
                            i < stars
                                ? Icons.star_rounded
                                : Icons.star_outline_rounded,
                            size: 16,
                            color: const Color(0xffffda79),
                          ),
                        ),
                      ),
                      const SizedBox(height: 7),
                      GameText(
                        fil ? 'Pinakamahusay' : 'Best',
                        style: const TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 10,
                          color: Color(0xffd2e2df),
                        ),
                      ),
                      GameText(
                        '$stars/5',
                        style: const TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 19,
                          fontWeight: FontWeight.w600,
                          color: Colors.white,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class ChallengeScreen extends StatefulWidget {
  const ChallengeScreen({
    super.key,
    required this.game,
    required this.station,
    required this.mode,
    this.resume = false,
  });
  final GameController game;
  final Station station;
  final GameMode mode;
  final bool resume;
  @override
  State<ChallengeScreen> createState() => _ChallengeState();
}

class _ChallengeState extends State<ChallengeScreen> {
  late Map<String, dynamic> attempt;
  int position = 0;
  bool results = false;
  bool introDone = false;
  bool hintOpen = false;
  int? selected;
  GameController get game => widget.game;
  bool get fil => game.language == 'fil';
  List get questions => attempt['questions'] as List;
  List get answers => attempt['answers'] as List;
  int get score => answers.where((a) => a['correct'] == true).length;
  @override
  void initState() {
    super.initState();
    game.addListener(_refresh);
    final old = game.attempts[challengeKey(widget.station.id, widget.mode)];
    attempt = widget.resume && old != null
        ? Map<String, dynamic>.from(old)
        : QuestionBank.attempt(
            widget.station.id,
            widget.mode,
            old,
            game.answeredQuestionIds,
          );
    position = answers.length.clamp(0, (questions.length - 1).clamp(0, 4));
    introDone =
        answers.isNotEmpty ||
        game.storySeen.contains(
          '${widget.station.id}:mode:${widget.mode.name}',
        );
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && introDone && questions.isNotEmpty) {
        game.saveAttempt(attempt);
      }
    });
  }

  void _refresh() {
    if (mounted) setState(() {});
  }

  void _beginQuiz() {
    setState(() {
      introDone = true;
    });
    if (questions.isNotEmpty) game.saveAttempt(attempt);
  }

  @override
  void dispose() {
    game.removeListener(_refresh);
    super.dispose();
  }

  void answer(int selected) {
    if (answers.length > position || results) return;
    final q = questions[position];
    game.playEffect(selected == q['answer'] ? 'correct' : 'wrong');
    setState(() {
      attempt = {
        ...attempt,
        'answers': [
          ...answers,
          {
            'questionId': q['id'],
            'selected': selected,
            'correct': selected == q['answer'],
          },
        ],
        'finished': position + 1 == questions.length,
      };
    });
    game.saveAttempt(attempt);
  }

  void retry([GameMode? mode]) {
    final target = mode ?? widget.mode;
    if (!difficultyUnlocked(game.progress, widget.station.id, target)) return;
    if (!QuestionBank.hasUnanswered(
      widget.station.id,
      target,
      game.answeredQuestionIds,
    )) {
      showMessage(
        context,
        'You have answered every available question in this mode. Your progress is saved.',
      );
      return;
    }
    if (!game.spendEnergy()) {
      showMessage(
        context,
        fil ? 'Kailangan ng 6 enerhiya.' : 'You need 6 energy.',
      );
      return;
    }
    Navigator.pushReplacement(
      context,
      MaterialPageRoute<void>(
        builder: (_) =>
            ChallengeScreen(game: game, station: widget.station, mode: target),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => GameScaffold(
    title:
        '${fil ? widget.station.nameFil : widget.station.name} · ${fil ? ['Madali', 'Katamtaman', 'Mahirap'][widget.mode.index] : widget.mode.label}',
    back: () => Navigator.pop(context),
    scene: true,
    child: LayoutBuilder(
      builder: (context, bounds) => SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: bounds.maxWidth > (introDone ? 600 : 900)
            ? Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    flex: 2,
                    child: StationEnvironment(
                      station: widget.station,
                      gender: game.gender,
                      game: game,
                    ),
                  ),
                  const SizedBox(width: 16),
                  Expanded(flex: 3, child: _panel()),
                ],
              )
            : _panel(),
      ),
    ),
  );
  Widget _panel() {
    if (questions.isEmpty) {
      return Card(
        child: Padding(
          padding: const EdgeInsets.all(18),
          child: GameText(
            'You have answered every available question in this mode. Your progress is saved.',
          ),
        ),
      );
    }
    if (!introDone) {
      return StationTutorial(
        game: game,
        station: widget.station,
        mode: widget.mode,
        onContinue: _beginQuiz,
      );
    }
    if (results &&
        stationCleared(game.progress, widget.station.id) >= 3 &&
        !game.storySeen.contains('${widget.station.id}:completion')) {
      return StoryDialogue(
        game: game,
        station: widget.station,
        sceneId: '${widget.station.id}:completion',
        finishLabel: fil ? 'Bumalik sa mapa' : 'Return to map',
        onComplete: () => Navigator.popUntil(
          context,
          (route) => route.settings.name == 'world-map' || route.isFirst,
        ),
      );
    }
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: AnimatedSwitcher(
          duration: const Duration(milliseconds: 220),
          child: results ? _results() : _question(),
        ),
      ),
    );
  }

  Widget _question() {
    final q = questions[position], answered = answers.length > position;
    final display = QuestionBank.display(q as Map, fil);
    final options = List<String>.from(display['options'] as List);
    final hint = QuestionBank.hint(q, fil);
    return Column(
      key: ValueKey(position),
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        ReadAloud(
          game: game,
          text:
              '${display['text']}. ${options.asMap().entries.map((e) => '${'ABCD'[e.key]}. ${e.value}').join('. ')}${answered ? '. ${answers[position]['correct'] == true ? (fil ? 'Tama.' : 'Correct.') : (fil ? 'Hindi tama.' : 'Incorrect.')} ${fil ? 'Tamang sagot' : 'Correct answer'}: ${options[q['answer'] as int]}. ${display['explanation']}' : ''}',
        ),
        GameText(
          '${fil ? 'Tanong' : 'Question'} ${position + 1}/${questions.length}     ★ $score/${questions.length}',
          style: const TextStyle(fontWeight: FontWeight.w900),
        ),
        const SizedBox(height: 10),
        LinearProgressIndicator(
          value: (position + (answered ? 1 : 0)) / questions.length,
          color: widget.mode.color,
        ),
        const SizedBox(height: 18),
        LayoutBuilder(
          builder: (context, bounds) {
            final question = GameText(
              display['text'].toString(),
              localize: false,
              style: const TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w800,
                height: 1.4,
              ),
            );
            final hintButton = SizedBox(
              width: 110,
              child: StepButton(
                label: fil ? 'Pahiwatig' : 'Hint',
                onPressed: () => setState(() => hintOpen = !hintOpen),
              ),
            );
            return bounds.maxWidth >= 440
                ? Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(child: question),
                      const SizedBox(width: 18),
                      hintButton,
                    ],
                  )
                : Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      question,
                      const SizedBox(height: 12),
                      Align(
                        alignment: Alignment.centerRight,
                        child: hintButton,
                      ),
                    ],
                  );
          },
        ),
        if (hintOpen)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 10),
            child: Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: const Color(0xffe5f4fa),
                border: Border.all(color: const Color(0xffb9dce9)),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: GameText(
                          fil ? 'Pahiwatig ni Forge' : "Forge's Hint",
                          localize: false,
                          style: const TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      IconButton(
                        tooltip: fil ? 'Itago ang pahiwatig' : 'Hide hint',
                        onPressed: () => setState(() => hintOpen = false),
                        icon: const Icon(Icons.close, size: 18),
                        visualDensity: VisualDensity.compact,
                      ),
                    ],
                  ),
                  GameText(hint, localize: false),
                  ReadAloud(game: game, text: hint),
                ],
              ),
            ),
          ),
        const SizedBox(height: 18),
        LayoutBuilder(
          builder: (context, bounds) => Wrap(
            spacing: 12,
            runSpacing: 16,
            children: List.generate(
              4,
              (i) => SizedBox(
                width: (bounds.maxWidth - 12) / 2,
                child: GameChoiceButton(
                  label: '${'ABCD'[i]}. ${options[i]}',
                  height: bounds.maxWidth < 400 ? 92 : 72,
                  selected: answered
                      ? answers[position]['selected'] == i
                      : selected == i,
                  color: answered
                      ? (i == q['answer']
                            ? green
                            : answers[position]['selected'] == i
                            ? red
                            : blue)
                      : blue,
                  onPressed: answered
                      ? null
                      : () => setState(() => selected = i),
                ),
              ),
            ),
          ),
        ),
        if (!answered)
          Padding(
            padding: const EdgeInsets.only(top: 22),
            child: StepButton(
              label: fil ? 'Isumite ang sagot' : 'Submit answer',
              color: green,
              onPressed: selected == null ? null : () => answer(selected!),
            ),
          ),
        if (answered) ...[
          const SizedBox(height: 16),
          GameText(
            answers[position]['correct'] == true
                ? (fil ? 'Tama! +1 bituin' : 'Correct! +1 star')
                : (fil
                      ? 'Hindi tama. Walang bituin sa tanong na ito.'
                      : 'Incorrect. No star for this question.'),
            style: const TextStyle(fontWeight: FontWeight.w900),
          ),
          GameText(
            '${fil ? 'Tamang sagot' : 'Correct answer'}: ${options[q['answer'] as int]}. ${display['explanation']}',
          ),
          const SizedBox(height: 12),
          StepButton(
            label: position + 1 == questions.length
                ? (fil ? 'Mga resulta' : 'See results')
                : (fil ? 'Susunod na tanong' : 'Next question'),
            color: green,
            onPressed: () => setState(() {
              if (position + 1 == questions.length) {
                results = true;
              } else {
                position++;
                hintOpen = false;
                selected = null;
              }
            }),
          ),
        ],
      ],
    );
  }

  Widget _results() => Column(
    key: const ValueKey('results'),
    mainAxisSize: MainAxisSize.min,
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      GameText(
        fil ? 'Tapos na ang hamon!' : 'Adventure complete!',
        style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w900),
      ),
      GameText(
        '${'★' * score}${'☆' * (questions.length - score)}',
        style: const TextStyle(fontSize: 36, color: Color(0xffb47b00)),
      ),
      GameText(
        '${fil ? 'Tama' : 'Correct'}: $score · ${fil ? 'Mali' : 'Incorrect'}: ${questions.length - score}\n${fil ? 'Iskor' : 'Score'}: $score/${questions.length} · ${fil ? 'Bituin' : 'Stars'}: $score/${questions.length}',
        style: const TextStyle(fontSize: 19),
      ),
      GameText(
        fil
            ? 'Kailangan ng hindi bababa sa ${masteryRequired(questions.length)} tamang sagot sa ${questions.length} tanong (60%).'
            : 'Mastery: at least ${masteryRequired(questions.length)} of ${questions.length} correct (60%).',
      ),
      const SizedBox(height: 14),
      StepButton(label: fil ? 'Subukan muli' : 'Retry', onPressed: retry),
      if (score >= masteryRequired(questions.length))
        Padding(
          padding: const EdgeInsets.only(top: 10),
          child: StepButton(
            label: fil ? 'Magpatuloy' : 'Continue',
            color: green,
            onPressed: () {
              if (widget.mode == GameMode.hard) {
                Navigator.popUntil(
                  context,
                  (route) =>
                      route.settings.name == 'world-map' || route.isFirst,
                );
              } else {
                retry(GameMode.values[widget.mode.index + 1]);
              }
            },
          ),
        ),
      const SizedBox(height: 10),
      StepButton(
        label: fil ? 'Mga hamon' : 'Difficulties',
        onPressed: () => Navigator.pop(context),
      ),
      for (var i = 0; i < questions.length; i++)
        Padding(
          padding: const EdgeInsets.only(top: 12),
          child: GameText(
            '${answers[i]['correct'] == true ? '✓' : '✗'} ${QuestionBank.display(questions[i] as Map, fil)['text']}\n${fil ? 'Iyong sagot' : 'Your answer'}: ${(QuestionBank.display(questions[i] as Map, fil)['options'] as List)[answers[i]['selected']]} · ${fil ? 'Tamang sagot' : 'Correct answer'}: ${(QuestionBank.display(questions[i] as Map, fil)['options'] as List)[questions[i]['answer']]}',
          ),
        ),
    ],
  );
}

class StationEnvironment extends StatelessWidget {
  const StationEnvironment({
    super.key,
    required this.station,
    this.gender,
    this.game,
    this.compact = false,
  });
  final Station station;
  final String? gender;
  final GameController? game;
  final bool compact;
  @override
  Widget build(BuildContext context) => Container(
    height: compact ? 140 : 260,
    decoration: BoxDecoration(
      color: const Color(0xffa9e4fa),
      border: Border.all(color: ink, width: 3),
      borderRadius: BorderRadius.circular(18),
    ),
    clipBehavior: Clip.antiAlias,
    child: Stack(
      children: [
        Positioned.fill(child: StationIllustration(station)),
        Positioned(
          right: 8,
          bottom: 0,
          child: game == null
              ? CharacterArtwork(gender: gender, height: compact ? 95 : 150)
              : AvatarView(game: game!, size: compact ? 72 : 115),
        ),
        Positioned(
          left: 12,
          top: 10,
          child: GameText(
            station.name,
            style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900),
          ),
        ),
        Positioned(
          left: 12,
          bottom: 8,
          child: Container(
            color: Colors.white,
            padding: const EdgeInsets.all(5),
            child: GameText(
              station.host,
              style: const TextStyle(fontWeight: FontWeight.bold),
            ),
          ),
        ),
      ],
    ),
  );
}
