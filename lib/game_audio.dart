import 'dart:async';

import 'package:audioplayers/audioplayers.dart';

abstract class AudioOutput {
  Future<void> play(String asset, double volume, {bool loop = false});
  Future<void> setVolume(double volume);
  Future<void> pause();
  Future<void> resume();
  Future<void> stop();
  Future<void> dispose();
}

class PlayerOutput implements AudioOutput {
  final AudioPlayer player = AudioPlayer();
  @override
  Future<void> play(String asset, double volume, {bool loop = false}) async {
    await player.setReleaseMode(loop ? ReleaseMode.loop : ReleaseMode.stop);
    await player.play(AssetSource(asset), volume: volume);
  }

  @override
  Future<void> setVolume(double volume) => player.setVolume(volume);
  @override
  Future<void> pause() => player.pause();
  @override
  Future<void> resume() => player.resume();
  @override
  Future<void> stop() => player.stop();
  @override
  Future<void> dispose() => player.dispose();
}

/// One music player survives navigation; sound effects have a separate channel.
class GameAudio {
  GameAudio({AudioOutput? background, AudioOutput? effects})
    : background = background ?? PlayerOutput(),
      effects = effects ?? PlayerOutput();
  final AudioOutput background, effects;
  bool _loaded = false, _playing = false, _disposed = false;
  bool _music = false, _sound = true;
  double _musicVolume = .3, _soundVolume = .7;
  int _revision = 0;
  Timer? _fade;
  Future<void> _pending = Future.value();
  Future<void> configure({
    required bool music,
    required double musicVolume,
    required bool sound,
    required double soundVolume,
  }) {
    if (_disposed) return Future.value();
    _music = music;
    _musicVolume = musicVolume.clamp(0, 1);
    _sound = sound;
    _soundVolume = soundVolume.clamp(0, 1);
    final revision = ++_revision;
    _fade?.cancel();
    // Mute immediately, even if a previous asynchronous play is still preparing.
    if (!music || musicVolume == 0) {
      unawaited(background.setVolume(0).catchError((_) {}));
    }
    if (!sound || soundVolume == 0) {
      unawaited(effects.stop().catchError((_) {}));
    }
    _pending = _pending.catchError((_) {}).then((_) async {
      if (_disposed || revision != _revision) return;
      await effects.setVolume(_sound ? _soundVolume : 0);
      if (!_music || _musicVolume == 0) {
        if (_loaded) await background.pause();
        _playing = false;
        return;
      }
      if (!_loaded) {
        await background.play('audio/village-adventure.wav', 0, loop: true);
        _loaded = true;
      } else if (!_playing) {
        await background.resume();
      }
      if (_disposed || revision != _revision) {
        await background.setVolume(0);
        return;
      }
      if (!_playing) {
        _playing = true;
        var step = 0;
        _fade = Timer.periodic(const Duration(milliseconds: 40), (timer) {
          if (_disposed || revision != _revision) {
            timer.cancel();
            return;
          }
          step++;
          unawaited(
            background.setVolume(_musicVolume * step / 6).catchError((_) {}),
          );
          if (step == 6) timer.cancel();
        });
      } else {
        await background.setVolume(_musicVolume);
      }
    });
    return _pending;
  }

  Future<void> effect(String name) async {
    if (_disposed || !_sound || _soundVolume == 0) return;
    final asset = const {'click', 'correct', 'wrong', 'coin'}.contains(name)
        ? name
        : 'click';
    await effects.play('audio/$asset.wav', _soundVolume);
    if (!_sound || _soundVolume == 0 || _disposed) await effects.stop();
  }

  Future<void> dispose() async {
    if (_disposed) return;
    _disposed = true;
    _revision++;
    _fade?.cancel();
    await _pending.catchError((_) {});
    await Future.wait([background.dispose(), effects.dispose()]);
  }
}
