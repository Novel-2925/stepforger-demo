import 'package:flutter/material.dart';

import 'game_controller.dart';

class AudioLifecycle extends StatefulWidget {
  const AudioLifecycle({super.key, required this.game, required this.child});
  final GameController game;
  final Widget child;
  @override
  State<AudioLifecycle> createState() => _AudioLifecycleState();
}

class _AudioLifecycleState extends State<AudioLifecycle>
    with WidgetsBindingObserver {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    widget.game.startAudio();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    widget.game.setAudioActive(state == AppLifecycleState.resumed);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    widget.game.setAudioActive(false);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Listener(
    onPointerDown: (_) => widget.game.retryAudio(),
    child: widget.child,
  );
}
