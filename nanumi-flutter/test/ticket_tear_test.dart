import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:nanumi/ticket_tear.dart';

void main() {
  for (final reduced in [false, true]) {
    testWidgets(
      'stub swaps rounds without changing its slot; reduced=$reduced',
      (tester) async {
        var round = '1회차';
        var token = 0;
        late StateSetter update;
        await tester.pumpWidget(
          MaterialApp(
            home: MediaQuery(
              data: MediaQueryData(disableAnimations: reduced),
              child: StatefulBuilder(
                builder: (context, setState) {
                  update = setState;
                  return Center(
                    child: TicketStubTear(
                      key: const ValueKey('stub'),
                      width: 88,
                      tearToken: token,
                      signature: round,
                      round: round,
                      builder: (label) =>
                          SizedBox(width: 88, height: 140, child: Text(label)),
                    ),
                  );
                },
              ),
            ),
          ),
        );
        final size = tester.getSize(find.byKey(const ValueKey('stub')));
        expect(find.text('1회차'), findsOneWidget);
        update(() {
          round = '2회차';
          token++;
        });
        await tester.pump();
        expect(find.text(reduced ? '2회차' : '1회차'), findsOneWidget);
        await tester.pump(const Duration(milliseconds: 200));
        expect(tester.getSize(find.byKey(const ValueKey('stub'))), size);
        if (!reduced) {
          final transform = tester.widget<Transform>(
            find.byKey(const ValueKey('ticket-stub-motion')),
          );
          expect(transform.transform.getTranslation().x, greaterThan(0));
        }
        await tester.pump(const Duration(milliseconds: 400));
        expect(find.text(reduced ? '2회차' : '1회차'), findsOneWidget);
        update(() {
          round = '3회차';
          token++;
        });
        await tester.pump();
        await tester.pumpAndSettle();
        expect(find.text('3회차'), findsOneWidget);
        expect(tester.getSize(find.byKey(const ValueKey('stub'))), size);
        expect(tester.takeException(), isNull);
      },
    );
  }
}
