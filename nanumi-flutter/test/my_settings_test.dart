import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:nanumi/account_preferences.dart';
import 'package:nanumi/data.dart';
import 'package:nanumi/screens/home.dart';

void main() {
  final client = SupabaseClient('https://example.test', 'public-test');
  tearDownAll(client.dispose);
  test('notification defaults and opt-outs preserve individual choices', () {
    expect(notificationPreferences(null), {
      'enabled': false,
      'start': true,
      'wishes': true,
      'notices': true,
      'changes': true,
      'ended': true,
    });
    expect(
      notificationPreferences({
        'enabled': false,
        'start': false,
        'wishes': true,
        'notices': false,
      }),
      {'enabled': false, 'start': false, 'wishes': true, 'notices': false, 'changes': true, 'ended': true},
    );
    expect(
      notificationPreferences({'enabled': 'true', 'start': true})['enabled'],
      false,
    );
  });
  testWidgets('only sharing fans see registered giveaway management', (
    tester,
  ) async {
    final data = NanumiData(client);
    for (final role in ['receiver', 'giver']) {
      data.profile = {'nickname': '누미팬', 'role': role, 'photo_url': ''};
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: MyPage(
              data: data,
              requireLogin: () async => false,
              updated: () {},
            ),
          ),
        ),
      );
      expect(
        find.text('내가 등록한 나눔'),
        role == 'giver' ? findsOneWidget : findsNothing,
      );
      expect(find.text('프로필 수정'), findsOneWidget);
    }
    await tester.pumpWidget(const SizedBox());
  });
}
