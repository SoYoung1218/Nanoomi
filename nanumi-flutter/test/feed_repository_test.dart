import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:nanumi/data.dart';

void main() {
  test('lookahead fetch keeps five-item page offsets, filters, and newest ordering', () async {
    final calls = <Uri>[];
    final client = SupabaseClient(
      'https://example.test',
      'public-test-key',
      httpClient: MockClient((r) async {
        calls.add(r.url);
        return http.Response(
          jsonEncode([
            {'id': 6},
          ]),
          200,
          headers: {'content-type': 'application/json'},
          request: r,
        );
      }),
    );
    final data = NanumiData(client);
    await data.feed(
      event: 'd1',
      state: '종료',
      page: 0,
      size: 5,
      lookahead: true,
    );
    await data.feed(
      event: 'd1',
      state: '종료',
      page: 1,
      size: 5,
      lookahead: true,
    );
    expect(calls[0].queryParameters['offset'], '0');
    expect(calls[1].queryParameters['offset'], '5');
    expect(calls[1].queryParameters['limit'], '6');
    expect(calls[1].queryParameters['event_id'], 'eq.d1');
    expect(calls[1].queryParameters['state'], 'eq.ended');
    expect(
      calls[1].queryParameters['order'],
      'created_at.desc.nullslast,id.desc.nullslast',
    );
    await data.feedByArtists(['BTS', 'TXT'], lookahead: true);
    expect(calls[2].queryParameters['artist_name'], contains('BTS'));
    expect(calls[2].queryParameters['artist_name'], contains('TXT'));
    expect(calls[2].queryParameters['event_id'], isNull);
    expect(calls[2].queryParameters['limit'], '6');
    expect(await data.feedByArtists([]), isEmpty);
    expect(calls.length, 3);
    await client.dispose();
  });
}
