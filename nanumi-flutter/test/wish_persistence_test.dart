import 'dart:async';
import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:nanumi/data.dart';

class MemberData extends NanumiData {
  MemberData(super.client);
  @override
  String? get uid => 'test-owner';
}

void main() {
  test('wish state is immediate, locked per item, and restored after a rejected write', () async {
    var response = Completer<http.Response>();
    final requests = <http.Request>[];
    final client = SupabaseClient(
      'https://example.test',
      'public-test-key',
      httpClient: MockClient((request) {
        requests.add(request);
        return response.future;
      }),
    );
    final data = MemberData(client);
    data.wishes.add(2);
    final adding = data.wish(1);
    expect(data.wishes, {1, 2});
    await data.wish(1); // A double tap cannot submit a second request.
    await Future<void>.delayed(Duration.zero);
    expect(requests.length, 1);
    expect(jsonDecode(requests.single.body)['user_id'], 'test-owner');
    response.complete(http.Response('', 201, request: requests.single));
    await adding;
    expect(data.wishes, {1, 2});
    response = Completer<http.Response>();
    final removing = data.wish(1);
    expect(data.wishes, {2});
    final failed = expectLater(removing, throwsA(isA<PostgrestException>()));
    await Future<void>.delayed(Duration.zero);
    response.complete(
      http.Response(
        '{"message":"not permitted","code":"42501"}',
        403,
        headers: {'content-type': 'application/json'},
        request: requests.last,
      ),
    );
    await failed;
    expect(data.wishes, {1, 2});
    expect(requests.last.method, 'DELETE');
    await client.dispose();
  });
}
