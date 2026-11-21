import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:stepforger/game_audio.dart';
import 'package:stepforger/game_controller.dart';
import 'package:stepforger/game_data.dart';
import 'package:stepforger/game_scope.dart';
import 'package:stepforger/localization.dart';
import 'package:stepforger/main.dart';
import 'package:stepforger/student_screens.dart';
import 'package:stepforger/ui.dart';

class RecordingOutput implements AudioOutput {
  final plays = <String>[];
  final volumes = <double>[];
  bool loop = false;
  int pauses = 0, resumes = 0, stops = 0;
  @override
  Future<void> play(String asset, double volume, {bool loop = false}) async {
    plays.add(asset);
    volumes.add(volume);
    this.loop = loop;
  }

  @override
  Future<void> setVolume(double value) async {
    volumes.add(value);
  }

  @override
  Future<void> pause() async {
    pauses++;
  }

  @override
  Future<void> resume() async {
    resumes++;
  }

  @override
  Future<void> stop() async {
    stops++;
  }

  @override
  Future<void> dispose() async {}
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUp(() {
    SharedPreferences.setMockInitialValues({});
    appLocale.value = 'en';
  });
  test('local music and effects are valid, audible PCM assets', () async {
    for (final name in [
      'village-adventure',
      'click',
      'correct',
      'wrong',
      'coin',
    ]) {
      final data = File('assets/audio/$name.wav').readAsBytesSync();
      expect(
        (await rootBundle.load('assets/audio/$name.wav')).lengthInBytes,
        data.length,
      );
      expect(ascii.decode(data.sublist(0, 4)), 'RIFF');
      expect(ascii.decode(data.sublist(8, 12)), 'WAVE');
      expect(data.sublist(44).any((sample) => sample != 0), true);
      if (name == 'village-adventure') {
        expect((data.length - 44) / 44100, greaterThan(30));
      }
    }
  });
  test('music loops continuously, fades in, and toggles mute immediately; effects are separate', () async {
    final music = RecordingOutput(), effects = RecordingOutput();
    final audio = GameAudio(background: music, effects: effects);
    await audio.configure(
      music: true,
      musicVolume: .6,
      sound: true,
      soundVolume: .2,
    );
    await Future<void>.delayed(const Duration(milliseconds: 280));
    expect(music.plays, ['audio/village-adventure.wav']);
    expect(music.loop, true);
    expect(music.volumes.last, closeTo(.6, .001));
    await audio.effect('correct');
    expect(effects.plays.last, 'audio/correct.wav');
    expect(effects.volumes.last, .2);
    await audio.configure(
      music: true,
      musicVolume: .35,
      sound: true,
      soundVolume: .8,
    );
    expect(music.plays.length, 1);
    expect(music.volumes.last, .35);
    expect(effects.volumes.last, .8);
    await audio.configure(
      music: false,
      musicVolume: .35,
      sound: false,
      soundVolume: .8,
    );
    expect(music.volumes.last, 0);
    expect(music.pauses, 1);
    expect(effects.stops, greaterThan(0));
    final count = effects.plays.length;
    await audio.effect('click');
    expect(effects.plays.length, count);
    await audio.configure(
      music: true,
      musicVolume: .35,
      sound: true,
      soundVolume: 0,
    );
    expect(music.resumes, 1);
    expect(music.plays.length, 1);
    await audio.dispose();
  });
  test(
    'independent volume settings persist, restore and clamp to 0–100%',
    () async {
      final game = GameController();
      await game.initialize();
      await game.setMusicVolume(2);
      expect(game.musicVolume, 1);
      await game.setSoundVolume(-1);
      expect(game.soundVolume, 0);
      await game.setMusicVolume(.73);
      await game.setSoundVolume(.24);
      await game.setMusic(false);
      await game.setSound(false);
      final returned = GameController();
      await returned.initialize();
      expect(returned.musicVolume, .73);
      expect(returned.soundVolume, .24);
      expect(returned.music, false);
      expect(returned.sound, false);
      game.dispose();
      returned.dispose();
    },
  );
  test(
    'logout saves before forgetting the student; failed saves keep the session',
    () async {
      Map<String, dynamic> stored = {
        'displayName': 'Learner',
        'gender': 'female',
        'avatarId': 'purple',
        'owned': defaultOwned,
        'equipped': defaultEquipped,
        'progress': <String, int>{},
        'scores': <String, int>{},
      };
      bool fail = false;
      int saves = 0;
      final client = MockClient((request) async {
        if (request.url.path == '/api/student/enter') {
          return http.Response(
            jsonEncode({'exists': true, 'student': stored}),
            200,
          );
        }
        expect(request.url.path, '/api/student/save');
        saves++;
        if (fail) return http.Response('{}', 500);
        stored = {
          ...stored,
          ...Map<String, dynamic>.from(jsonDecode(request.body)['data'] as Map),
        };
        return http.Response(jsonEncode({'student': stored}), 200);
      });
      final game = GameController(client: client);
      await game.enter('Learner');
      game.progress['home:easy:100'] = 4;
      game.scores['home:easy:100'] = 4;
      game.coins = 175;
      game.equipped['hair'] = 'hair-honey-bun';
      game.changed();
      await game.logout();
      expect(game.loggedIn, false);
      expect(saves, 1);
      expect(
        (await SharedPreferences.getInstance()).getString(
          'stepforger-student-name',
        ),
        isNull,
      );
      expect(stored['progress']['home:easy:100'], 4);
      await game.enter('Learner');
      expect(game.progress['home:easy:100'], 4);
      expect(game.coins, 175);
      expect(game.equipped['hair'], 'hair-honey-bun');
      fail = true;
      await expectLater(game.logout(), throwsException);
      expect(game.loggedIn, true);
      expect(
        (await SharedPreferences.getInstance()).getString(
          'stepforger-student-name',
        ),
        'Learner',
      );
      game.dispose();
    },
  );
  testWidgets(
    'sliders apply separately, menu logo is text only, Logout returns to Welcome',
    (tester) async {
      tester.view.physicalSize = const Size(740, 360);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      Map<String, dynamic>? saved;
      final client = MockClient((request) async {
        saved = jsonDecode(request.body) as Map<String, dynamic>;
        return http.Response(jsonEncode({'student': saved!['data']}), 200);
      });
      final bg = RecordingOutput(), sfx = RecordingOutput();
      final game =
          GameController(
              client: client,
              audioEngine: GameAudio(background: bg, effects: sfx),
            )
            ..playerName = 'Learner'
            ..gender = 'male';
      game.progress['home:easy:100'] = 3;
      await tester.pumpWidget(
        GameScope(
          game: game,
          child: StepForgerApp(game: game),
        ),
      );
      await tester.pumpAndSettle();
      expect(
        tester.widget<StepForgeLogo>(find.byType(StepForgeLogo)).showMark,
        false,
      );
      await tester.tap(
        find.byWidgetPredicate((w) => w is StepButton && w.label == 'Settings'),
      );
      await tester.pumpAndSettle();
      final music = find.byKey(const ValueKey('Music Volume')),
          sound = find.byKey(const ValueKey('Sound Effects Volume'));
      final oldSound = game.soundVolume;
      await tester.ensureVisible(music);
      await tester.drag(music, const Offset(100, 0));
      await tester.pumpAndSettle();
      expect(game.musicVolume, greaterThan(.3));
      expect(game.soundVolume, oldSound);
      final oldMusic = game.musicVolume;
      await tester.ensureVisible(sound);
      await tester.drag(sound, const Offset(-80, 0));
      await tester.pumpAndSettle();
      expect(game.soundVolume, lessThan(.7));
      expect(game.musicVolume, oldMusic);
      expect(find.text('${(game.musicVolume * 100).round()}%'), findsWidgets);
      await tester.ensureVisible(find.text('Music'));
      await tester.tap(find.text('Music'));
      await tester.pumpAndSettle();
      expect(game.music, false);
      expect(bg.pauses, greaterThan(0));
      await tester.ensureVisible(find.text('Sound'));
      await tester.tap(find.text('Sound'));
      await tester.pumpAndSettle();
      expect(game.sound, false);
      expect(sfx.stops, greaterThan(0));
      await tester.ensureVisible(find.text('LOG OUT'));
      await tester.tap(find.text('LOG OUT'));
      await tester.pumpAndSettle();
      expect(find.byType(WelcomeScreen), findsOneWidget);
      expect(saved!['data']['progress']['home:easy:100'], 3);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
      game.dispose();
    },
  );
}
