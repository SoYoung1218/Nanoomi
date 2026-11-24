import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:nanumi/main.dart' as app;
import 'package:nanumi/data.dart';
import 'package:nanumi/screens/auth.dart';
import 'package:nanumi/screens/home.dart';
import 'package:mapbox_maps_flutter_platform_interface/mapbox_maps_flutter_platform_interface_internal.dart';

// Authentication routing is under test; the native map surface is not.
final class BlankMapTestPlatform extends MapboxMapsFlutterPlatform {
  @override
  dynamic noSuchMethod(Invocation invocation) {
    if (invocation.memberName == #buildView) return const SizedBox.expand();
    return super.noSuchMethod(invocation);
  }
}

class FirstLoginData extends NanumiData {
  FirstLoginData(super.client) {
    events = [
      {
        'id': 'day1',
        'artist_name': 'BTS',
        'name': '콘서트',
        'round': '1회차',
        'date': '2026.11.24',
        'venue': 'KSPO DOME',
        'lat': 37.51916,
        'lng': 127.127514,
      },
    ];
    artists = [
      {
        'english_name': 'BTS',
        'korean_name': '방탄소년단',
        'agency': {'name': '하이브'},
      },
    ];
  }
  bool completed = false, reject = false;
  @override
  String? get uid => 'authenticated-fan';
  @override
  bool get interestsCompleted => completed;
  @override
  Future<void> load() async {}
  @override
  Future<void> loadMember() async {}
  @override
  Future<List<RecordData>> mapFeed(String eventId) async => [];
  @override
  Future<void> saveInterests(List<String> names) async {
    if (reject) throw StateError('offline');
    interests = [...names];
    completed = true;
  }

  @override
  Future<List<RecordData>> feed({
    String? event,
    String? artist,
    String state = '전체',
    int page = 0,
    int size = 5,
    bool lookahead = false,
    bool own = false,
  }) async => [];
}

void main() {
  MapboxMapsFlutterPlatform.instance = BlankMapTestPlatform();
  final client = SupabaseClient('https://example.test', 'public-test-key');
  tearDownAll(client.dispose);
  Future<void> show(
    WidgetTester tester,
    FirstLoginData data, {
    String key = 'gate',
  }) async {
    SharedPreferences.setMockInitialValues({});
    app.store = data;
    await tester.pumpWidget(
      MaterialApp(
        key: ValueKey(key),
        builder: (context, child) => MediaQuery(
          data: MediaQuery.of(context).copyWith(disableAnimations: true),
          child: child!,
        ),
        home: const app.AppGate(),
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets(
    'new authenticated fan sees artists before required registration; skip is remembered',
    (tester) async {
      final data = FirstLoginData(client);
      await show(tester, data);
      expect(find.byType(ArtistsPage), findsOneWidget);
      expect(find.byType(RegistrationPage), findsNothing);
      await tester.tap(find.text('건너뛰기'));
      await tester.pumpAndSettle();
      expect(data.completed, true);
      expect(find.byType(RegistrationPage), findsOneWidget);
      expect(find.byType(ArtistsPage), findsNothing);
      await show(tester, data, key: 'reopen');
      expect(find.byType(RegistrationPage), findsOneWidget);
      expect(find.byType(ArtistsPage), findsNothing);
      await tester.pumpWidget(const SizedBox());
      data.dispose();
    },
  );
  testWidgets(
    'existing profile without interests saves a selection, then home; returning fan bypasses selection',
    (tester) async {
      final data = FirstLoginData(client)
        ..profile = {'nickname': '누미', 'role': 'receiver'};
      await show(tester, data);
      expect(find.byType(ArtistsPage), findsOneWidget);
      await tester.tap(find.text('BTS'));
      await tester.pumpAndSettle();
      await tester.tap(find.textContaining('선택 완료'));
      await tester.pumpAndSettle();
      expect(data.interests, ['BTS']);
      expect(data.completed, true);
      expect(find.byType(AppShell), findsOneWidget);
      await show(tester, data, key: 'again');
      expect(find.byType(AppShell), findsOneWidget);
      expect(find.byType(ArtistsPage), findsNothing);
      await tester.pumpWidget(const SizedBox());
      data.dispose();
    },
  );
  testWidgets(
    'failed first selection stays on artists without completing the step',
    (tester) async {
      final data = FirstLoginData(client)..reject = true;
      await show(tester, data);
      await tester.tap(find.text('건너뛰기'));
      await tester.pumpAndSettle();
      expect(data.completed, false);
      expect(find.byType(ArtistsPage), findsOneWidget);
      expect(find.byType(RegistrationPage), findsNothing);
      await tester.pumpWidget(const SizedBox());
      data.dispose();
    },
  );
}
