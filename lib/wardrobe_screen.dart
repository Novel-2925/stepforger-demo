import 'localization.dart';

import 'package:flutter/material.dart';

import 'avatar_art.dart';
import 'game_controller.dart';
import 'game_data.dart';
import 'ui.dart';

class WardrobeScreen extends StatefulWidget {
  const WardrobeScreen({super.key, required this.game});
  final GameController game;
  @override
  State<WardrobeScreen> createState() => _WardrobeState();
}

class _WardrobeState extends State<WardrobeScreen> {
  String slot = 'hat';
  ShopItem? selected;
  bool boosts = false;
  static const slots = ['hat', 'face', 'shirt', 'pants', 'hair', 'shoes'];
  GameController get game => widget.game;
  bool get fil => game.language == 'fil';
  String label(String slot) => (fil
      ? ['Sombrero', 'Mukha', 'Damit', 'Pantalon', 'Buhok', 'Sapatos']
      : [
          'Hats',
          'Faces',
          'Shirts',
          'Pants',
          'Hair',
          'Shoes',
        ])[slots.indexOf(slot)];
  String name(ShopItem i) => fil ? i.nameFil ?? nativeItemName(i) : i.name;
  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: game,
    builder: (_, _) => GameScaffold(
      title: fil ? 'Tindahan at Bihisan' : 'Shop & Wardrobe',
      back: () => Navigator.pop(context),
      child: LayoutBuilder(
        builder: (context, bounds) => Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(
              width: (bounds.maxWidth * .31).clamp(115, 260),
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(10),
                child: Column(
                  children: [
                    GameText(
                      fil ? 'Ang iyong karakter' : 'Your character',
                      textAlign: TextAlign.center,
                      style: const TextStyle(fontWeight: FontWeight.w900),
                    ),
                    Container(
                      margin: const EdgeInsets.symmetric(vertical: 10),
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          colors: [Color(0xffe9e4ff), Color(0xffbfeafa)],
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                        ),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: ink, width: 2),
                      ),
                      child: Padding(
                        padding: const EdgeInsets.all(8),
                        child: FittedBox(
                          child: AvatarArt(
                            equipped: {
                              ...game.equipped,
                              if (selected != null)
                                selected!.slot: selected!.id,
                            },
                            gender: game.gender,
                            avatarId: game.avatarId,
                            size: 160,
                          ),
                        ),
                      ),
                    ),
                    GameText(
                      game.playerName ?? '',
                      localize: false,
                      style: const TextStyle(fontWeight: FontWeight.w900),
                    ),
                    GameText('${game.coins} ${fil ? 'barya' : 'coins'}'),
                    if (selected != null)
                      GameText(name(selected!), textAlign: TextAlign.center),
                    GameText(
                      fil
                          ? 'Pumili upang sumilip. Bilhin at isuot upang i-save.'
                          : 'Select to preview. Buy and equip to save.',
                      textAlign: TextAlign.center,
                      style: const TextStyle(fontSize: 12),
                    ),
                    const SizedBox(height: 10),
                    OutlinedButton(
                      onPressed: () => setState(() => boosts = !boosts),
                      child: GameText(
                        boosts
                            ? (fil ? 'Bihisan' : 'Wardrobe')
                            : (fil ? 'Mga tulong' : 'Boosts'),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            Expanded(
              child: Column(
                children: [
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: slots
                          .map(
                            (s) => Padding(
                              padding: const EdgeInsets.all(4),
                              child: ChoiceChip(
                                label: GameText(label(s)),
                                selected: slot == s && !boosts,
                                onSelected: (_) => setState(() {
                                  slot = s;
                                  selected = null;
                                  boosts = false;
                                }),
                              ),
                            ),
                          )
                          .toList(),
                    ),
                  ),
                  Expanded(
                    child: boosts
                        ? _boosts()
                        : LayoutBuilder(
                            builder: (context, area) {
                              final items = shopItems
                                  .where((i) => i.slot == slot)
                                  .toList();
                              return GridView.builder(
                                padding: const EdgeInsets.all(8),
                                gridDelegate:
                                    SliverGridDelegateWithFixedCrossAxisCount(
                                      crossAxisCount: area.maxWidth > 450
                                          ? 3
                                          : area.maxWidth > 280
                                          ? 2
                                          : 1,
                                      mainAxisExtent: 270,
                                      crossAxisSpacing: 8,
                                      mainAxisSpacing: 8,
                                    ),
                                itemCount: items.length,
                                itemBuilder: (context, index) {
                                  final i = items[index],
                                      owned = game.owned.contains(i.id),
                                      wearing = game.equipped[i.slot] == i.id;
                                  return Card(
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(14),
                                      side: BorderSide(
                                        color: selected?.id == i.id
                                            ? blue
                                            : ink,
                                        width: 2,
                                      ),
                                    ),
                                    child: Padding(
                                      padding: const EdgeInsets.all(8),
                                      child: Column(
                                        children: [
                                          Expanded(
                                            child: Semantics(
                                              button: true,
                                              label:
                                                  '${fil ? 'Silip' : 'Preview'} ${name(i)}',
                                              child: InkWell(
                                                key: ValueKey(
                                                  'preview-${i.id}',
                                                ),
                                                onTap: () => setState(
                                                  () => selected = i,
                                                ),
                                                child: Center(
                                                  child: FittedBox(
                                                    fit: BoxFit.contain,
                                                    child: AvatarArt(
                                                      equipped: {
                                                        ...game.equipped,
                                                        i.slot: i.id,
                                                      },
                                                      gender: game.gender,
                                                      avatarId: game.avatarId,
                                                      size: 130,
                                                    ),
                                                  ),
                                                ),
                                              ),
                                            ),
                                          ),
                                          GameText(
                                            name(i),
                                            textAlign: TextAlign.center,
                                            maxLines: 2,
                                            style: const TextStyle(
                                              fontWeight: FontWeight.w800,
                                            ),
                                          ),
                                          GameText(
                                            owned
                                                ? (fil ? 'Iyo na' : 'Owned')
                                                : '${i.price} ${fil ? 'barya' : 'coins'}',
                                          ),
                                          SizedBox(
                                            width: double.infinity,
                                            child: FilledButton(
                                              key: ValueKey('action-${i.id}'),
                                              onPressed:
                                                  wearing ||
                                                      (!owned &&
                                                          game.coins < i.price)
                                                  ? null
                                                  : () {
                                                      setState(
                                                        () => selected = i,
                                                      );
                                                      if (owned) {
                                                        game.equip(i);
                                                      } else if (!game.buy(i)) {
                                                        showMessage(
                                                          context,
                                                          fil
                                                              ? 'Kulang ang barya.'
                                                              : 'Not enough coins.',
                                                        );
                                                      }
                                                    },
                                              child: GameText(
                                                wearing
                                                    ? (fil ? 'Suot' : 'Wearing')
                                                    : owned
                                                    ? (fil ? 'Isuot' : 'Equip')
                                                    : (fil ? 'Bilhin' : 'Buy'),
                                              ),
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  );
                                },
                              );
                            },
                          ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    ),
  );
  Widget _boosts() => ListView(
    children: [
      for (final kind in ['hint', 'energy', 'boost'])
        Card(
          child: ListTile(
            title: GameText(
              fil
                  ? {
                      'hint': 'Pahiwatig',
                      'energy': 'Enerhiya',
                      'boost': 'Dagdag puso',
                    }[kind]!
                  : {
                      'hint': 'Hint',
                      'energy': 'Energy',
                      'boost': 'Heart boost',
                    }[kind]!,
            ),
            subtitle: GameText(
              kind == 'energy'
                  ? (fil ? 'Dagdag na 50 enerhiya' : 'Adds 50 energy')
                  : (fil ? 'Tulong sa mga gawain' : 'Activity support'),
            ),
            trailing: FilledButton(
              onPressed: () {
                if (!game.buyConsumable(kind)) {
                  showMessage(
                    context,
                    fil ? 'Kulang ang barya.' : 'Not enough coins.',
                  );
                }
              },
              child: GameText(
                '${kind == 'hint'
                    ? 70
                    : kind == 'energy'
                    ? 60
                    : 80}',
              ),
            ),
          ),
        ),
    ],
  );
}

String nativeItemName(ShopItem item) {
  const names = {
    'hat-none': 'Walang sombrero',
    'face-smile': 'Klasikong ngiti',
    'face-grin': 'Malaking ngiti',
    'face-wink': 'Kindat',
    'face-cool': 'Salaming pamporma',
    'hat-cap-red': 'Pulang sombrero',
    'shirt-barong': 'Barong Tagalog',
    'hat-salakot': 'Salakot',
    'pants-denim': 'Maong',
    'shirt-mango': 'Dyaket na mangga',
    'hat-tophat': 'Mataas na sombrero',
    'shirt-galaxy': 'Kamisetang kalawakan',
    'pants-gold': 'Gintong pantalon',
    'hat-crown-legend': 'Korona ng mga alamat',
    'shirt-noob': 'Panimulang damit',
    'pants-noob': 'Panimulang pantalon',
    'jeep-hat': 'Sombrero ng karerista',
    'jeep-shirt': 'Dyaket ng karerista',
    'jeep-pants': 'Pantalon ng karerista',
    'knight-hat': 'Helmet ng bayani',
    'knight-shirt': 'Tunika ng bayani',
    'knight-pants': 'Pantalon ng bayani',
    'ninja-hat': 'Talukbong ng ninja',
    'ninja-shirt': 'Damit ng ninja',
    'ninja-pants': 'Pantalon ng ninja',
    'datu-hat': 'Korona ng datu',
    'datu-shirt': 'Tsaleko ng datu',
    'datu-pants': 'Pantalon ng datu',
  };
  return names[item.id] ?? item.name;
}
