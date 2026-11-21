import 'dart:async';

import 'package:flutter/material.dart';

import 'avatar_art.dart';
import 'game_data.dart';
import 'teacher_api.dart';
import 'ui.dart';

class TeacherPortal extends StatefulWidget {
  const TeacherPortal({super.key, required this.apiUrl, this.api});
  final String apiUrl;
  final TeacherApi? api;
  @override
  State<TeacherPortal> createState() => _TeacherPortalState();
}

class _TeacherPortalState extends State<TeacherPortal> {
  late final TeacherApi api = widget.api ?? TeacherApi(widget.apiUrl);
  final form = GlobalKey<FormState>();
  final username = TextEditingController(),
      password = TextEditingController(),
      confirm = TextEditingController(),
      search = TextEditingController();
  bool creating = false,
      visible = false,
      confirmVisible = false,
      busy = true,
      refreshing = false;
  String? error;
  String section = 'Dashboard', sort = 'Name';
  List<Map<String, dynamic>> students = [];
  Map<String, dynamic> summary = {}, selected = {};
  Timer? poll;
  @override
  void initState() {
    super.initState();
    unawaited(restore());
  }

  Future<void> restore() async {
    try {
      if (await api.restore()) await refresh();
    } catch (e) {
      error = e.toString();
    }
    if (mounted) setState(() => busy = false);
  }

  Future<void> refresh() async {
    if (refreshing) return;
    if (mounted) setState(() => refreshing = true);
    try {
      final data = await api.students();
      if (!mounted) return;
      setState(() {
        students = (data['students'] as List)
            .map((s) => Map<String, dynamic>.from(s as Map))
            .toList();
        summary = Map<String, dynamic>.from(data['summary'] as Map);
        if (selected.isNotEmpty) {
          selected =
              students.where((s) => s['id'] == selected['id']).firstOrNull ??
              {};
        }
        error = null;
      });
      poll ??= Timer.periodic(const Duration(seconds: 15), (_) => refresh());
    } catch (e) {
      if (!mounted) return;
      setState(() => error = e.toString());
      if (api.token == null) {
        poll?.cancel();
        poll = null;
      }
    } finally {
      if (mounted) setState(() => refreshing = false);
    }
  }

  Future<void> authenticate() async {
    if (!form.currentState!.validate()) return;
    setState(() {
      busy = true;
      error = null;
    });
    try {
      await api.authenticate(
        username.text,
        password.text,
        confirmPassword: creating ? confirm.text : null,
      );
      password.clear();
      confirm.clear();
      await refresh();
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> logout() async {
    try {
      await api.logout();
      poll?.cancel();
      poll = null;
      if (mounted) {
        setState(() {
          students = [];
          summary = {};
          selected = {};
          error = null;
          creating = false;
          visible = confirmVisible = false;
          section = 'Dashboard';
          search.clear();
        });
      }
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    }
  }

  Future<void> details(Map<String, dynamic> student) async {
    try {
      final fresh = await api.student(student['id'] as int);
      if (mounted) {
        setState(() {
          selected = fresh;
          section = 'Student Progress';
          error = null;
        });
      }
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    }
  }

  Future<void> accessCode() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: const Text('Create profile access code?'),
        content: const Text(
          'This code lets this student restore their profile on another device. Previous device credentials will be replaced. Share it only with this student.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialog, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(dialog, true),
            child: const Text('Create code'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    try {
      final result = await api.request('POST', '/api/teacher/student-access', {
        'studentId': selected['id'],
      });
      if (!mounted) return;
      await showDialog<void>(
        context: context,
        builder: (dialog) => AlertDialog(
          title: const Text('Student profile access code'),
          content: SelectableText(result['accessCode'] as String),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialog),
              child: const Text('Close'),
            ),
          ],
        ),
      );
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    }
  }

  @override
  void dispose() {
    poll?.cancel();
    username.dispose();
    password.dispose();
    confirm.dispose();
    search.dispose();
    if (widget.api == null) api.dispose();
    super.dispose();
  }

  Widget panel(Widget child) => Container(
    padding: const EdgeInsets.all(20),
    decoration: BoxDecoration(
      color: const Color(0xff15333f).withValues(alpha: .91),
      borderRadius: BorderRadius.circular(20),
      border: Border.all(color: const Color(0xff89bfe5).withValues(alpha: .55)),
    ),
    child: child,
  );
  Widget heading(String text) => Text(
    text,
    style: const TextStyle(
      fontFamily: 'Orbitron',
      fontSize: 24,
      fontWeight: FontWeight.w900,
      color: Color(0xffffe4a4),
    ),
  );
  Widget action(
    String label,
    VoidCallback? callback, {
    Color color = const Color(0xff3265bc),
  }) => StepButton(
    label: label,
    onPressed: callback,
    polished: true,
    color: color,
    labelFontSize: 14,
  );
  InputDecoration input(String label, {Widget? suffix}) => InputDecoration(
    labelText: label,
    labelStyle: const TextStyle(color: Color(0xffc5ddd9)),
    filled: true,
    fillColor: const Color(0xff102934),
    suffixIcon: suffix,
    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
    enabledBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(12),
      borderSide: const BorderSide(color: Color(0xff87b1bb)),
    ),
  );
  Widget passwordField(TextEditingController controller, bool confirmation) =>
      TextFormField(
        controller: controller,
        obscureText: !(confirmation ? confirmVisible : visible),
        maxLength: 128,
        autofillHints: [
          creating ? AutofillHints.newPassword : AutofillHints.password,
        ],
        decoration: input(
          confirmation ? 'Confirm Password' : 'Password',
          suffix: IconButton(
            tooltip: (confirmation ? confirmVisible : visible)
                ? 'Hide password'
                : 'Show password',
            color: const Color(0xffa7d8f4),
            icon: Icon(
              (confirmation ? confirmVisible : visible)
                  ? Icons.visibility_off
                  : Icons.visibility,
            ),
            onPressed: () => setState(() {
              if (confirmation) {
                confirmVisible = !confirmVisible;
              } else {
                visible = !visible;
              }
            }),
          ),
        ),
        validator: (value) => value == null || value.isEmpty
            ? 'Enter your password.'
            : confirmation && value != password.text
            ? 'Passwords do not match.'
            : value.length < 6
            ? 'Use at least 6 characters.'
            : null,
      );
  Widget auth() => Center(
    child: ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 480),
      child: panel(
        Form(
          key: form,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Icon(
                Icons.school_rounded,
                size: 45,
                color: Color(0xff9ecaff),
              ),
              const SizedBox(height: 12),
              heading(creating ? 'Create teacher account' : 'Teacher login'),
              const SizedBox(height: 24),
              TextFormField(
                controller: username,
                maxLength: 30,
                autofillHints: const [AutofillHints.username],
                decoration: input('Username'),
                validator: (v) => (v?.trim().length ?? 0) < 3
                    ? 'Use at least 3 characters.'
                    : null,
              ),
              const SizedBox(height: 12),
              passwordField(password, false),
              if (creating) ...[
                const SizedBox(height: 12),
                passwordField(confirm, true),
              ],
              const SizedBox(height: 16),
              action(
                busy
                    ? 'Please wait'
                    : creating
                    ? 'Register'
                    : 'Log in',
                busy ? null : authenticate,
              ),
              TextButton(
                onPressed: busy
                    ? null
                    : () => setState(() {
                        creating = !creating;
                        visible = confirmVisible = false;
                        password.clear();
                        confirm.clear();
                        error = null;
                      }),
                child: Text(
                  creating
                      ? 'Already registered? Log in'
                      : 'New teacher? Create an account',
                  style: const TextStyle(color: Color(0xffa7d8f4)),
                ),
              ),
              action('Back to Home', () => Navigator.pop(context)),
            ],
          ),
        ),
      ),
    ),
  );

  Map metrics(Map student) => student['metrics'] as Map? ?? {};
  Widget avatar(Map student, {double size = 52}) => AvatarArt(
    equipped: Map<String, String>.from(student['equipped'] as Map),
    gender: student['gender'] as String?,
    avatarId: student['avatarId'] as String,
    size: size,
  );
  Widget progress(num value) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text('$value%'),
      const SizedBox(height: 5),
      LinearProgressIndicator(
        value: value / 100,
        color: const Color(0xff66dfbe),
        backgroundColor: const Color(0xff315461),
        minHeight: 7,
        borderRadius: BorderRadius.circular(8),
      ),
    ],
  );
  String date(dynamic value) {
    if (value == null) return 'No gameplay recorded';
    final d = DateTime.tryParse('${value.toString().replaceFirst(' ', 'T')}Z')
        ?.toLocal();
    return d == null
        ? value.toString()
        : '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')} ${d.hour.toString().padLeft(2, '0')}:${d.minute.toString().padLeft(2, '0')}';
  }

  String modeProgress(Map student, String mode) {
    final ds = (metrics(student)['difficulties'] as List).where(
      (d) => d['mode'] == mode,
    );
    return '${ds.where((d) => d['status'] == 'completed').length}/5';
  }

  Widget summaryCards() => Wrap(
    spacing: 12,
    runSpacing: 12,
    children: [
      for (final entry in [
        (
          'Total Students',
          '${summary['totalStudents'] ?? 0}',
          Icons.people,
          const Color(0xffa5caff),
        ),
        (
          'Active Students',
          '${summary['activeStudents'] ?? 0}',
          Icons.bolt,
          const Color(0xff8de3be),
        ),
        (
          'Total Stars Earned',
          '${summary['totalStars'] ?? 0}',
          Icons.star,
          const Color(0xffffd880),
        ),
        (
          'Average Student Progress',
          '${summary['averageProgress'] ?? 0}%',
          Icons.trending_up,
          const Color(0xffd6b0ff),
        ),
      ])
        SizedBox(
          width: 240,
          child: panel(
            Row(
              children: [
                Icon(entry.$3, color: entry.$4),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(entry.$1, style: const TextStyle(fontSize: 12)),
                      Text(
                        entry.$2,
                        style: TextStyle(
                          fontSize: 27,
                          color: entry.$4,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
    ],
  );
  Widget studentList(double width) {
    final query = search.text.trim().toLowerCase();
    final matching = students
        .where((s) => s['displayName'].toString().toLowerCase().contains(query))
        .toList();
    matching.sort(
      (a, b) => sort == 'Stars'
          ? (metrics(b)['stars'] as num).compareTo(metrics(a)['stars'] as num)
          : sort == 'Progress'
          ? (metrics(b)['overallProgress'] as num).compareTo(
              metrics(a)['overallProgress'] as num,
            )
          : a['displayName'].toString().compareTo(b['displayName'].toString()),
    );
    return panel(
      Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          heading(
            section == 'Student Progress' ? 'Choose a student' : 'Students',
          ),
          const SizedBox(height: 16),
          TextField(
            controller: search,
            onChanged: (_) => setState(() {}),
            decoration: input(
              'Search students by name',
              suffix: IconButton(
                tooltip: 'Clear search',
                onPressed: () => setState(search.clear),
                icon: const Icon(Icons.clear, color: Colors.white),
              ),
            ),
          ),
          const SizedBox(height: 8),
          DropdownButton<String>(
            value: sort,
            dropdownColor: const Color(0xff173b49),
            style: const TextStyle(fontFamily: 'Poppins', color: Colors.white),
            items: ['Name', 'Stars', 'Progress']
                .map(
                  (s) => DropdownMenuItem(value: s, child: Text('Sort by $s')),
                )
                .toList(),
            onChanged: (v) => setState(() => sort = v!),
          ),
          if (matching.isEmpty)
            Padding(
              padding: const EdgeInsets.all(20),
              child: Text(
                query.isEmpty
                    ? 'No students have joined yet. Student profiles appear here automatically.'
                    : 'No students match this name. Try another name or clear the search.',
              ),
            )
          else if (width >= 900)
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: DataTable(
                headingTextStyle: const TextStyle(
                  fontFamily: 'Poppins',
                  color: Color(0xff94dfce),
                  fontWeight: FontWeight.bold,
                ),
                dataTextStyle: const TextStyle(
                  fontFamily: 'Poppins',
                  color: Colors.white,
                ),
                columns: [
                  for (final title in [
                    'Student Name',
                    'Avatar',
                    'Stars',
                    'Coins',
                    'Energy',
                    'Easy',
                    'Medium',
                    'Hard',
                    'Overall',
                    'Last Activity',
                    'Details',
                  ])
                    DataColumn(label: Text(title)),
                ],
                rows: matching
                    .map(
                      (s) => DataRow(
                        cells: [
                          DataCell(
                            Text('${s['displayName']} (${s['profileCode']})'),
                          ),
                          DataCell(avatar(s, size: 42)),
                          DataCell(Text('${metrics(s)['stars']}')),
                          DataCell(Text('${s['coins']}')),
                          DataCell(Text('${s['energy']}/50')),
                          for (final m in ['easy', 'normal', 'hard'])
                            DataCell(Text(modeProgress(s, m))),
                          DataCell(
                            SizedBox(
                              width: 100,
                              child: progress(
                                metrics(s)['overallProgress'] as num,
                              ),
                            ),
                          ),
                          DataCell(Text(date(s['lastActivity']))),
                          DataCell(
                            TextButton(
                              onPressed: () => details(s),
                              child: const Text(
                                'View Details',
                                style: TextStyle(color: Color(0xff9bd9ff)),
                              ),
                            ),
                          ),
                        ],
                      ),
                    )
                    .toList(),
              ),
            )
          else
            ...matching.map(
              (s) => Padding(
                padding: const EdgeInsets.symmetric(vertical: 12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        avatar(s),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            '${s['displayName']} (${s['profileCode']})',
                            style: const TextStyle(fontWeight: FontWeight.bold),
                          ),
                        ),
                      ],
                    ),
                    Text(
                      '${metrics(s)['stars']} stars  |  ${s['coins']} coins  |  ${s['energy']}/50 energy',
                    ),
                    Text(
                      'Easy ${modeProgress(s, 'easy')}  |  Medium ${modeProgress(s, 'normal')}  |  Hard ${modeProgress(s, 'hard')}',
                    ),
                    progress(metrics(s)['overallProgress'] as num),
                    Text('Last activity: ${date(s['lastActivity'])}'),
                    const SizedBox(height: 8),
                    action('View Details', () => details(s)),
                    const Divider(color: Color(0xff4d7280)),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget studentDetails() {
    final s = selected, m = metrics(s);
    return panel(
      Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Wrap(
            spacing: 16,
            runSpacing: 12,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              avatar(s, size: 80),
              heading('${s['displayName']} (${s['profileCode']})'),
            ],
          ),
          Text('Joined: ${date(s['createdAt'])}'),
          Text('Last activity: ${date(s['lastActivity'])}'),
          const SizedBox(height: 16),
          Text(
            '${s['coins']} coins   |   ${s['energy']}/50 energy   |   ${m['stars']} stars',
          ),
          Text(
            'Questions answered: ${m['questionsAnswered']}   |   Correct: ${m['correct']}   |   Incorrect: ${m['incorrect']}',
          ),
          const SizedBox(height: 10),
          progress(m['overallProgress'] as num),
          const SizedBox(height: 12),
          Text(
            m['historyNote'] as String,
            style: const TextStyle(fontSize: 12, color: Color(0xffb7cdd3)),
          ),
          const SizedBox(height: 20),
          for (final mode in ['easy', 'normal', 'hard']) ...[
            heading(
              mode == 'normal'
                  ? 'Medium'
                  : mode == 'easy'
                  ? 'Easy'
                  : 'Hard',
            ),
            const SizedBox(height: 10),
            Wrap(
              spacing: 12,
              runSpacing: 12,
              children: [
                for (final d in (m['difficulties'] as List).where(
                  (d) => d['mode'] == mode,
                ))
                  SizedBox(
                    width: 250,
                    child: Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        border: Border.all(color: const Color(0xff598f9c)),
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            stations
                                .firstWhere((s) => s.id == d['stationId'])
                                .name,
                            style: const TextStyle(
                              fontSize: 17,
                              fontWeight: FontWeight.bold,
                              color: Color(0xffffdc91),
                            ),
                          ),
                          Text(d['status'] as String),
                          Row(
                            children: [
                              for (var i = 0; i < 5; i++)
                                Icon(
                                  i < (d['stars'] as int)
                                      ? Icons.star_rounded
                                      : Icons.star_outline_rounded,
                                  color: const Color(0xffffd77c),
                                  size: 22,
                                ),
                            ],
                          ),
                          Text(
                            'Best score: ${d['bestScore'] ?? 'No score'}${d['bestScore'] == null ? '' : '/5'}',
                          ),
                          Text(
                            'Answered: ${d['questionsAnswered']} | Correct: ${d['correct']}',
                          ),
                          Text(
                            'Incorrect: ${d['incorrect']} | Finished attempts: ${d['completedAttempts']}',
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 20),
          ],
          if ((s['progress'] as Map? ?? {}).keys.any(
            (k) => !k.toString().endsWith(':100'),
          ))
            ExpansionTile(
              title: const Text(
                'Previous version progress',
                style: TextStyle(color: Colors.white),
              ),
              children: [
                for (final entry in (s['progress'] as Map).entries.where(
                  (e) => !e.key.toString().endsWith(':100'),
                ))
                  Text(
                    '${entry.key}: ${entry.value} stars; score ${(s['scores'] as Map? ?? {})[entry.key] ?? 0}',
                  ),
              ],
            ),
          action('Create profile access code', accessCode),
          const SizedBox(height: 12),
          action(
            'Back to students',
            () => setState(() {
              selected = {};
              section = 'Students';
            }),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) => GameScaffold(
    scene: true,
    title: 'Teacher Portal',
    back: () => Navigator.pop(context),
    child: Theme(
      data: Theme.of(context).copyWith(
        textTheme: Theme.of(context).textTheme.apply(
          fontFamily: 'Poppins',
          bodyColor: Colors.white,
          displayColor: Colors.white,
        ),
      ),
      child: DefaultTextStyle(
        style: const TextStyle(
          fontFamily: 'Poppins',
          color: Colors.white,
          fontSize: 14,
          height: 1.5,
        ),
        child: LayoutBuilder(
          builder: (context, bounds) => SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 1200),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    if (error != null)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: panel(
                          Text(
                            error!,
                            key: const ValueKey('teacher-error'),
                            style: const TextStyle(color: Color(0xffffbdad)),
                          ),
                        ),
                      ),
                    if (busy)
                      const Center(child: CircularProgressIndicator())
                    else if (api.token == null)
                      auth()
                    else ...[
                      panel(
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            heading('STEPFORGER Teacher Dashboard'),
                            Text('Teacher: ${api.username}'),
                            const SizedBox(height: 12),
                            Wrap(
                              spacing: 8,
                              runSpacing: 8,
                              children: [
                                for (final name in [
                                  'Dashboard',
                                  'Students',
                                  'Student Progress',
                                ])
                                  action(
                                    name,
                                    () => setState(() {
                                      section = name;
                                      if (name != 'Student Progress') {
                                        selected = {};
                                      }
                                    }),
                                  ),
                                action(
                                  'Logout',
                                  logout,
                                  color: const Color(0xffb33b63),
                                ),
                                action(
                                  refreshing ? 'Refreshing' : 'Refresh',
                                  refreshing ? null : refresh,
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 16),
                      if (section == 'Dashboard') ...[
                        summaryCards(),
                        const SizedBox(height: 8),
                        panel(
                          Text(summary['activityDefinition']?.toString() ?? ''),
                        ),
                        const SizedBox(height: 16),
                      ],
                      if (section == 'Student Progress' && selected.isNotEmpty)
                        studentDetails()
                      else
                        studentList(bounds.maxWidth),
                    ],
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}
