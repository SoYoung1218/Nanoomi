import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:nanumi/wish_button.dart';

void main() {
  testWidgets('immediate feedback is cancelled when persistence rolls back', (
    tester,
  ) async {
    var saved = false;
    final server = Completer<void>();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: StatefulBuilder(
            builder: (context, setState) => SizedBox(
              width: 320,
              height: 128,
              child: WishCardFeedback(
                radius: 26,
                builder: (glow) => NanumiWishButton(
                  saved: saved,
                  onGlow: glow,
                  onPressed: () async {
                    setState(() => saved = true);
                    try {
                      await server.future;
                    } catch (_) {
                      setState(() => saved = false);
                    }
                  },
                ),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byType(IconButton));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 30));
    await tester.pump(const Duration(milliseconds: 20));
    expect(saved, true);
    expect(find.byKey(const ValueKey('wish-card-particles')), findsOneWidget);
    server.completeError(StateError('offline'));
    await tester.pump();
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 20));
    expect(saved, false);
    expect(find.byKey(const ValueKey('wish-card-particles')), findsNothing);
    expect(find.byKey(const ValueKey('wish-card-glow')), findsNothing);
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
  });
  testWidgets(
    'only tapped heart animates after success; requests and motion are locked',
    (tester) async {
      var saved = false, requests = 0;
      var server = Completer<void>();
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: StatefulBuilder(
              builder: (context, setState) => Row(
                children: [
                  WishCardFeedback(
                    radius: 26,
                    builder: (onGlow) => NanumiWishButton(
                      key: const ValueKey('first'),
                      onGlow: onGlow,
                      saved: saved,
                      onPressed: () async {
                        requests++;
                        await server.future;
                        setState(() => saved = !saved);
                      },
                    ),
                  ),
                  NanumiWishButton(
                    key: const ValueKey('second'),
                    saved: false,
                    onPressed: () {},
                  ),
                ],
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      final first = find.descendant(
        of: find.byKey(const ValueKey('first')),
        matching: find.byType(IconButton),
      );
      final second = find.descendant(
        of: find.byKey(const ValueKey('second')),
        matching: find.byType(IconButton),
      );
      await tester.tap(first);
      await tester.pump();
      expect(requests, 1);
      expect(tester.widget<IconButton>(first).onPressed, isNull);
      expect(tester.widget<IconButton>(second).onPressed, isNotNull);
      expect(find.byKey(const ValueKey('wish-particles')), findsNothing);
      server.complete();
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 30));
      expect(saved, true);
      expect(find.byKey(const ValueKey('wish-particles')), findsNothing);
      await tester.pump(const Duration(milliseconds: 20));
      expect(find.byKey(const ValueKey('wish-card-particles')), findsOneWidget);
      expect(find.byKey(const ValueKey('wish-card-glow')), findsOneWidget);
      expect(tester.widget<IconButton>(first).onPressed, isNull);
      await tester.pump(const Duration(milliseconds: 800));
      await tester.pumpAndSettle();
      expect(find.byKey(const ValueKey('wish-particles')), findsNothing);
      expect(find.byKey(const ValueKey('wish-card-particles')), findsNothing);
      expect(tester.widget<IconButton>(first).onPressed, isNotNull);
      server = Completer<void>();
      await tester.tap(first);
      server.complete();
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 30));
      expect(saved, false);
      expect(find.byKey(const ValueKey('wish-card-particles')), findsNothing);
      expect(find.byKey(const ValueKey('wish-particles')), findsOneWidget);
      expect(find.byKey(const ValueKey('wish-card-glow')), findsNothing);
      await tester.pump(const Duration(milliseconds: 410));
      await tester.pumpAndSettle();
      expect(find.byKey(const ValueKey('wish-particles')), findsNothing);
      expect(requests, 2);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'reduced motion has no particles and a declined change has no success effect',
    (tester) async {
      var saved = false, accept = false;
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
                onPressed: () {
                  if (accept) setState(() => saved = !saved);
                },
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.byType(IconButton));
      await tester.pumpAndSettle();
      expect(saved, false);
      expect(find.byKey(const ValueKey('wish-particles')), findsNothing);
      accept = true;
      await tester.tap(find.byType(IconButton));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 20));
      expect(saved, true);
      expect(find.byKey(const ValueKey('wish-particles')), findsNothing);
      await tester.pump(const Duration(milliseconds: 130));
      await tester.pumpAndSettle();
      expect(
        tester.widget<IconButton>(find.byType(IconButton)).onPressed,
        isNotNull,
      );
      expect(tester.takeException(), isNull);
    },
  );
}
