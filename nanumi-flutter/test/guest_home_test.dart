import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:nanumi/data.dart';
import 'package:nanumi/screens/home.dart';

// UI isolation: REST query construction is exercised separately in
// feed_repository_test.dart, and the live public API has its own check script.
class GuestData extends NanumiData {
  GuestData(super.client, this.row);
  final RecordData row;
  int writes = 0, reads = 0;
  @override
  Future<List<RecordData>> feed({
    String? event,
    String? artist,
    String state = '전체',
    int page = 0,
    int size = 5,
    bool lookahead = false,
    bool own = false,
  }) async {
    reads++;
    return [row];
  }

  @override
  Future<void> wish(int id) async {
    writes++;
  }
}

void main() {
  final client = SupabaseClient('https://example.test', 'public-test-key');
  tearDownAll(client.dispose);
  testWidgets(
    'guest public card is visible; wish invokes login without a write',
    (tester) async {
      final data = GuestData(client, {
        'id': 1,
        'name': '공개 포토카드',
        'nickname': '나눔요정',
        'remaining': 5,
        'total': 10,
        'photo': '',
        'starts_at': DateTime.now()
            .subtract(const Duration(hours: 1))
            .toIso8601String(),
        'ends_at': DateTime.now()
            .add(const Duration(hours: 1))
            .toIso8601String(),
        'ended': false,
        'paused': false,
      });
      data.artists = [
        {
          'english_name': 'DAY6',
          'korean_name': '데이식스',
          'agency': {'name': 'JYP'},
        },
      ];
      data.events = [
        {
          'id': 'd1',
          'name': '콘서트',
          'artist_name': 'DAY6',
          'date': '11.19',
          'round': '1회차',
          'venue': 'KSPO DOME',
          'lat': 37.5,
          'lng': 127.1,
        },
      ];
      var asked = false;
      await tester.pumpWidget(
        MaterialApp(
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(context).copyWith(disableAnimations: true),
            child: child!,
          ),
          home: Scaffold(
            body: HomePage(
              data: data,
              requireLogin: () async {
                asked = true;
                return false;
              },
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      await tester.scrollUntilVisible(
        find.byTooltip('찜하기'),
        250,
        scrollable: find.byWidgetPredicate(
          (widget) =>
              widget is Scrollable &&
              widget.axisDirection == AxisDirection.down,
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('공개 포토카드'), findsOneWidget);
      await tester.tap(find.byTooltip('찜하기'));
      await tester.pumpAndSettle();
      expect(asked, true);
      expect(data.writes, 0);
      expect(data.wishes, isEmpty);
      final before = data.reads;
      data.wishes.add(1);
      data.changed('wishes');
      await tester.pumpAndSettle();
      expect(find.byTooltip('찜 해제'), findsOneWidget);
      expect(data.reads, before);
      expect(find.text('공개 포토카드'), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    },
  );
}
