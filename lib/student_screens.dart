import 'story_dialogue.dart';

import 'dart:ui' show ImageFilter;

import 'game_scope.dart';
import 'localization.dart';

import 'package:flutter/material.dart';

import 'game_controller.dart';
import 'game_data.dart';
import 'challenge_screens.dart';
import 'play_shop_screens.dart';
import 'ui.dart';
import 'avatar_art.dart';

class WelcomeScreen extends StatelessWidget {
  const WelcomeScreen({super.key, required this.game});
  final GameController game;
  @override
  Widget build(BuildContext context) => GameScaffold(
    scene: true,
    child: Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(28),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 520),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(24),
            child: BackdropFilter(
              filter: ImageFilter.blur(sigmaX: 5, sigmaY: 5),
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 24,
                  vertical: 22,
                ),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [
                      const Color(0xff132d38).withValues(alpha: .78),
                      const Color(0xff173a36).withValues(alpha: .64),
                    ],
                  ),
                  borderRadius: BorderRadius.circular(24),
                  border: Border.all(
                    color: Colors.white.withValues(alpha: .22),
                  ),
                ),
                child: Column(
                  children: [
                    const SizedBox(
                      height: 72,
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: StepForgeLogo(
                          showMark: false,
                          titleStyle: TextStyle(
                            fontFamily: 'Orbitron',
                            color: Color(0xfffff4ce),
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.5,
                            shadows: [
                              Shadow(color: Color(0x995bdab5), blurRadius: 18),
                              Shadow(
                                color: Color(0xaa0a2028),
                                offset: Offset(0, 3),
                                blurRadius: 3,
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 26),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 16,
                        vertical: 8,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0xff10232e).withValues(alpha: .85),
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(
                          color: const Color(0xff97cfbd).withValues(alpha: .35),
                        ),
                      ),
                      child: const GameText(
                        'A BLOCK-WORLD LEARNING ADVENTURE',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          color: Colors.white,
                          fontFamily: 'Poppins',
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          letterSpacing: 1,
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),
                    const GameText(
                      'Follow the path. Forge your future.',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontFamily: 'Poppins',
                        fontSize: 18,
                        fontWeight: FontWeight.w600,
                        color: Color(0xffedf4ee),
                        letterSpacing: .3,
                      ),
                    ),
                    const SizedBox(height: 40),
                    SizedBox(
                      width: double.infinity,
                      child: StepButton(
                        label: 'Student',
                        icon: Icons.person_rounded,
                        color: const Color(0xffdf344f),
                        big: true,
                        polished: true,
                        labelFontSize: 16,
                        onPressed: () =>
                            push(context, OnboardingScreen(game: game)),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

class OnboardingScreen extends StatefulWidget {
  const OnboardingScreen({super.key, required this.game, this.edit = false});
  final GameController game;
  final bool edit;
  @override
  State<OnboardingScreen> createState() => _OnboardingState();
}

class _OnboardingState extends State<OnboardingScreen> {
  final name = TextEditingController(), recovery = TextEditingController();
  String? gender;
  String avatar = 'blue';
  bool avatarStep = false, busy = false, separate = false;
  bool characterSelected = false;
  List<Map<String, dynamic>> localProfiles = [];
  @override
  void initState() {
    super.initState();
    name.text = widget.game.playerName ?? '';
    gender = widget.game.gender;
    avatar = widget.game.avatarId;
    avatarStep = widget.edit;
    widget.game.savedProfiles().then((profiles) {
      if (mounted) setState(() => localProfiles = profiles);
    });
  }

  Future<void> next() async {
    if (name.text.trim().isEmpty) return;
    widget.game.createSeparateProfile = separate;
    widget.game.profileAccessCode = recovery.text;
    setState(() => busy = true);
    try {
      if (await widget.game.enter(name.text)) {
        // Login restores progress and equipment first. A deliberate choice on
        // this screen then updates that profile rather than being discarded.
        if (characterSelected && gender != null) {
          widget.game.updateProfile(gender!, widget.game.avatarId);
          await widget.game.saveNow();
        }
        if (mounted) Navigator.popUntil(context, (r) => r.isFirst);
        return;
      }
      if (gender == null) {
        if (mounted) showMessage(context, 'Choose Male or Female.');
        return;
      }
      await widget.game.create(name.text, gender!, avatar);
      if (mounted) Navigator.popUntil(context, (r) => r.isFirst);
    } catch (e) {
      if (mounted) {
        showMessage(context, e.toString().replaceFirst('Exception: ', ''));
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> submit() async {
    if (gender == null) return;
    setState(() => busy = true);
    try {
      if (widget.edit) {
        widget.game.updateProfile(gender!, avatar);
        await widget.game.saveNow();
      } else {
        await widget.game.create(name.text, gender!, avatar);
      }
      if (mounted) Navigator.popUntil(context, (r) => r.isFirst);
    } catch (e) {
      if (mounted) {
        showMessage(context, e.toString().replaceFirst('Exception: ', ''));
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => GameScaffold(
    title: widget.edit ? 'Edit profile' : 'Student profile',
    scene: true,
    back: () => Navigator.pop(context),
    child: Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(22),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 550),
          child: avatarStep
              ? Card(
                  elevation: 5,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(8),
                    side: const BorderSide(color: ink, width: 2.5),
                  ),
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: _avatar(),
                  ),
                )
              : Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 16,
                  ),
                  child: _name(),
                ),
        ),
      ),
    ),
  );

  Widget _name() => Column(
    children: [
      const GameText(
        'Choose Your Character',
        textAlign: TextAlign.center,
        style: TextStyle(
          fontFamily: 'Orbitron',
          fontSize: 28,
          fontWeight: FontWeight.w900,
          color: Colors.white,
          shadows: [
            Shadow(
              color: Color(0xff102d31),
              blurRadius: 6,
              offset: Offset(0, 2),
            ),
            Shadow(color: Color(0xff102d31), blurRadius: 16),
          ],
        ),
      ),
      const SizedBox(height: 8),
      const GameText(
        'Are you male or female?',
        textAlign: TextAlign.center,
        style: TextStyle(
          fontFamily: 'Poppins',
          color: Colors.white,
          fontWeight: FontWeight.w600,
          shadows: [
            Shadow(
              color: Color(0xff102d31),
              blurRadius: 5,
              offset: Offset(0, 1),
            ),
            Shadow(color: Color(0xff102d31), blurRadius: 12),
          ],
        ),
      ),
      const SizedBox(height: 16),
      Row(
        children: [
          Expanded(child: _genderCard('male', 'Male', blue)),
          const SizedBox(width: 12),
          Expanded(
            child: _genderCard('female', 'Female', const Color(0xffff4f8b)),
          ),
        ],
      ),
      const SizedBox(height: 20),
      const GameText(
        'Enter your name',
        style: TextStyle(
          fontFamily: 'Poppins',
          color: Colors.white,
          fontWeight: FontWeight.w600,
          shadows: [
            Shadow(
              color: Color(0xff102d31),
              blurRadius: 5,
              offset: Offset(0, 1),
            ),
            Shadow(color: Color(0xff102d31), blurRadius: 12),
          ],
        ),
      ),
      const SizedBox(height: 6),
      TextField(
        controller: name,
        maxLength: 14,
        textAlign: TextAlign.center,
        textInputAction: TextInputAction.done,
        onSubmitted: (_) => next(),
        cursorColor: const Color(0xff70f2df),
        style: const TextStyle(
          fontFamily: 'Poppins',
          color: Colors.white,
          fontSize: 21,
          fontWeight: FontWeight.w600,
        ),
        decoration: InputDecoration(
          hint: const GameText(
            'Your Name…',
            style: TextStyle(fontFamily: 'Poppins', color: Color(0xffd7e6e5)),
          ),
          filled: true,
          fillColor: const Color(0xff102c35).withValues(alpha: .76),
          counterStyle: const TextStyle(
            color: Colors.white,
            shadows: [Shadow(color: Colors.black, blurRadius: 5)],
          ),
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: const BorderSide(color: Color(0xffb2dad4), width: 1.5),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: const BorderSide(color: Color(0xff70f2df), width: 2),
          ),
        ),
      ),
      if (localProfiles.isNotEmpty)
        Padding(
          padding: const EdgeInsets.symmetric(vertical: 8),
          child: DropdownButtonFormField<int>(
            initialValue:
                localProfiles.any(
                  (p) => p['id'] == widget.game.selectedProfileId,
                )
                ? widget.game.selectedProfileId
                : null,
            dropdownColor: const Color(0xff15343e),
            style: const TextStyle(color: Colors.white, fontFamily: 'Poppins'),
            decoration: const InputDecoration(
              labelText: 'Saved student profile',
              labelStyle: TextStyle(color: Colors.white),
              fillColor: Color(0xdd15343e),
            ),
            items: localProfiles
                .map(
                  (p) => DropdownMenuItem(
                    value: p['id'] as int,
                    child: Text('${p['name']} (SF-${p['id']})'),
                  ),
                )
                .toList(),
            onChanged: (id) => setState(() {
              widget.game.selectedProfileId = id;
              name.text =
                  localProfiles.firstWhere((p) => p['id'] == id)['name']
                      as String;
              separate = false;
            }),
          ),
        ),
      ExpansionTile(
        title: const Text(
          'Restore a profile on a new device',
          style: TextStyle(color: Colors.white, fontSize: 12),
        ),
        iconColor: Colors.white,
        collapsedIconColor: Colors.white,
        children: [
          TextField(
            controller: recovery,
            style: const TextStyle(color: Colors.white),
            decoration: const InputDecoration(
              labelText: 'Profile access code',
              labelStyle: TextStyle(color: Colors.white),
              filled: true,
              fillColor: Color(0xdd15343e),
            ),
          ),
        ],
      ),
      CheckboxListTile(
        value: separate,
        onChanged: (value) => setState(() => separate = value ?? false),
        controlAffinity: ListTileControlAffinity.leading,
        title: const Text(
          'Create a separate student profile',
          style: TextStyle(
            fontFamily: 'Poppins',
            color: Colors.white,
            fontSize: 12,
            shadows: [Shadow(color: Colors.black, blurRadius: 5)],
          ),
        ),
      ),
      const SizedBox(height: 10),
      SizedBox(
        width: double.infinity,
        height: 64,
        child: ElevatedButton(
          onPressed: busy
              ? null
              : () {
                  GameScope.maybeOf(context)?.playEffect('click');
                  next();
                },
          style: ButtonStyle(
            animationDuration: const Duration(milliseconds: 180),
            backgroundColor: WidgetStateProperty.resolveWith(
              (states) => states.contains(WidgetState.disabled)
                  ? const Color(0xff507b79)
                  : states.contains(WidgetState.hovered)
                  ? const Color(0xff46e3cf)
                  : const Color(0xff20c5b2),
            ),
            foregroundColor: const WidgetStatePropertyAll(Color(0xff083a39)),
            elevation: WidgetStateProperty.resolveWith(
              (states) => states.contains(WidgetState.hovered) ? 9 : 5,
            ),
            shadowColor: const WidgetStatePropertyAll(Color(0xaa124b48)),
            shape: WidgetStatePropertyAll(
              RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(16),
                side: const BorderSide(color: Color(0xff99f5e7)),
              ),
            ),
            textStyle: const WidgetStatePropertyAll(
              TextStyle(
                fontFamily: 'Orbitron',
                fontSize: 19,
                fontWeight: FontWeight.w900,
                letterSpacing: 1.5,
              ),
            ),
          ),
          child: GameText(busy ? 'Checking…'.toUpperCase() : 'START'),
        ),
      ),
    ],
  );

  Widget _genderCard(String value, String label, Color color) => InkWell(
    onTap: () => setState(() {
      gender = value;
      characterSelected = true;
    }),
    child: AnimatedContainer(
      duration: const Duration(milliseconds: 180),
      clipBehavior: Clip.antiAlias,
      height: 150,
      decoration: BoxDecoration(
        color: const Color(0xff102c35)
            .withValues(alpha: gender == value ? .58 : .38),
        border: Border.all(
          color: gender == value ? color : Colors.white.withValues(alpha: .65),
          width: gender == value ? 4 : 2,
        ),
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Expanded(
            child: FittedBox(
              child: AvatarArt(
                equipped: widget.game.equipped,
                gender: value,
                avatarId: avatar,
                size: 90,
              ),
            ),
          ),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(6),
            color: color,
            child: GameText(
              label,
              textAlign: TextAlign.center,
              style: const TextStyle(
                color: Colors.white,
                fontFamily: 'Poppins',
                fontSize: 18,
                fontWeight: FontWeight.w900,
              ),
            ),
          ),
        ],
      ),
    ),
  );

  Widget _avatar() {
    const choices = {
      'blue': blue,
      'red': red,
      'green': green,
      'purple': Color(0xff8b5cf6),
    };
    return Column(
      children: [
        const GameText(
          'Choose your avatar',
          style: TextStyle(fontSize: 28, fontWeight: FontWeight.w900),
        ),
        const SizedBox(height: 18),
        ToggleButtons(
          isSelected: [gender == 'male', gender == 'female'],
          onPressed: (i) => setState(() => gender = i == 0 ? 'male' : 'female'),
          borderRadius: BorderRadius.circular(5),
          selectedColor: Colors.white,
          fillColor: green,
          children: const [
            Padding(
              padding: EdgeInsets.symmetric(horizontal: 24),
              child: GameText('Boy'),
            ),
            Padding(
              padding: EdgeInsets.symmetric(horizontal: 24),
              child: GameText('Girl'),
            ),
          ],
        ),
        const SizedBox(height: 18),
        AvatarArt(
          equipped: widget.game.equipped,
          gender: gender,
          avatarId: avatar,
          size: 105,
        ),
        const SizedBox(height: 12),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: choices.entries
              .map(
                (e) => GestureDetector(
                  onTap: () => setState(() {
                    avatar = e.key;
                  }),
                  child: Container(
                    margin: const EdgeInsets.all(6),
                    width: 48,
                    height: 48,
                    decoration: BoxDecoration(
                      color: e.value,
                      borderRadius: BorderRadius.circular(5),
                      border: Border.all(color: ink, width: 3),
                      boxShadow: avatar == e.key
                          ? [const BoxShadow(color: green, spreadRadius: 4)]
                          : null,
                    ),
                  ),
                ),
              )
              .toList(),
        ),
        if (gender == null)
          const Padding(
            padding: EdgeInsets.all(10),
            child: GameText(
              'Choose Boy or Girl',
              style: TextStyle(color: red, fontWeight: FontWeight.bold),
            ),
          ),
        StepButton(
          label: busy ? 'Saving…' : 'Enter the game',
          color: green,
          big: true,
          onPressed: busy || gender == null ? null : submit,
        ),
      ],
    );
  }
}

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key, required this.game});
  final GameController game;
  @override
  Widget build(BuildContext context) => GameScaffold(
    child: AnimatedBuilder(
      animation: game,
      builder: (_, _) => SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 700),
            child: Column(
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const StepForgeLogo(compact: true, showMark: false),
                    if (game.syncing)
                      const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      ),
                  ],
                ),
                const SizedBox(height: 16),
                Card(
                  elevation: 5,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(8),
                    side: const BorderSide(color: ink, width: 2.5),
                  ),
                  child: Padding(
                    padding: const EdgeInsets.all(22),
                    child: Column(
                      children: [
                        GameText(
                          game.playerName ?? '',
                          localize: false,
                          style: const TextStyle(
                            fontSize: 28,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                        AvatarView(game: game, size: 120),
                        Row(
                          children: [
                            Expanded(
                              child: _stat(
                                Icons.monetization_on_rounded,
                                '${game.coins}',
                                'Coins',
                                yellow,
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: _stat(
                                Icons.bolt_rounded,
                                '${game.energy}/${GameController.maxEnergy}',
                                'Energy',
                                green,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                          children: [
                            GameText(
                              '⭐ ${game.totalStars}/75',
                              style: const TextStyle(
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            GameText(
                              '📍 ${_openStations()}/5 open',
                              style: const TextStyle(
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 18),
                StepButton(
                  label: 'PLAY',
                  icon: Icons.play_arrow_rounded,
                  color: red,
                  big: true,
                  onPressed: () => push(
                    context,
                    MapScreen(game: game),
                    routeName: 'world-map',
                  ),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: StepButton(
                        label: 'Shop',
                        icon: Icons.shopping_bag_rounded,
                        color: yellow,
                        onPressed: () => push(context, ShopScreen(game: game)),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: StepButton(
                        label: 'Locker',
                        icon: Icons.checkroom_rounded,
                        onPressed: () =>
                            push(context, LockerScreen(game: game)),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: StepButton(
                        label: 'Settings',
                        icon: Icons.settings,
                        onPressed: () => _settings(context),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: StepButton(
                        label: 'Profile',
                        icon: Icons.edit,
                        onPressed: () => push(
                          context,
                          OnboardingScreen(game: game, edit: true),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                TextButton.icon(
                  onPressed: () => _logout(context),
                  icon: const Icon(Icons.logout, color: red),
                  label: const GameText(
                    'Log out',
                    style: TextStyle(color: red, fontWeight: FontWeight.bold),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
  int _openStations() {
    var n = 0;
    for (var i = 0; i < stations.length; i++) {
      if (stationUnlocked(game.progress, i)) n++;
    }
    return n;
  }

  Widget _stat(IconData icon, String value, String label, Color color) =>
      Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: color.withValues(alpha: .18),
          borderRadius: BorderRadius.circular(5),
          border: Border.all(color: ink, width: 2),
        ),
        child: Row(
          children: [
            Icon(icon),
            const SizedBox(width: 8),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                GameText(
                  value,
                  style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                GameText(label),
              ],
            ),
          ],
        ),
      );
  void _settings(BuildContext context) => showModalBottomSheet(
    context: context,
    showDragHandle: true,
    builder: (ctx) => Padding(
      padding: const EdgeInsets.fromLTRB(24, 0, 24, 35),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const GameText(
            'Settings',
            style: TextStyle(fontSize: 25, fontWeight: FontWeight.w900),
          ),
          ListTile(
            leading: Icon(
              game.language == 'en'
                  ? Icons.radio_button_checked
                  : Icons.radio_button_off,
            ),
            onTap: () {
              game.setLanguage('en');
              Navigator.pop(ctx);
            },
            title: const GameText('English'),
          ),
          ListTile(
            leading: Icon(
              game.language == 'fil'
                  ? Icons.radio_button_checked
                  : Icons.radio_button_off,
            ),
            onTap: () {
              game.setLanguage('fil');
              Navigator.pop(ctx);
            },
            title: const GameText('Filipino'),
          ),
          ListTile(
            title: const GameText('Server'),
            subtitle: GameText(game.apiUrl),
          ),
        ],
      ),
    ),
  );
  void _logout(BuildContext context) async {
    final yes = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const GameText('Log out?'),
        content: const GameText(
          'Your latest progress will be saved before leaving.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(c, false),
            child: const GameText('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(c, true),
            child: const GameText('Log out'),
          ),
        ],
      ),
    );
    if (yes == true) {
      try {
        await game.logout();
      } catch (_) {
        if (context.mounted) {
          showMessage(
            context,
            'Could not save progress. Check your connection and try logging out again.',
          );
        }
      }
    }
  }
}

class MapScreen extends StatelessWidget {
  const MapScreen({super.key, required this.game});
  final GameController game;
  @override
  Widget build(BuildContext context) => GameScaffold(
    title: 'World Map',
    back: () => Navigator.pop(context),
    child: StoryGate(
      game: game,
      sceneId: 'world:intro',
      finishLabel: game.language == 'fil' ? 'Pumunta sa Bahay' : 'Visit Home',
      onFirstComplete: () =>
          push(context, StationScreen(game: game, station: stations.first)),
      child: AnimatedBuilder(
        animation: game,
        builder: (_, _) => ListView.separated(
          padding: const EdgeInsets.all(18),
          itemCount: stations.length,
          separatorBuilder: (_, _) => const SizedBox(height: 12),
          itemBuilder: (ctx, i) {
            final s = stations[i],
                open = stationUnlocked(game.progress, i),
                cleared = stationCleared(game.progress, s.id);
            return Card(
              elevation: 4,
              color: open ? Colors.white : Colors.grey.shade300,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(7),
                side: const BorderSide(color: ink, width: 2.5),
              ),
              child: ListTile(
                enabled: open,
                onTap: open
                    ? () => push(context, StationScreen(game: game, station: s))
                    : null,
                contentPadding: const EdgeInsets.all(12),
                leading: Container(
                  width: 58,
                  height: 58,
                  decoration: BoxDecoration(
                    color: open ? s.color : Colors.grey,
                    borderRadius: BorderRadius.circular(5),
                    border: Border.all(color: ink, width: 2),
                  ),
                  child: Icon(
                    open ? s.icon : Icons.lock,
                    color: Colors.white,
                    size: 30,
                  ),
                ),
                title: GameText(
                  game.language == 'fil' ? s.nameFil : s.name,
                  style: const TextStyle(
                    fontSize: 19,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                subtitle: GameText(
                  open
                      ? '${s.host} · $cleared/3 cleared'
                      : 'Complete all 3 difficulties in ${stations[i - 1].name}',
                ),
                trailing: open ? const Icon(Icons.chevron_right_rounded) : null,
              ),
            );
          },
        ),
      ),
    ),
  );
}

class StationScreen extends StatelessWidget {
  const StationScreen({super.key, required this.game, required this.station});
  final GameController game;
  final Station station;
  @override
  Widget build(BuildContext context) =>
      DifficultyScreen(game: game, station: station);
}
