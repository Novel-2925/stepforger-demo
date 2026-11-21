import 'menu_help.dart';
import 'story_dialogue.dart';
import 'station_art.dart';
import 'localization.dart';

import 'package:flutter/material.dart';

import 'game_controller.dart';
import 'game_data.dart';
import 'challenge_screens.dart';
import 'play_shop_screens.dart';
import 'student_screens.dart';
import 'ui.dart';

class GuideHomeScreen extends StatelessWidget {
  const GuideHomeScreen({super.key, required this.game});
  final GameController game;

  @override
  Widget build(BuildContext context) => GameScaffold(
    scene: true,
    child: AnimatedBuilder(
      animation: game,
      builder: (_, _) => LayoutBuilder(
        builder: (context, constraints) {
          final wide = constraints.maxWidth > constraints.maxHeight;
          final character = Column(
            mainAxisAlignment: MainAxisAlignment.end,
            children: [
              AvatarView(game: game, size: wide ? 260 : 175),
              Container(
                width: wide ? 235 : 170,
                height: 16,
                color: const Color(0xff4d9c3f),
              ),
            ],
          );
          final menu = ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 330),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const FittedBox(
                  fit: BoxFit.scaleDown,
                  child: StepForgeLogo(
                    compact: true,
                    showMark: false,
                    titleStyle: TextStyle(
                      fontFamily: 'Orbitron',
                      fontSize: 29,
                      color: Color(0xfffff4ce),
                      letterSpacing: 1.2,
                      shadows: [
                        Shadow(
                          color: Color(0xff183e40),
                          blurRadius: 5,
                          offset: Offset(0, 2),
                        ),
                        Shadow(color: Color(0x9966ddba), blurRadius: 14),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 18),
                StepButton(
                  polished: true,
                  label: 'Play',
                  icon: Icons.play_arrow_rounded,
                  color: const Color(0xff079b85),
                  big: true,
                  onPressed: () => push(
                    context,
                    GuideMapScreen(game: game),
                    routeName: 'world-map',
                  ),
                ),
                const SizedBox(height: 12),
                StepButton(
                  polished: true,
                  label: 'Shop',
                  big: true,
                  icon: Icons.shopping_bag_rounded,
                  color: const Color(0xffc66509),
                  onPressed: () => push(context, ShopScreen(game: game)),
                ),
                const SizedBox(height: 12),
                StepButton(
                  polished: true,
                  label: 'Settings',
                  big: true,
                  icon: Icons.settings,
                  color: const Color(0xff236cb4),
                  onPressed: () => push(context, SettingsScreen(game: game)),
                ),
              ],
            ),
          );
          return Column(
            children: [
              _HomeHud(
                game: game,
                onProfile: () =>
                    push(context, OnboardingScreen(game: game, edit: true)),
              ),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.all(18),
                  child: wide
                      ? Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Expanded(
                              child: FittedBox(
                                fit: BoxFit.contain,
                                alignment: Alignment.bottomCenter,
                                child: SizedBox(
                                  width: 280,
                                  height: 380,
                                  child: character,
                                ),
                              ),
                            ),
                            const SizedBox(width: 25),
                            Expanded(
                              child: Center(
                                child: FittedBox(
                                  fit: BoxFit.scaleDown,
                                  child: SizedBox(width: 330, child: menu),
                                ),
                              ),
                            ),
                          ],
                        )
                      : SingleChildScrollView(
                          child: Column(
                            children: [
                              character,
                              const SizedBox(height: 8),
                              menu,
                            ],
                          ),
                        ),
                ),
              ),
            ],
          );
        },
      ),
    ),
  );
}

class _HomeHud extends StatelessWidget {
  const _HomeHud({required this.game, required this.onProfile});
  final GameController game;
  final VoidCallback onProfile;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(12, 8, 12, 0),
    child: Wrap(
      alignment: WrapAlignment.center,
      crossAxisAlignment: WrapCrossAlignment.center,
      spacing: 8,
      runSpacing: 8,
      children: [
        IconButton(
          tooltip: translateInterface('Edit profile'),
          onPressed: onProfile,
          style: IconButton.styleFrom(backgroundColor: const Color(0xaa15343d)),
          icon: ClipOval(
            child: SizedBox(
              width: 34,
              height: 34,
              child: FittedBox(child: AvatarView(game: game, size: 40)),
            ),
          ),
        ),
        MenuStat(
          label: 'Coins',
          value: '${game.coins}',
          icon: Icons.monetization_on_rounded,
          color: const Color(0xffffcb51),
        ),
        MenuStat(
          label: 'Energy',
          value: '${game.energy}/${GameController.maxEnergy}',
          icon: Icons.bolt_rounded,
          color: const Color(0xffffef62),
        ),
        MenuStat(
          label: 'Stars',
          value: '${game.totalStars}',
          icon: Icons.star_rounded,
          color: const Color(0xffffdd83),
        ),
        Tooltip(
          message: '${game.levelPoints}/250',
          child: GameText(
            'Lv. ${game.playerLevel}',
            style: const TextStyle(
              fontFamily: 'Poppins',
              color: Colors.white,
              fontWeight: FontWeight.w600,
              shadows: [Shadow(color: Colors.black, blurRadius: 5)],
            ),
          ),
        ),
        IconButton(
          tooltip: translateInterface('Help'),
          onPressed: () => showMenuHelp(context, game: game),
          style: IconButton.styleFrom(
            backgroundColor: const Color(0xbb15343d),
            foregroundColor: Colors.white,
          ),
          icon: const Icon(Icons.question_mark),
        ),
      ],
    ),
  );
}

class GuideMapScreen extends StatelessWidget {
  const GuideMapScreen({super.key, required this.game});
  final GameController game;
  static const positions = [
    Offset(.13, .22),
    Offset(.48, .15),
    Offset(.82, .24),
    Offset(.28, .68),
    Offset(.70, .70),
  ];

  @override
  Widget build(BuildContext context) => GameScaffold(
    scene: true,
    title: 'World Map',
    back: () => Navigator.pop(context),
    child: StoryGate(
      game: game,
      sceneId: 'world:intro',
      finishLabel: game.language == 'fil' ? 'Pumunta sa Bahay' : 'Visit Home',
      onFirstComplete: () => push(
        context,
        GuideStationScreen(game: game, station: stations.first),
      ),
      child: AnimatedBuilder(
        animation: game,
        builder: (_, _) => Column(
          children: [
            Align(
              alignment: Alignment.centerRight,
              child: Padding(
                padding: const EdgeInsets.all(8),
                child: PlayerHud(game: game),
              ),
            ),
            Expanded(
              child: Center(
                child: AspectRatio(
                  aspectRatio: 1.55,
                  child: LayoutBuilder(
                    builder: (context, size) => Stack(
                      children: [
                        Positioned.fill(
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(8),
                            child: Image.asset(
                              'assets/graphics/world_map.png',
                              fit: BoxFit.cover,
                              filterQuality: FilterQuality.high,
                            ),
                          ),
                        ),
                        for (var i = 0; i < stations.length; i++)
                          Positioned(
                            left: positions[i].dx * size.maxWidth - 54,
                            top: positions[i].dy * size.maxHeight - 40,
                            child: _MapNode(
                              station: stations[i],
                              open: stationUnlocked(game.progress, i),
                              cleared: stationCleared(
                                game.progress,
                                stations[i].id,
                              ),
                              onTap: () => push(
                                context,
                                GuideStationScreen(
                                  game: game,
                                  station: stations[i],
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    ),
  );
}

class GuideStationScreen extends StatelessWidget {
  const GuideStationScreen({
    super.key,
    required this.game,
    required this.station,
  });
  final GameController game;
  final Station station;
  @override
  Widget build(BuildContext context) =>
      DifficultyScreen(game: game, station: station);
}

class _MapNode extends StatelessWidget {
  const _MapNode({
    required this.station,
    required this.open,
    required this.cleared,
    required this.onTap,
  });
  final Station station;
  final bool open;
  final int cleared;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => InkWell(
    onTap: open ? onTap : null,
    child: SizedBox(
      width: 108,
      child: Column(
        children: [
          Container(
            width: 108,
            height: 64,
            decoration: BoxDecoration(
              color: open ? station.color : const Color(0xff66727d),
              border: Border.all(color: Colors.white, width: 3),
              boxShadow: const [BoxShadow(color: ink, offset: Offset(0, 4))],
            ),
            child: open
                ? StationIllustration(station, bannerHeight: 0)
                : const Icon(Icons.lock, color: Colors.white, size: 38),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            color: steel,
            child: GameText(
              open ? station.name : 'Locked',
              maxLines: 1,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 12,
                fontWeight: FontWeight.w900,
              ),
            ),
          ),
          if (open)
            GameText(
              '$cleared/3',
              style: const TextStyle(fontWeight: FontWeight.w900),
            ),
        ],
      ),
    ),
  );
}

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key, required this.game});
  final GameController game;
  @override
  Widget build(BuildContext context) => GameScaffold(
    title: 'Settings',
    back: () => Navigator.pop(context),
    child: AnimatedBuilder(
      animation: game,
      builder: (_, _) => Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(18),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 560),
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(18),
                child: Column(
                  children: [
                    SwitchListTile(
                      value: game.readAloud,
                      onChanged: game.setReadAloud,
                      secondary: const Icon(Icons.record_voice_over),
                      title: const GameText('Read Aloud'),
                    ),
                    SwitchListTile(
                      value: game.sound,
                      onChanged: game.setSound,
                      secondary: const Icon(Icons.volume_up, color: blue),
                      title: const GameText(
                        'Sound',
                        style: TextStyle(fontWeight: FontWeight.w900),
                      ),
                    ),
                    _VolumeControl(
                      label: 'Sound Effects Volume',
                      value: game.soundVolume,
                      onChanged: game.setSoundVolume,
                    ),
                    const Divider(),
                    SwitchListTile(
                      value: game.music,
                      onChanged: game.setMusic,
                      secondary: const Icon(Icons.music_note, color: blue),
                      title: const GameText(
                        'Music',
                        style: TextStyle(fontWeight: FontWeight.w900),
                      ),
                    ),
                    _VolumeControl(
                      label: 'Music Volume',
                      value: game.musicVolume,
                      onChanged: game.setMusicVolume,
                    ),
                    const Divider(),
                    ListTile(
                      leading: const Icon(Icons.language, color: blue),
                      title: const GameText(
                        'Language',
                        style: TextStyle(fontWeight: FontWeight.w900),
                      ),
                      trailing: DropdownButton<String>(
                        value: game.language,
                        items: const [
                          DropdownMenuItem(
                            value: 'en',
                            child: GameText('English'),
                          ),
                          DropdownMenuItem(
                            value: 'fil',
                            child: GameText('Filipino'),
                          ),
                        ],
                        onChanged: (value) {
                          if (value != null) game.setLanguage(value);
                        },
                      ),
                    ),
                    const SizedBox(height: 24),
                    StepButton(
                      label: 'Reset Progress',
                      icon: Icons.restart_alt,
                      color: red,
                      onPressed: () => _reset(context),
                    ),
                    const SizedBox(height: 16),
                    StudentLogoutButton(game: game),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );

  Future<void> _reset(BuildContext context) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: const GameText('Reset all progress?'),
        content: const GameText(
          'Levels, stars, coins, outfits, boosts, and scores will return to their starting values.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialog, false),
            child: const GameText('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(dialog, true),
            child: const GameText('Reset', style: TextStyle(color: red)),
          ),
        ],
      ),
    );
    if (confirmed != true || !context.mounted) return;
    try {
      await game.resetProgress();
      if (context.mounted) showMessage(context, 'Progress reset.');
    } catch (error) {
      if (context.mounted) {
        showMessage(context, error.toString().replaceFirst('Exception: ', ''));
      }
    }
  }
}

class _VolumeControl extends StatelessWidget {
  const _VolumeControl({
    required this.label,
    required this.value,
    required this.onChanged,
  });
  final String label;
  final double value;
  final ValueChanged<double> onChanged;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(horizontal: 16),
    child: Column(
      children: [
        Row(
          children: [
            Expanded(
              child: GameText(
                label,
                style: const TextStyle(fontWeight: FontWeight.w700),
              ),
            ),
            GameText('${(value * 100).round()}%'),
          ],
        ),
        Slider(
          key: ValueKey(label),
          value: value,
          min: 0,
          max: 1,
          divisions: 100,
          label: '${(value * 100).round()}%',
          semanticFormatterCallback: (v) => '${(v * 100).round()}%',
          onChanged: onChanged,
        ),
      ],
    ),
  );
}

class StudentLogoutButton extends StatefulWidget {
  const StudentLogoutButton({super.key, required this.game});
  final GameController game;
  @override
  State<StudentLogoutButton> createState() => _StudentLogoutState();
}

class _StudentLogoutState extends State<StudentLogoutButton> {
  bool busy = false;
  @override
  Widget build(BuildContext context) => SizedBox(
    width: double.infinity,
    child: StepButton(
      label: busy ? 'Saving…' : 'Log out',
      icon: Icons.logout,
      color: steel,
      onPressed: busy
          ? null
          : () async {
              setState(() => busy = true);
              try {
                await widget.game.logout();
                if (context.mounted) {
                  Navigator.of(context).popUntil((route) => route.isFirst);
                }
              } catch (_) {
                if (context.mounted) {
                  showMessage(
                    context,
                    'Could not save progress. Check your connection and try logging out again.',
                  );
                }
              } finally {
                if (mounted) setState(() => busy = false);
              }
            },
    ),
  );
}
