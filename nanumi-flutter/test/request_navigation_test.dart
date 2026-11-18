import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:nanumi/data.dart';
import 'package:nanumi/screens/requests.dart';

class RequestData extends NanumiData {
  RequestData(super.client);
  @override
  Future<List<RecordData>> requests() async => [];
}

void main() {
  final client = SupabaseClient('https://example.test', 'public-test-key');
  tearDownAll(client.dispose);
  testWidgets('request form Exit returns to My, Back returns to request list', (
    tester,
  ) async {
    final data = RequestData(client);
    await tester.pumpWidget(
      MaterialApp(
        home: Builder(
          builder: (context) => Scaffold(
            body: Column(
              children: [
                const Text('마이 루트'),
                TextButton(
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => RequestsPage(data: data)),
                  ),
                  child: const Text('커뮤니티 열기'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.text('커뮤니티 열기'));
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(FilledButton, '요청 작성'));
    await tester.pumpAndSettle();
    await tester.tap(find.byType(BackButton));
    await tester.pumpAndSettle();
    expect(find.text('커뮤니티 게시판'), findsOneWidget);
    await tester.tap(find.widgetWithText(FilledButton, '요청 작성'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('나가기'));
    await tester.pumpAndSettle();
    expect(find.text('마이 루트'), findsOneWidget);
    expect(find.text('커뮤니티 게시판'), findsNothing);
    expect(tester.takeException(), isNull);
  });
}
