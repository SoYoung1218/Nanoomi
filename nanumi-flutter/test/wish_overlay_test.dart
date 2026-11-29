import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:nanumi/wish_button.dart';
import 'package:nanumi/wish_overlay.dart';

void main() {
  for (final season in NanumiSeason.values) {
    testWidgets('screen effect paints for ${season.name}', (tester) async {
      await tester.pumpWidget(MaterialApp(home: Scaffold(body: CustomPaint(
        size: const Size(390, 700),
        painter: WishOverlayPainter(
          motion: const AlwaysStoppedAnimation(.5),
          origin: const Offset(350, 50), season: season, adding: true,
        ),
      ))));
      expect(tester.takeException(), isNull);
    });
  }
  testWidgets(
    'detail overlay is removed on completion and home keeps local feedback',
    (tester) async {
      var saved = false;
      var requests = 0;
      await tester.pumpWidget(
        MaterialApp(
          theme: ThemeData(
            extensions: const [NanumiSeasonTheme(season: NanumiSeason.spring)],
          ),
          home: Scaffold(
            body: StatefulBuilder(
              builder: (context, setState) => NanumiWishButton(
                saved: saved,
                useOverlay: true,
                onPressed: () {
                  requests++;
                  setState(() => saved = !saved);
                },
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.byType(IconButton));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 30));
      expect(find.byKey(const ValueKey('wish-overlay-effect')), findsOneWidget);
      expect(find.byKey(const ValueKey('wish-particles')), findsNothing);
      final effect = tester.widget<CustomPaint>(
        find.byKey(const ValueKey('wish-overlay-effect')),
      );
      expect(
        (effect.painter! as WishOverlayPainter).season,
        NanumiSeason.spring,
      );
      await tester.tap(find.byType(IconButton));
      expect(requests, 1);
      await tester.pumpAndSettle();
      expect(find.byKey(const ValueKey('wish-overlay-effect')), findsNothing);
      await tester.tap(find.byType(IconButton));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 30));
      expect(saved, false);
      expect(find.byKey(const ValueKey('wish-overlay-effect')), findsOneWidget);
      await tester.pumpWidget(const SizedBox());
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('reduced motion and declined changes never create overlays', (
    tester,
  ) async {
    var saved = false;
    await tester.pumpWidget(
      MaterialApp(
        builder: (context, child) => MediaQuery(
          data: MediaQuery.of(context).copyWith(disableAnimations: true),
          child: child!,
        ),
        home: Scaffold(
          body: StatefulBuilder(
            builder: (context, setState) => NanumiWishButton(
              saved: saved,
              useOverlay: true,
              onPressed: () => setState(() => saved = !saved),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byType(IconButton));
    await tester.pumpAndSettle();
    expect(saved, true);
    expect(find.byKey(const ValueKey('wish-overlay-effect')), findsNothing);
    expect(tester.takeException(), isNull);
  });
}
