import 'package:flutter/material.dart';

import 'game_data.dart';
import 'wardrobe_art.dart';

class AvatarArt extends StatelessWidget {
  const AvatarArt({
    super.key,
    required this.equipped,
    this.gender,
    this.avatarId = 'blue',
    this.size = 130,
  });
  final Map<String, String> equipped;
  final String? gender;
  final String avatarId;
  final double size;
  static String portraitAsset(String? gender) =>
      'assets/graphics/student_${gender == 'female' ? 'female' : 'male'}.png';

  @override
  Widget build(BuildContext context) => Semantics(
    label: gender == 'female' ? 'Girl character' : 'Boy character',
    image: true,
    child: SizedBox(
      width: size,
      height: size * 1.35,
      child: WardrobeArt(
        asset: portraitAsset(gender),
        gender: gender,
        equipped: equipped,
        avatarId: avatarId,
      ),
    ),
  );
}

/// Full-body NPC portraits share the students' textured rendering style.
class NpcCharacter extends StatelessWidget {
  const NpcCharacter({super.key, required this.station});
  final Station station;

  static String portraitAsset(String stationId) =>
      'assets/graphics/npc_$stationId.png';

  @override
  Widget build(BuildContext context) => Image.asset(
    portraitAsset(station.id),
    semanticLabel: '${station.host}, ${station.role}',
    fit: BoxFit.contain,
    alignment: Alignment.bottomCenter,
    filterQuality: FilterQuality.high,
    gaplessPlayback: true,
  );
}
