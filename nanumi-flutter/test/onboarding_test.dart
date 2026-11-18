import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:nanumi/screens/auth.dart';

void main() {
  testWidgets(
    'three pages, final start, and skip invoke actual completion callback',
    (tester) async {
      var completed = 0;
      await tester.pumpWidget(
        MaterialApp(home: Onboarding(done: () => completed++)),
      );
      expect(find.text('흩어진 나눔을 한눈에!'), findsOneWidget);
      await tester.tap(find.text('다음'));
      await tester.pumpAndSettle();
      expect(find.text('놓치고 싶지 않은 나눔은 찜!'), findsOneWidget);
      await tester.tap(find.text('다음'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('나누미 시작하기'));
      expect(completed, 1);
      await tester.tap(find.text('건너뛰기'));
      expect(completed, 2);
      expect(tester.takeException(), isNull);
    },
  );
}
