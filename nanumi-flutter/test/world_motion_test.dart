import 'package:flutter/gestures.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:material_ui/material_ui.dart';
import 'package:nanumi/world_widgets.dart';

void main() {
  testWidgets('mouse drag scrolls the artist rail without selecting a card', (
    tester,
  ) async {
    var selected = -1;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: SizedBox(
            width: 250,
            child: ArtistDragRail(
              children: [
                for (var i = 0; i < 9; i++)
                  SizedBox(
                    width: 90,
                    child: TextButton(
                      onPressed: () => selected = i,
                      child: Text('artist $i'),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
    final rail = find.byType(ListView);
    final position = tester.getCenter(rail);
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.down(position);
    await mouse.moveBy(const Offset(-20, 0));
    await tester.pump();
    await mouse.moveBy(const Offset(-100, 0));
    await tester.pump();
    await mouse.up();
    await tester.pumpAndSettle();
    expect(selected, -1);
    final scroll = tester.state<ScrollableState>(find.byType(Scrollable));
    expect(scroll.position.pixels, greaterThan(30));
    await tester.tap(find.text('artist 2'));
    expect(selected, 2);
  });
  testWidgets('mascot tap has a short clover burst; reduced motion has none', (
    tester,
  ) async {
    Widget page(bool reduced) => MaterialApp(
      home: MediaQuery(
        data: MediaQueryData(disableAnimations: reduced),
        child: const Scaffold(body: LivingNumi()),
      ),
    );
    await tester.pumpWidget(page(false));
    await tester.tap(find.byType(LivingNumi));
    await tester.pump(const Duration(milliseconds: 100));
    expect(find.byType(SvgPicture), findsNWidgets(6));
    await tester.pump(const Duration(milliseconds: 500));
    await tester.pump(const Duration(milliseconds: 20));
    expect(find.byType(SvgPicture), findsNothing);
    await tester.pumpWidget(page(true));
    await tester.tap(find.byType(LivingNumi));
    await tester.pump(const Duration(milliseconds: 100));
    expect(find.byType(SvgPicture), findsNothing);
    await tester.pumpWidget(const SizedBox());
  });
  testWidgets('ticket text transition preserves its layout size', (
    tester,
  ) async {
    late StateSetter update;
    var signature = 1;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: StatefulBuilder(
            builder: (context, setState) {
              update = setState;
              return WorldEntrance(
                signature: signature,
                child: const SizedBox(
                  width: 200,
                  height: 80,
                  child: Text('공연 티켓'),
                ),
              );
            },
          ),
        ),
      ),
    );
    final before = tester.getSize(find.byType(WorldEntrance));
    update(() => signature = 2);
    await tester.pump();
    expect(tester.getSize(find.byType(WorldEntrance)), before);
    await tester.pump(const Duration(milliseconds: 160));
    expect(tester.getSize(find.byType(WorldEntrance)), before);
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
  });
}
