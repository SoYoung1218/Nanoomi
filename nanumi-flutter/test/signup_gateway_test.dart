import 'dart:convert';
import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:nanumi/data.dart';
import 'package:nanumi/screens/auth.dart';

void main() {
  final calls = <http.Request>[];
  final received = Completer<void>();
  final client = SupabaseClient(
    'https://example.test',
    'public-test',
    httpClient: MockClient((request) async {
      calls.add(request);
      if (!received.isCompleted) received.complete();
      return http.Response(
        jsonEncode({
          'data': {
            'user': {
              'id': 'fixture-user',
              'aud': 'authenticated',
              'email': 'fixture@example.com',
              'app_metadata': {},
              'user_metadata': {},
              'created_at': '2026-11-19T00:00:00Z',
            },
            'session': null,
          },
        }),
        200,
        headers: {'content-type': 'application/json'},
      );
    }),
  );
  tearDownAll(() => client.dispose());
  testWidgets(
    'email signup uses the server policy gateway, preserving confirmation flow',
    (tester) async {
      await tester.pumpWidget(
        MaterialApp(home: EmailAuth(data: NanumiData(client))),
      );
      await tester.tap(find.text('이메일로 회원가입'));
      await tester.pump();
      final fields = find.byType(TextFormField);
      await tester.enterText(fields.at(0), 'fixture@example.com');
      await tester.enterText(fields.at(1), 'example9!');
      await tester.enterText(fields.at(2), 'example9!');
      await tester.ensureVisible(find.text('인증 메일 받기'));
      await tester.runAsync(() async {
        await tester.tap(find.text('인증 메일 받기'));
        await received.future.timeout(const Duration(seconds: 5));
        for (var i = 0; i < 100; i++) {
          await Future<void>.delayed(const Duration(milliseconds: 20));
          await tester.pump();
          if (find.text('인증 메일을 확인한 뒤 로그인해 주세요.').evaluate().isNotEmpty) break;
        }
      });
      await tester.pumpAndSettle();
      expect(calls.length, 1);
      expect(calls.single.url.path, '/functions/v1/nanumi-signup');
      final body = jsonDecode(calls.single.body) as Map;
      expect(body['password'], 'example9!');
      expect(body['email'], 'fixture@example.com');
      expect(body['redirectTo'], 'kr.nanumi.app://login-callback/');
      expect(
        find.text('인증 메일을 확인한 뒤 로그인해 주세요.'),
        findsOneWidget,
        reason: tester
            .widgetList<Text>(find.byType(Text))
            .map((w) => w.data)
            .join('|'),
      );
    },
  );
}
