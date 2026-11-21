import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class TeacherApiError implements Exception {
  TeacherApiError(this.message, this.status);
  final String message;
  final int status;
  @override
  String toString() => message;
}

class TeacherApi {
  TeacherApi(this.baseUrl, {http.Client? client})
    : _client = client ?? http.Client();
  final String baseUrl;
  final http.Client _client;
  String? token, username;
  Future<Map<String, dynamic>> request(
    String method,
    String path, [
    Map<String, dynamic>? body,
  ]) async {
    final headers = {
      'Content-Type': 'application/json',
      if (token != null) 'Authorization': 'Bearer $token',
    };
    final http.Response response;
    try {
      response =
          await (method == 'GET'
                  ? _client.get(Uri.parse('$baseUrl$path'), headers: headers)
                  : _client.post(
                      Uri.parse('$baseUrl$path'),
                      headers: headers,
                      body: jsonEncode(body ?? {}),
                    ))
              .timeout(const Duration(seconds: 15));
    } catch (_) {
      throw TeacherApiError(
        'Cannot reach the server. Check your connection and try again.',
        0,
      );
    }
    final data = jsonDecode(response.body) as Map<String, dynamic>;
    if (response.statusCode >= 400) {
      if (response.statusCode == 401 && method == 'GET') await forget();
      throw TeacherApiError(
        data['error']?.toString() ?? 'Please try again.',
        response.statusCode,
      );
    }
    return data;
  }

  Future<bool> restore() async {
    token = (await SharedPreferences.getInstance()).getString(
      'stepforger-teacher-token',
    );
    if (token == null) return false;
    try {
      username =
          (await request('GET', '/api/teacher/me'))['username'] as String;
      return true;
    } on TeacherApiError catch (e) {
      if (e.status == 401) return false;
      rethrow;
    }
  }

  Future<void> authenticate(
    String name,
    String password, {
    String? confirmPassword,
  }) async {
    final data = await request(
      'POST',
      '/api/teacher/${confirmPassword == null ? 'login' : 'register'}',
      {
        'username': name.trim(),
        'password': password,
        'confirmPassword': ?confirmPassword,
      },
    );
    token = data['token'] as String;
    username = data['username'] as String;
    await (await SharedPreferences.getInstance()).setString(
      'stepforger-teacher-token',
      token!,
    );
  }

  Future<void> forget() async {
    token = username = null;
    await (await SharedPreferences.getInstance()).remove(
      'stepforger-teacher-token',
    );
  }

  Future<void> logout() async {
    await request('POST', '/api/teacher/logout');
    await forget();
  }

  Future<Map<String, dynamic>> students() =>
      request('GET', '/api/teacher/students');
  Future<Map<String, dynamic>> student(int id) async =>
      (await request('GET', '/api/teacher/student?id=$id'))['student']
          as Map<String, dynamic>;
  void dispose() => _client.close();
}
