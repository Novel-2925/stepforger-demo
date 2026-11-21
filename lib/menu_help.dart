import 'package:flutter/material.dart';

import 'localization.dart';
import 'game_controller.dart';
import 'forge_guide.dart';

class MenuStat extends StatelessWidget {
  const MenuStat({
    super.key,
    required this.label,
    required this.value,
    required this.icon,
    required this.color,
  });
  final String label, value;
  final IconData icon;
  final Color color;
  @override
  Widget build(BuildContext context) => Semantics(
    label: '${translateInterface(label)}: $value',
    excludeSemantics: true,
    child: Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
      decoration: BoxDecoration(
        color: const Color(0xff13343d).withValues(alpha: .78),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: color.withValues(alpha: .45)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: color, size: 26),
          const SizedBox(width: 7),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              GameText(
                label,
                style: const TextStyle(
                  fontFamily: 'Poppins',
                  color: Color(0xffe4efeb),
                  fontSize: 10,
                ),
              ),
              GameText(
                value,
                localize: false,
                style: TextStyle(
                  fontFamily: 'Poppins',
                  color: color,
                  fontSize: 19,
                  fontWeight: FontWeight.w600,
                  height: 1.1,
                ),
              ),
            ],
          ),
        ],
      ),
    ),
  );
}

Future<void> showMenuHelp(BuildContext context, {GameController? game}) =>
    showDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: const Color(0xff173640),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(22),
          side: const BorderSide(color: Color(0xff71d9bf)),
        ),
        title: const GameText(
          'How to play',
          style: TextStyle(
            fontFamily: 'Orbitron',
            color: Color(0xffffdf93),
            fontWeight: FontWeight.w900,
          ),
        ),
        content: SizedBox(
          width: 420,
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (game != null)
                  TextButton(
                    onPressed: () => showDialog<void>(
                      context: context,
                      builder: (guideContext) => Dialog(
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 680),
                          child: SingleChildScrollView(
                            padding: const EdgeInsets.all(16),
                            child: ForgeGuide(
                              help: true,
                              game: game,
                              onExit: () => Navigator.pop(guideContext),
                              onComplete: () {
                                game.completeGuide();
                                Navigator.pop(guideContext);
                              },
                            ),
                          ),
                        ),
                      ),
                    ),
                    child: GameText(
                      game.language == 'fil'
                          ? 'Magsanay kasama si Forge'
                          : 'Practice with Forge',
                      localize: false,
                    ),
                  ),
                for (final entry in const [
                  (
                    'PLAY',
                    'Explore the map, choose an unlocked station and difficulty, and listen to your guide before answering five questions.',
                  ),
                  (
                    'SHOP',
                    'Preview outfits, buy items with coins, and equip your purchases to customize your character.',
                  ),
                  (
                    'SETTINGS',
                    'Adjust language, Read Aloud, music, and sound effects. Your settings are saved.',
                  ),
                  (
                    'Coins',
                    'Spend coins in the shop on outfits and helpful supplies.',
                  ),
                  (
                    'Energy',
                    'Each attempt costs 6 energy. Energy refills by 6 each minute up to 50. Energy packs are available in the shop.',
                  ),
                  (
                    'Stars',
                    'Each correct answer earns one star, up to five per attempt. Earn at least three stars to unlock the next difficulty at that station.',
                  ),
                ]) ...[
                  GameText(
                    entry.$1,
                    style: const TextStyle(
                      fontFamily: 'Poppins',
                      color: Color(0xff83edcf),
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 4),
                  GameText(
                    entry.$2,
                    style: const TextStyle(
                      fontFamily: 'Poppins',
                      color: Colors.white,
                      height: 1.5,
                    ),
                  ),
                  const SizedBox(height: 14),
                ],
              ],
            ),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const GameText(
              'Close',
              style: TextStyle(
                fontFamily: 'Poppins',
                color: Color(0xff83edcf),
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
