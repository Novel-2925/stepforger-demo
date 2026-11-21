import 'package:flutter/material.dart';

import 'challenges.dart';
part 'wardrobe_items.dart';

enum GameMode { easy, normal, hard }

extension GameModeInfo on GameMode {
  String get label => switch (this) {
    GameMode.easy => 'Easy',
    GameMode.normal => 'Medium',
    GameMode.hard => 'Hard',
  };
  int get reward => switch (this) {
    GameMode.easy => 50,
    GameMode.normal => 100,
    GameMode.hard => 200,
  };
  int get grid => switch (this) {
    GameMode.easy => 3,
    GameMode.normal => 4,
    GameMode.hard => 5,
  };
  Color get color => switch (this) {
    GameMode.easy => const Color(0xff02a35f),
    GameMode.normal => const Color(0xff335fff),
    GameMode.hard => const Color(0xffe5373a),
  };
}

class Station {
  const Station(
    this.id,
    this.name,
    this.nameFil,
    this.host,
    this.role,
    this.greeting,
    this.color,
    this.icon,
  );
  final String id, name, nameFil, host, role, greeting;
  final Color color;
  final IconData icon;
}

const stations = <Station>[
  Station(
    'home',
    'Home',
    'Bahay',
    'Nanay Rosa',
    'Mother',
    "We need three bags of rice. Each bag costs ₱48. Can you help me find the total cost?",
    Color(0xffff8a5b),
    Icons.home_rounded,
  ),
  Station(
    'school',
    'School',
    'Paaralan',
    "Ma'am Santos",
    'Teacher',
    "Our class collected ₱1,250 on Monday and ₱1,875 on Tuesday. We spent ₱960 on supplies. How much money do we have left?",
    Color(0xff335fff),
    Icons.school_rounded,
  ),
  Station(
    'barangay',
    'Barangay Hall',
    'Bulwagan ng Barangay',
    'Kapitan Ramon',
    'Captain',
    "We have ₱5,000 for decorations. Banners cost ₱1,475, and other decorations cost ₱1,860. How much of our budget will remain?",
    Color(0xff02a35f),
    Icons.account_balance_rounded,
  ),
  Station(
    'church',
    'Church',
    'Simbahan',
    'Father Miguel',
    'Priest',
    "We need 9 rows of chairs, with 18 chairs in every row. How can we find the total number of chairs?",
    Color(0xff8b5cf6),
    Icons.church_rounded,
  ),
  Station(
    'libuacan',
    'Libuacan',
    'Libuacan',
    'Mang Isko',
    'Caretaker',
    "We prepared 950 food packs. We delivered 375 in the morning and 286 in the afternoon. How many packs remain?",
    Color(0xffc8963e),
    Icons.forest_rounded,
  ),
];

class LevelConfig {
  const LevelConfig(this.grid, this.length, this.speed, this.rounds);
  final int grid, length, speed, rounds;
}

LevelConfig levelConfig(GameMode mode, int index) {
  const lengths = {
    GameMode.easy: [3, 3, 4, 4, 5],
    GameMode.normal: [4, 4, 5, 5, 6],
    GameMode.hard: [5, 5, 6, 6, 7],
  };
  const speeds = {
    GameMode.easy: [650, 630, 610, 580, 550],
    GameMode.normal: [560, 540, 510, 480, 450],
    GameMode.hard: [460, 440, 410, 380, 350],
  };
  return LevelConfig(mode.grid, lengths[mode]![index], speeds[mode]![index], 3);
}

String levelKey(String station, GameMode mode, int index) =>
    '$station:${mode.name}:$index';

bool levelUnlocked(
  Map<String, int> progress,
  String station,
  GameMode mode,
  int index,
) {
  return index == 0 && difficultyUnlocked(progress, station, mode);
}

int stationCleared(Map<String, int> progress, String station) => GameMode.values
    .where((m) => (progress[challengeKey(station, m)] ?? 0) >= 3)
    .length;
int stationStars(Map<String, int> progress, String station) => GameMode.values
    .fold(0, (n, m) => n + (progress[challengeKey(station, m)] ?? 0));
bool stationUnlocked(Map<String, int> progress, int index) =>
    index == 0 ||
    stationCleared(progress, stations[index - 1].id) >= 3 ||
    progress.entries
            .where(
              (e) =>
                  e.key.startsWith('${stations[index - 1].id}:') &&
                  !e.key.endsWith(':100') &&
                  e.value > 0,
            )
            .length >=
        5;

class ShopItem {
  const ShopItem(
    this.id,
    this.name,
    this.slot,
    this.price,
    this.color, {
    this.icon = Icons.checkroom_rounded,
    this.nameFil,
    this.design = '',
  });
  final String id, name, slot;
  final int price;
  final Color color;
  final IconData icon;
  final String? nameFil;
  final String design;
}

const shopItems = <ShopItem>[
  ...extraShopItems,
  ShopItem(
    'hat-none',
    'No Hat',
    'hat',
    0,
    Color(0xffffffff),
    icon: Icons.block,
  ),
  ShopItem(
    'face-smile',
    'Classic Smile',
    'face',
    0,
    Color(0xffffd23f),
    icon: Icons.sentiment_satisfied_alt,
  ),
  ShopItem('shirt-noob', 'Classic Tee', 'shirt', 0, Color(0xff0d69ac)),
  ShopItem('pants-noob', 'Classic Pants', 'pants', 0, Color(0xffa4bd47)),
  ShopItem(
    'face-grin',
    'Big Grin',
    'face',
    50,
    Color(0xffffd23f),
    icon: Icons.sentiment_very_satisfied,
  ),
  ShopItem(
    'hat-cap-red',
    'Red Cap',
    'hat',
    120,
    Color(0xffe5373a),
    icon: Icons.sports_baseball,
  ),
  ShopItem(
    'face-wink',
    'Wink',
    'face',
    150,
    Color(0xffffd23f),
    icon: Icons.sentiment_satisfied,
  ),
  ShopItem('shirt-barong', 'Barong Tagalog', 'shirt', 250, Color(0xffefe6cc)),
  ShopItem(
    'hat-salakot',
    'Salakot',
    'hat',
    350,
    Color(0xffc8963e),
    icon: Icons.change_history,
  ),
  ShopItem('pants-denim', 'Denim Jeans', 'pants', 400, Color(0xff3b5b8c)),
  ShopItem(
    'face-cool',
    'Cool Shades',
    'face',
    600,
    Color(0xff1b1d1f),
    icon: Icons.face,
  ),
  ShopItem('shirt-mango', 'Mango Hoodie', 'shirt', 900, Color(0xffffb800)),
  ShopItem(
    'hat-tophat',
    'Classy Top Hat',
    'hat',
    1500,
    Color(0xff1b1d1f),
    icon: Icons.auto_awesome,
  ),
  ShopItem('shirt-galaxy', 'Galaxy Tee', 'shirt', 2500, Color(0xff3a2a7a)),
  ShopItem('pants-gold', 'Gilded Trousers', 'pants', 5000, Color(0xffd4a017)),
  ShopItem(
    'hat-crown-legend',
    'Crown of Legends',
    'hat',
    10000,
    Color(0xffffd23f),
    icon: Icons.workspace_premium,
  ),
  ShopItem('jeep-hat', 'Racer Cap', 'hat', 150, Color(0xffffb800)),
  ShopItem('jeep-shirt', 'Racer Jacket', 'shirt', 200, Color(0xffe5373a)),
  ShopItem('jeep-pants', 'Racer Pants', 'pants', 150, Color(0xff2b2f33)),
  ShopItem('knight-hat', 'Bayani Helmet', 'hat', 300, Color(0xffb8c2cc)),
  ShopItem('knight-shirt', 'Bayani Tunic', 'shirt', 400, Color(0xff335fff)),
  ShopItem('knight-pants', 'Bayani Greaves', 'pants', 300, Color(0xff6b7280)),
  ShopItem('ninja-hat', 'Cyber Hood', 'hat', 1200, Color(0xff1f2933)),
  ShopItem('ninja-shirt', 'Neon Gi', 'shirt', 1500, Color(0xff0fb5a2)),
  ShopItem('ninja-pants', 'Shadow Pants', 'pants', 1300, Color(0xff1f2933)),
  ShopItem('datu-hat', 'Datu Crown', 'hat', 3000, Color(0xffffb800)),
  ShopItem('datu-shirt', 'Royal Vest', 'shirt', 4000, Color(0xffa3241f)),
  ShopItem('datu-pants', 'Royal Trousers', 'pants', 3500, Color(0xff5a2a12)),
];

const defaultOwned = [
  'hat-none',
  'face-smile',
  'shirt-noob',
  'pants-noob',
  'hair-auto',
  'shoes-white',
];
const defaultEquipped = {
  'hair': 'hair-auto',
  'shoes': 'shoes-white',
  'hat': 'hat-none',
  'face': 'face-smile',
  'shirt': 'shirt-noob',
  'pants': 'pants-noob',
};

ShopItem itemById(String id) => shopItems.firstWhere(
  (item) => item.id == id,
  orElse: () => shopItems.first,
);
