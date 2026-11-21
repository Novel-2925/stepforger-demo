import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:stepforger/game_data.dart';
import 'package:stepforger/teacher_api.dart';
import 'package:stepforger/teacher_portal.dart';
import 'package:stepforger/ui.dart';

Map<String, dynamic> student() => {
  'id': 7,
  'profileCode': 'SF-7',
  'displayName': 'Jescel',
  'gender': 'female',
  'avatarId': 'blue',
  'equipped': defaultEquipped,
  'coins': 330,
  'energy': 44,
  'createdAt': '2026-10-01 09:00:00',
  'lastActivity': '2026-10-16 09:00:00',
  'metrics': {
    'stars': 3,
    'overallProgress': 7,
    'questionsAnswered': 5,
    'correct': 3,
    'incorrect': 2,
    'active': true,
    'historyNote': 'Retained attempts only.',
    'difficulties': [
      for (final s in stations)
        for (final mode in ['easy', 'normal', 'hard'])
          {
            'stationId': s.id,
            'mode': mode,
            'bestScore': mode == 'easy' && s.id == 'home' ? 3 : null,
            'stars': mode == 'easy' && s.id == 'home' ? 3 : 0,
            'questionsAnswered': 5,
            'correct': 3,
            'incorrect': 2,
            'completedAttempts': 1,
            'status': 'completed',
          },
    ],
  },
};
void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));
  for (final size in [const Size(640, 360), const Size(1280, 800)]) {
    testWidgets(
      'teacher validation, eye control, live records, search, details and logout at $size',
      (tester) async {
        tester.view.physicalSize = size;
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);
        final calls = <http.Request>[];
        final api = TeacherApi(
          'http://test',
          client: MockClient((request) async {
            calls.add(request);
            Object result;
            switch (request.url.path) {
              case '/api/teacher/register':
                final body = jsonDecode(request.body);
                expect(body['confirmPassword'], body['password']);
                result = {'token': 'test-session', 'username': 'MsCruz'};
              case '/api/teacher/students':
                expect(request.headers['Authorization'], 'Bearer test-session');
                result = {
                  'students': [student()],
                  'summary': {
                    'totalStudents': 1,
                    'activeStudents': 1,
                    'totalStars': 3,
                    'averageProgress': 7,
                    'activityDefinition': 'Active in the last 7 days.',
                  },
                };
              case '/api/teacher/student':
                expect(request.url.queryParameters['id'], '7');
                result = {'student': student()};
              default:
                result = {'ok': true};
            }
            return http.Response(jsonEncode(result), 200);
          }),
        );
        await tester.pumpWidget(
          MaterialApp(
            home: TeacherPortal(apiUrl: 'http://test', api: api),
          ),
        );
        await tester.pumpAndSettle();
        await tester.ensureVisible(find.text('New teacher? Create an account'));
        await tester.tap(find.text('New teacher? Create an account'));
        await tester.pumpAndSettle();
        final fields = find.byType(TextFormField);
        await tester.enterText(fields.at(0), 'MsCruz');
        await tester.enterText(fields.at(1), 'secret123');
        await tester.enterText(fields.at(2), 'wrong');
        final register = find.byWidgetPredicate(
          (w) => w is StepButton && w.label == 'Register',
        );
        await tester.ensureVisible(register);
        await tester.tap(register);
        await tester.pumpAndSettle();
        expect(find.text('Passwords do not match.'), findsOneWidget);
        expect(calls, isEmpty);
        await tester.ensureVisible(find.byTooltip('Show password').first);
        await tester.tap(find.byTooltip('Show password').first);
        await tester.pumpAndSettle();
        expect(
          tester.widget<TextField>(find.byType(TextField).at(1)).obscureText,
          false,
        );
        await tester.enterText(fields.at(2), 'secret123');
        await tester.ensureVisible(register);
        await tester.tap(register);
        await tester.pumpAndSettle();
        expect(find.text('STEPFORGER Teacher Dashboard'), findsOneWidget);
        final search = find.byType(TextField);
        await tester.ensureVisible(search);
        await tester.enterText(search, 'missing');
        await tester.pumpAndSettle();
        expect(find.textContaining('No students match'), findsOneWidget);
        await tester.enterText(search, 'JESC');
        await tester.pumpAndSettle();
        expect(find.textContaining('Jescel'), findsOneWidget);
        final details = find.textContaining(
          RegExp(r'^view details$', caseSensitive: false),
        );
        await tester.ensureVisible(details);
        await tester.tap(details);
        await tester.pumpAndSettle();
        expect(find.textContaining('Questions answered: 5'), findsOneWidget);
        expect(find.text('Best score: 3/5'), findsNWidgets(1));
        final logout = find.byWidgetPredicate(
          (w) => w is StepButton && w.label == 'Logout',
        );
        await tester.ensureVisible(logout);
        await tester.tap(logout);
        await tester.pumpAndSettle();
        expect(find.text('Teacher login'), findsOneWidget);
        expect(
          (await SharedPreferences.getInstance()).getString(
            'stepforger-teacher-token',
          ),
          isNull,
        );
        expect(tester.takeException(), isNull);
        await tester.pumpWidget(const SizedBox());
        api.dispose();
      },
    );
  }
  test('expired teacher session is rejected and removed', () async {
    SharedPreferences.setMockInitialValues({
      'stepforger-teacher-token': 'expired',
    });
    final api = TeacherApi(
      'http://test',
      client: MockClient(
        (_) async => http.Response('{"error":"Session expired"}', 401),
      ),
    );
    expect(await api.restore(), false);
    expect(api.token, isNull);
    api.dispose();
  });
}
