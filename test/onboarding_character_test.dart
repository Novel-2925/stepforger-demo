import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:stepforger/avatar_art.dart';
import 'package:stepforger/game_controller.dart';
import 'package:stepforger/game_data.dart';
import 'package:stepforger/student_screens.dart';
import 'package:stepforger/ui.dart';

void main() {
  for (final selected in ['male', 'female']) {
    for (final existing in [false, true]) {
      testWidgets(
        'START saves $selected for ${existing ? 'returning' : 'new'} student',
        (tester) async {
          SharedPreferences.setMockInitialValues({});
          Map<String, dynamic>? row = existing
              ? {
                  'id': 1,
                  'displayName': 'Alex',
                  'gender': selected == 'male' ? 'female' : 'male',
                  'avatarId': 'green',
                  'coins': 175,
                  'equipped': {...defaultEquipped, 'hat': 'hat-cap-red'},
                  'owned': [...defaultOwned, 'hat-cap-red'],
                  'progress': {'home:easy:0': 3},
                }
              : null;
          final client = MockClient((request) async {
            final body = jsonDecode(request.body) as Map<String, dynamic>;
            if (request.url.path.endsWith('/create') ||
                request.url.path.endsWith('/save')) {
              row = {
                'id': 1,
                'displayName': body['username'],
                'gender': body['gender'],
                'avatarId': body['avatarId'],
                ...Map<String, dynamic>.from(body['data']),
              };
            }
            return http.Response(
              jsonEncode({
                'exists': row != null,
                'student': row,
                'studentToken': 'test-token',
              }),
              200,
            );
          });
          final game = GameController(client: client);
          await tester.pumpWidget(
            MaterialApp(
              home: Builder(
                builder: (context) => Scaffold(
                  body: Column(
                    children: [
                      AvatarView(game: game),
                      TextButton(
                        onPressed: () => Navigator.of(context).push(
                          MaterialPageRoute<void>(
                            builder: (_) => OnboardingScreen(game: game),
                          ),
                        ),
                        child: const Text('Open selection'),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          );
          await tester.tap(find.text('Open selection'));
          await tester.pumpAndSettle();
          await tester.tap(find.text(selected == 'male' ? 'Male' : 'Female'));
          await tester.enterText(find.byType(TextField).first, 'Alex');
          await tester.ensureVisible(find.text('START'));
          await tester.tap(find.text('START'));
          await tester.pumpAndSettle();
          expect(find.byType(OnboardingScreen), findsNothing);
          expect(row!['gender'], selected);
          expect(game.gender, selected);
          final dashboard = tester.widget<AvatarArt>(find.byType(AvatarArt));
          expect(dashboard.gender, selected);
          expect(dashboard.equipped, game.equipped);
          if (existing) {
            expect(game.coins, 175);
            expect(game.progress['home:easy:0'], 3);
            expect(game.equipped['hat'], 'hat-cap-red');
            expect(game.avatarId, 'green');
          }
          final restored = GameController(client: client);
          expect(await restored.enter('Alex'), isTrue);
          expect(restored.gender, selected);
          expect(restored.equipped, game.equipped);
          await tester.pumpWidget(const SizedBox());
          game.dispose();
          restored.dispose();
          expect(tester.takeException(), isNull);
        },
      );
    }
  }
}
