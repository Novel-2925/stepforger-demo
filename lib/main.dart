import 'package:flutter/material.dart';

import 'game_controller.dart';
import 'guide_screens.dart';
import 'challenges.dart';
import 'station_tutorial.dart';
import 'game_scope.dart';
import 'student_screens.dart';
import 'ui.dart';
import 'audio_lifecycle.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await QuestionBank.load();
  await Tutorials.load();
  final game = GameController();
  await game.initialize();
  runApp(
    GameScope(
      game: game,
      child: AudioLifecycle(
        game: game,
        child: StepForgerApp(game: game),
      ),
    ),
  );
}

class StepForgerApp extends StatelessWidget {
  const StepForgerApp({super.key, required this.game});
  final GameController game;
  @override
  Widget build(BuildContext context) => MaterialApp(
    debugShowCheckedModeBanner: false,
    title: 'StepForger',
    theme: ThemeData(
      colorScheme: ColorScheme.fromSeed(
        seedColor: red,
        primary: red,
        secondary: blue,
        surface: panel,
      ),
      useMaterial3: true,
      scaffoldBackgroundColor: cream,
      cardTheme: CardThemeData(
        color: panel,
        elevation: 6,
        shadowColor: ink.withValues(alpha: .35),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(8),
          side: const BorderSide(color: ink, width: 2),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: panel,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(8),
          side: const BorderSide(color: ink, width: 2),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Colors.white,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(5),
          borderSide: const BorderSide(color: ink, width: 2),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(5),
          borderSide: const BorderSide(color: blue, width: 3),
        ),
      ),
      textTheme: const TextTheme(
        headlineMedium: TextStyle(fontWeight: FontWeight.w900),
        titleLarge: TextStyle(fontWeight: FontWeight.w900),
        titleMedium: TextStyle(fontWeight: FontWeight.w800),
      ),
    ),
    home: AnimatedBuilder(
      animation: game,
      builder: (_, _) => game.loggedIn
          ? GuideHomeScreen(game: game)
          : WelcomeScreen(game: game),
    ),
  );
}
