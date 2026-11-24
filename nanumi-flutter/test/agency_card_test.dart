import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:nanumi/agency_card.dart';

void main() {
  testWidgets(
    'agency interests and current filter have four independent states',
    (tester) async {
      final surfaces = <Color>{};
      for (final favorite in [false, true]) {
        for (final selected in [false, true]) {
          await tester.pumpWidget(
            MaterialApp(
              home: Scaffold(
                body: SizedBox(
                  width: 320,
                  height: 94,
                  child: Row(
                    children: [
                      NanumiAgencyCard(
                        name: 'SM',
                        favorite: favorite,
                        selected: selected,
                        logo: const SizedBox(width: 52, height: 25),
                        onTap: () {},
                      ),
                    ],
                  ),
                ),
              ),
            ),
          );
          await tester.pumpAndSettle();
          final surface = tester.widget<AnimatedContainer>(
            find.byKey(const ValueKey('agency-surface-SM')),
          );
          final decoration = surface.decoration! as BoxDecoration;
          final border = decoration.border! as Border;
          expect(border.top.width, selected ? 2.5 : 1);
          expect(
            find.byKey(const ValueKey('agency-favorite')),
            favorite ? findsOneWidget : findsNothing,
          );
          expect(
            find.byKey(const ValueKey('agency-selected')),
            selected ? findsOneWidget : findsNothing,
          );
          expect(decoration.boxShadow?.isNotEmpty ?? false, false);
          expect(
            tester.widget<AnimatedScale>(find.byType(AnimatedScale)).scale,
            1,
          );
          expect(
            tester
                .getSize(find.byKey(const ValueKey('agency-surface-SM')))
                .width,
            84,
          );
          surfaces.add(decoration.color!);
          expect(tester.takeException(), isNull);
        }
      }
      expect(
        surfaces.length,
        2,
      ); // Both interest states keep the same gentle tint.
    },
  );

  testWidgets(
    'reduced motion keeps tap behavior and both badges at large text',
    (tester) async {
      var taps = 0;
      await tester.pumpWidget(
        MaterialApp(
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(context).copyWith(
              disableAnimations: true,
              textScaler: TextScaler.linear(1.5),
            ),
            child: child!,
          ),
          home: Scaffold(
            body: SizedBox(
              height: 94,
              child: Row(
                children: [
                  NanumiAgencyCard(
                    name: '하이브',
                    favorite: true,
                    selected: true,
                    logo: const SizedBox(width: 52, height: 25),
                    onTap: () => taps++,
                  ),
                ],
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(tester.widget<AnimatedScale>(find.byType(AnimatedScale)).scale, 1);
      await tester.tap(find.text('하이브'));
      expect(taps, 1);
      expect(find.byKey(const ValueKey('agency-favorite')), findsOneWidget);
      expect(find.byKey(const ValueKey('agency-selected')), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );
}
