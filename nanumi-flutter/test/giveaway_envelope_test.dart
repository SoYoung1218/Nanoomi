import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:nanumi/giveaway_envelope.dart';

void main() {
  for (final reduced in [false, true]) {
    testWidgets('only newly saved envelope lifts; reduced motion=$reduced', (
      tester,
    ) async {
      var saved = false;
      late StateSetter update;
      await tester.pumpWidget(
        MaterialApp(
          home: MediaQuery(
            data: MediaQueryData(disableAnimations: reduced),
            child: StatefulBuilder(
              builder: (context, setState) {
                update = setState;
                return Row(
                  children: [
                    GiveawayEnvelope(
                      key: const ValueKey('first'),
                      saved: saved,
                      photo: const SizedBox.expand(),
                    ),
                    const GiveawayEnvelope(
                      key: ValueKey('second'),
                      saved: false,
                      photo: SizedBox.expand(),
                    ),
                  ],
                );
              },
            ),
          ),
        ),
      );
      double lift(String id) => tester
          .widget<Transform>(
            find.descendant(
              of: find.byKey(ValueKey(id)),
              matching: find.byKey(const ValueKey('envelope-photo-lift')),
            ),
          )
          .transform
          .getTranslation()
          .y;
      expect(lift('first'), closeTo(0, .001));
      update(() => saved = true);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 200));
      expect(lift('first'), reduced ? closeTo(0, .001) : lessThan(-4));
      expect(lift('second'), closeTo(0, .001));
      update(() => saved = false);
      await tester.pump();
      expect(lift('first'), closeTo(0, .001));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
    });
  }
}
