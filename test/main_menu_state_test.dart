import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:stepforger/game_controller.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test(
    'same-name device profiles retain separate credentials and progress',
    () async {
      SharedPreferences.setMockInitialValues({});
      final rows = <int, Map<String, dynamic>>{};
      var nextId = 1;
      final game = GameController(
        client: MockClient((request) async {
          final body = jsonDecode(request.body) as Map<String, dynamic>;
          if (request.url.path.endsWith('/create')) {
            final id = nextId++;
            rows[id] = {
              'id': id,
              'displayName': body['username'],
              'gender': body['gender'],
              'avatarId': body['avatarId'],
              ...Map<String, dynamic>.from(body['data']),
            };
            return http.Response(
              jsonEncode({'student': rows[id], 'studentToken': 'token-$id'}),
              200,
            );
          }
          final id = body['studentId'] as int;
          expect(body['studentToken'], 'token-$id');
          if (request.url.path.endsWith('/save')) {
            rows[id]!.addAll(Map<String, dynamic>.from(body['data']));
          }
          return http.Response(
            jsonEncode({'exists': true, 'student': rows[id]}),
            200,
          );
        }),
      );
      await game.create('Alex', 'male', 'blue');
      final firstId = game.studentId;
      game.coins = 175;
      await game.logout();
      game.createSeparateProfile = true;
      await game.create('Alex', 'female', 'purple');
      final secondId = game.studentId;
      expect(secondId, isNot(firstId));
      expect(game.coins, 300);
      await game.logout();
      game.selectedProfileId = firstId;
      expect(await game.enter('Alex'), true);
      expect(game.studentId, firstId);
      expect(game.coins, 175);
      expect(game.gender, 'male');
      expect((await game.savedProfiles()).length, 2);
      expect(rows.length, 2);
      game.dispose();
    },
  );
  test(
    'new profile defaults persist and returning balances are preserved',
    () async {
      SharedPreferences.setMockInitialValues({});
      Map<String, dynamic>? saved;
      final game = GameController(
        client: MockClient((request) async {
          final body = jsonDecode(request.body) as Map<String, dynamic>;
          if (request.url.path.endsWith('/create')) {
            saved = Map<String, dynamic>.from(body['data']);
          }
          if (request.url.path.endsWith('/save')) {
            saved = Map<String, dynamic>.from(body['data']);
          }
          return http.Response(
            jsonEncode({
              'exists': true,
              'student': {
                'displayName': 'Learner',
                'gender': 'male',
                'avatarId': 'blue',
                ...?saved,
              },
            }),
            200,
          );
        }),
      );
      expect(game.coins, 300);
      expect(game.energy, 50);
      expect(game.totalStars, 0);
      await game.create('Learner', 'male', 'blue');
      expect(saved!['coins'], 300);
      expect(saved!['energy'], 50);
      game.coins = 175;
      game.energy = 18;
      game.progress['home:easy:100'] = 4;
      await game.saveNow();
      await game.enter('Learner');
      expect(game.coins, 175);
      expect(game.energy, 18);
      expect(game.totalStars, 4);
      await game.enter('Learner');
      expect(game.coins, 175);
      expect(game.energy, 18);
      expect(game.totalStars, 4);
      game.dispose();
    },
  );
}
