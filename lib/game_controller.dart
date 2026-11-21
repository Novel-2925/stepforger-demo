import 'localization.dart';

import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

import 'game_data.dart';
import 'challenges.dart';
import 'game_audio.dart';

const configuredApiUrl = String.fromEnvironment(
  'STEPFORGER_API',
  defaultValue: '',
);

class GameController extends ChangeNotifier {
  GameController({String? apiUrl, GameAudio? audioEngine, http.Client? client})
    : _audio = audioEngine,
      _client = client ?? http.Client(),
      apiUrl =
          apiUrl ??
          (configuredApiUrl.isNotEmpty
              ? configuredApiUrl
              : kIsWeb
              ? 'http://localhost:3001'
              : 'http://10.0.2.2:3001');
  final String apiUrl;
  final http.Client _client;
  GameAudio? _audio;
  bool _audioActive = true;
  bool _audioFailed = false;
  double musicVolume = .3, soundVolume = .7;
  Future<void> _pendingSave = Future.value();
  String? playerName, gender;
  int? studentId, selectedProfileId;
  String? studentToken;
  bool createSeparateProfile = false;
  String profileAccessCode = '';
  String avatarId = 'blue';
  static const maxEnergy = 50;
  int coins = 300,
      energy = maxEnergy,
      energyUpdatedAt = DateTime.now().millisecondsSinceEpoch,
      hints = 2,
      heartBoosts = 0;
  List<String> owned = [...defaultOwned];
  Map<String, String> equipped = {...defaultEquipped};
  Map<String, int> progress = {}, scores = {};
  Map<String, Map<String, dynamic>> attempts = {};
  List<String> answeredQuestionIds = [];
  bool guideCompleted = false;
  List<String> storySeen = [];
  void completeStory(String sceneId) {
    if (storySeen.contains(sceneId)) return;
    storySeen = [...storySeen, sceneId];
    changed();
  }

  void completeGuide() {
    guideCompleted = true;
    changed();
  }

  bool ready = false, syncing = false, sound = true, music = true;
  bool readAloud = true;
  String language = 'en';
  Timer? _saveTimer, _regenTimer;

  bool get loggedIn => playerName != null;
  int get totalStars =>
      stations.fold(0, (n, s) => n + stationStars(progress, s.id));

  Future<void> initialize() async {
    final prefs = await SharedPreferences.getInstance();
    language = prefs.getString('stepforger-language') ?? 'en';
    appLocale.value = language;
    sound = prefs.getBool('stepforger-sound') ?? true;
    music = prefs.getBool('stepforger-music') ?? true;
    musicVolume = (prefs.getDouble('stepforger-music-volume') ?? .3).clamp(
      0,
      1,
    );
    soundVolume = (prefs.getDouble('stepforger-sound-volume') ?? .7).clamp(
      0,
      1,
    );
    readAloud = prefs.getBool('stepforger-read-aloud') ?? true;
    final remembered = prefs.getString('stepforger-student-name');
    if (remembered != null) {
      try {
        await enter(remembered);
      } catch (_) {
        await prefs.remove('stepforger-student-name');
      }
    }
    _applyRegen();
    _regenTimer = Timer.periodic(
      const Duration(seconds: 1),
      (_) => _applyRegen(),
    );
    ready = true;
    _syncAudio();
    notifyListeners();
  }

  Future<Map<String, dynamic>> _request(
    String method,
    String path, [
    Object? body,
  ]) async {
    try {
      final uri = Uri.parse('$apiUrl$path');
      final response = method == 'POST'
          ? await _client
                .post(
                  uri,
                  headers: {'Content-Type': 'application/json'},
                  body: jsonEncode(body),
                )
                .timeout(const Duration(seconds: 15))
          : await _client
                .put(
                  uri,
                  headers: {'Content-Type': 'application/json'},
                  body: jsonEncode(body),
                )
                .timeout(const Duration(seconds: 15));
      final data = jsonDecode(
        response.body.isEmpty ? '{}' : response.body,
      ) as Map<String, dynamic>;
      if (response.statusCode < 200 || response.statusCode >= 300) {
        throw StudentApiError(
          data['error']?.toString() ?? 'Server error (${response.statusCode})',
        );
      }
      return data;
    } catch (e) {
      if (e is StudentApiError) rethrow;
      throw Exception('Cannot reach the StepForger server at $apiUrl.');
    }
  }

  Future<List<Map<String, dynamic>>> savedProfiles() async {
    final prefs = await SharedPreferences.getInstance();
    return (jsonDecode(
      prefs.getString('stepforger-student-profiles') ?? '[]',
    ) as List).map((p) => Map<String, dynamic>.from(p as Map)).toList();
  }

  Future<Map<String, dynamic>> _identity(String name) async {
    if (profileAccessCode.trim().isNotEmpty) {
      final match = RegExp(r'^SF-(\d+):([a-f0-9]{64})$')
          .firstMatch(profileAccessCode.trim());
      if (match == null) {
        throw StudentApiError('Check the saved profile access code.');
      }
      return {
        'studentId': int.parse(match.group(1)!),
        'studentToken': match.group(2)!,
      };
    }

    final profiles = (await savedProfiles())
        .where(
          (p) =>
              p['name'].toString().toLowerCase() == name.trim().toLowerCase(),
        )
        .toList();
    if (profiles.isEmpty) return {};
    final profile =
        profiles.where((p) => p['id'] == selectedProfileId).firstOrNull ??
        profiles.last;
    return {'studentId': profile['id'], 'studentToken': profile['token']};
  }

  Future<void> _rememberIdentity(Map<String, dynamic> result) async {
    final row = result['student'] as Map;
    studentId = (row['id'] as num?)?.toInt();
    studentToken = result['studentToken']?.toString() ?? studentToken;
    if (studentId == null || studentToken == null) return;
    final profiles = await savedProfiles();
    profiles.removeWhere((p) => p['id'] == studentId);
    profiles.add({
      'id': studentId,
      'token': studentToken,
      'name': row['displayName'],
    });
    await (await SharedPreferences.getInstance()).setString(
      'stepforger-student-profiles',
      jsonEncode(profiles),
    );
    selectedProfileId = studentId;
    profileAccessCode = '';
  }

  Future<bool> enter(String name) async {
    if (createSeparateProfile) return false;
    final clean = name.trim();
    final identity = await _identity(clean);
    studentToken = identity['studentToken']?.toString();
    final result = await _request('POST', '/api/student/enter', {
      'username': clean,
      ...identity,
    });
    if (result['exists'] != true) return false;
    await _rememberIdentity(result);
    _load(result['student'] as Map<String, dynamic>);
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('stepforger-student-name', playerName!);
    _syncAudio();
    notifyListeners();
    return true;
  }

  Future<void> create(
    String name,
    String selectedGender,
    String selectedAvatar,
  ) async {
    final identity = createSeparateProfile
        ? <String, dynamic>{}
        : await _identity(name);
    studentToken = identity['studentToken']?.toString();
    final result = await _request('POST', '/api/student/create', {
      'username': name.trim(),
      'gender': selectedGender,
      'avatarId': selectedAvatar,
      'data': _gameData(),
      ...identity,
      'newProfile': createSeparateProfile,
    });
    await _rememberIdentity(result);
    createSeparateProfile = false;
    _load(result['student'] as Map<String, dynamic>);
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('stepforger-student-name', playerName!);
    _syncAudio();
    notifyListeners();
  }

  void _load(Map<String, dynamic> row) {
    playerName = row['displayName']?.toString();
    gender = row['gender']?.toString();
    avatarId = row['avatarId']?.toString() ?? 'blue';
    coins = (row['coins'] as num?)?.toInt() ?? 300;
    energy = (row['energy'] as num?)?.toInt() ?? maxEnergy;
    energyUpdatedAt =
        (row['energyUpdatedAt'] as num?)?.toInt() ??
        DateTime.now().millisecondsSinceEpoch;
    hints = (row['hints'] as num?)?.toInt() ?? 2;
    heartBoosts = (row['heartBoosts'] as num?)?.toInt() ?? 0;
    owned =
        (row['owned'] as List?)?.map((e) => e.toString()).toList() ??
        [...defaultOwned];
    if (owned.isEmpty) owned = [...defaultOwned];
    owned = {...owned, 'hair-auto', 'shoes-white'}.toList();
    equipped = {
      ...defaultEquipped,
      ...?((row['equipped'] as Map?)?.map(
        (k, v) => MapEntry(k.toString(), v.toString()),
      )),
    };
    attempts = (row['attempts'] as Map? ?? {}).map(
      (k, v) => MapEntry(k.toString(), Map<String, dynamic>.from(v as Map)),
    );
    answeredQuestionIds = List<String>.from(
      row['answeredQuestionIds'] as List? ?? [],
    );
    guideCompleted = row['guideCompleted'] == true;
    storySeen = List<String>.from(row['storySeen'] as List? ?? []);
    progress = _numberMap(row['progress']);
    scores = _numberMap(row['scores']);
    _applyRegen();
  }

  Map<String, int> _numberMap(Object? value) {
    if (value is! Map) return <String, int>{};
    return value.map<String, int>(
      (k, v) => MapEntry(k.toString(), (v as num).toInt()),
    );
  }

  Map<String, dynamic> _gameData() => {
    'equipped': equipped,
    'coins': coins,
    'energy': energy,
    'energyUpdatedAt': energyUpdatedAt,
    'hints': hints,
    'heartBoosts': heartBoosts,
    'owned': owned,
    'progress': progress,
    'scores': scores,
    'attempts': attempts,
    'answeredQuestionIds': answeredQuestionIds,
    'guideCompleted': guideCompleted,
    'storySeen': storySeen,
  };

  Future<void> saveNow() async {
    if (!loggedIn || gender == null) return;
    final snapshot = jsonDecode(
      jsonEncode({
        'username': playerName,
        'studentId': studentId,
        'studentToken': studentToken,
        'gender': gender,
        'avatarId': avatarId,
        'data': _gameData(),
      }),
    ) as Map<String, dynamic>;
    final operation = _pendingSave
        .catchError((_) {})
        .then((_) => _saveSnapshot(snapshot));
    _pendingSave = operation;
    await operation;
  }

  Future<void> _saveSnapshot(Map<String, dynamic> snapshot) async {
    syncing = true;
    notifyListeners();
    try {
      final result = await _request('PUT', '/api/student/save', snapshot);
      if (playerName != snapshot['username']) return;
      final remote = result['student'] as Map<String, dynamic>;
      answeredQuestionIds = {
        ...answeredQuestionIds,
        ...List<String>.from(remote['answeredQuestionIds'] as List? ?? []),
      }.toList();
      guideCompleted = guideCompleted || remote['guideCompleted'] == true;
      storySeen = {
        ...storySeen,
        ...List<String>.from(remote['storySeen'] as List? ?? []),
      }.toList();
      for (final entry in _numberMap(remote['progress']).entries) {
        if (entry.value > (progress[entry.key] ?? 0)) {
          progress[entry.key] = entry.value;
        }
      }
      for (final entry in _numberMap(remote['scores']).entries) {
        if (entry.value > (scores[entry.key] ?? 0)) {
          scores[entry.key] = entry.value;
        }
      }
    } finally {
      syncing = false;
      notifyListeners();
    }
  }

  void changed() {
    notifyListeners();
    _saveTimer?.cancel();
    _saveTimer = Timer(const Duration(milliseconds: 450), () {
      saveNow().catchError((_) {});
    });
  }

  Future<void> logout() async {
    _saveTimer?.cancel();
    await saveNow();
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('stepforger-student-name');
    playerName = gender = null;
    studentId = selectedProfileId = null;
    studentToken = null;
    createSeparateProfile = false;
    avatarId = 'blue';
    coins = 300;
    energy = maxEnergy;
    hints = 2;
    heartBoosts = 0;
    energyUpdatedAt = DateTime.now().millisecondsSinceEpoch;
    owned = [...defaultOwned];
    equipped = {...defaultEquipped};
    attempts = {};
    answeredQuestionIds = [];
    guideCompleted = false;
    storySeen = [];
    progress = {};
    scores = {};
    _syncAudio();
    notifyListeners();
  }

  void setLanguage(String value) async {
    language = value;
    appLocale.value = value;
    notifyListeners();
    (await SharedPreferences.getInstance()).setString(
      'stepforger-language',
      value,
    );
  }

  void setReadAloud(bool value) async {
    readAloud = value;
    notifyListeners();
    await (await SharedPreferences.getInstance()).setBool(
      'stepforger-read-aloud',
      value,
    );
  }

  Future<void> setSound(bool value) async {
    sound = value;
    _syncAudio();
    notifyListeners();
    await (await SharedPreferences.getInstance()).setBool(
      'stepforger-sound',
      value,
    );
  }

  Future<void> setMusic(bool value) async {
    music = value;
    _syncAudio();
    notifyListeners();
    await (await SharedPreferences.getInstance()).setBool(
      'stepforger-music',
      value,
    );
  }

  int get totalPoints => scores.values.fold(0, (sum, score) => sum + score);
  Future<void> setMusicVolume(double value) async {
    musicVolume = value.clamp(0, 1);
    _syncAudio();
    notifyListeners();
    await (await SharedPreferences.getInstance()).setDouble(
      'stepforger-music-volume',
      musicVolume,
    );
  }

  Future<void> setSoundVolume(double value) async {
    soundVolume = value.clamp(0, 1);
    _syncAudio();
    notifyListeners();
    await (await SharedPreferences.getInstance()).setDouble(
      'stepforger-sound-volume',
      soundVolume,
    );
  }

  void startAudio() {
    _audio ??= GameAudio();
    _syncAudio();
  }

  void retryAudio() {
    if (_audioFailed) {
      _audioFailed = false;
      _syncAudio();
    }
  }

  void setAudioActive(bool value) {
    _audioActive = value;
    _syncAudio();
  }

  void _syncAudio() {
    final audio = _audio;
    if (audio == null) return;
    unawaited(
      audio
          .configure(
            music: music && loggedIn && _audioActive,
            musicVolume: musicVolume,
            sound: sound && _audioActive,
            soundVolume: soundVolume,
          )
          .catchError((Object e) {
            _audioFailed = true;
            debugPrint('StepForger audio unavailable: $e');
          }),
    );
  }

  void playEffect(String name) {
    unawaited(
      _audio?.effect(name).catchError((Object e) {
            debugPrint('StepForger sound unavailable: $e');
          }) ??
          Future<void>.value(),
    );
  }

  int get playerLevel => 1 + totalPoints ~/ 250;
  int get levelPoints => totalPoints % 250;

  Future<void> resetProgress() async {
    if (!loggedIn) return;
    final result = await _request('POST', '/api/student/reset', {
      'username': playerName,
      'studentId': studentId,
      'studentToken': studentToken,
    });
    _load(result['student'] as Map<String, dynamic>);
    notifyListeners();
  }

  void updateProfile(String selectedGender, String selectedAvatar) {
    gender = selectedGender;
    avatarId = selectedAvatar;
    changed();
  }

  bool spendEnergy({bool boost = false}) {
    _applyRegen();
    if (energy < 6) return false;
    energy -= 6;
    if (energy + 6 >= maxEnergy) {
      energyUpdatedAt = DateTime.now().millisecondsSinceEpoch;
    }
    if (boost && heartBoosts > 0) heartBoosts--;
    changed();
    return true;
  }

  void saveAttempt(Map<String, dynamic> attempt) {
    final mode = GameMode.values.byName(attempt['mode'] as String);
    final key = challengeKey(attempt['stationId'] as String, mode);
    final prior = attempts[key];
    if (prior?['id'] == attempt['id'] && prior?['finished'] == true) return;
    attempts[key] = Map<String, dynamic>.from(attempt);
    answeredQuestionIds = {
      ...answeredQuestionIds,
      ...(attempt['answers'] as List).map((a) => a['questionId'].toString()),
    }.toList();
    if (attempt['finished'] == true) {
      final score = (attempt['answers'] as List)
          .where((a) => a['correct'] == true)
          .length;
      final mastery = masteryScore(attempt);
      progress[key] = mastery > (progress[key] ?? 0)
          ? mastery
          : (progress[key] ?? 0);
      scores[key] = progress[key]!;
      coins += score * 10;
    }
    changed();
  }

  void completeLevel(String station, GameMode mode, int index, int stars) {
    final key = levelKey(station, mode, index);
    coins += mode.reward;
    progress[key] = stars > (progress[key] ?? 0) ? stars : progress[key]!;
    scores[key] = mode.reward > (scores[key] ?? 0) ? mode.reward : scores[key]!;
    changed();
  }

  bool useHint() {
    if (hints < 1) return false;
    hints--;
    changed();
    return true;
  }

  bool buy(ShopItem item) {
    if (owned.contains(item.id) || coins < item.price) return false;
    coins -= item.price;
    owned.add(item.id);
    changed();
    return true;
  }

  void equip(ShopItem item) {
    if (!owned.contains(item.id)) return;
    equipped[item.slot] = item.id;
    changed();
  }

  bool buyConsumable(String kind) {
    final price = switch (kind) {
      'hint' => 70,
      'energy' => 60,
      _ => 80,
    };
    if (coins < price) return false;
    coins -= price;
    if (kind == 'hint') {
      hints++;
    } else if (kind == 'energy') {
      energy += 50;
    } else {
      heartBoosts++;
    }
    changed();
    return true;
  }

  void _applyRegen() {
    if (energy >= maxEnergy) return;
    final now = DateTime.now().millisecondsSinceEpoch,
        ticks = (now - energyUpdatedAt) ~/ 60000;
    if (ticks <= 0) return;
    energy = (energy + ticks * 6).clamp(0, maxEnergy).toInt();
    energyUpdatedAt += ticks * 60000;
    changed();
  }

  @override
  void dispose() {
    _saveTimer?.cancel();
    _regenTimer?.cancel();
    _client.close();
    unawaited(_audio?.dispose().catchError((_) {}) ?? Future<void>.value());
    super.dispose();
  }
}

class StudentApiError implements Exception {
  StudentApiError(this.message);
  final String message;
  @override
  String toString() => message;
}
