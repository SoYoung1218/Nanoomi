import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:nanumi/ui.dart';

void main() {
  testWidgets('ticket fits narrow screens and larger text; changing a round updates the date', (tester) async {
    addTearDown(() => tester.view.resetPhysicalSize());
    addTearDown(() => tester.view.resetDevicePixelRatio());
    tester.view.devicePixelRatio = 1;
    var taps = 0;
    Future<void> show(double width, double scale, String date, String round) async {
      tester.view.physicalSize = Size(width, 800);
      await tester.pumpWidget(MaterialApp(
        builder: (context, child) => MediaQuery(
          data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(scale)),
          child: child!,
        ),
        home: Scaffold(body: Padding(
          padding: const EdgeInsets.all(18),
          child: Align(alignment: Alignment.topCenter, child: ConcertTicket(
            title: 'SEVENTEEN WORLD TOUR 콘서트', date: date,
            venue: 'KSPO DOME', round: round, onTap: () => taps++,
          )),
        )),
      ));
      await tester.pump();
      expect(tester.takeException(), isNull);
      expect(tester.getSize(find.byType(ConcertTicket)).width, lessThanOrEqualTo(width - 36));
    }
    for (final width in [320.0, 390.0, 480.0]) {
      for (final scale in [1.0, 1.5]) {
        await show(width, scale, '11.24 · 18:00', '1회차');
        await tester.tap(find.text('회차 변경 ›'));
      }
    }
    expect(taps, 6);
    await show(320, 1.5, '11.25 · 19:00', '2회차');
    expect(find.text('11.24 · 18:00'), findsNothing);
    expect(find.text('11.25 · 19:00'), findsOneWidget);
    expect(find.text('2회차'), findsOneWidget);
  });
}
