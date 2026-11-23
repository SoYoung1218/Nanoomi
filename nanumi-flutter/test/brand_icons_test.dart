import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:nanumi/brand_icons.dart';

import 'dart:ui' show PointerDeviceKind;

void main() {
  testWidgets('write button keeps its action and tooltip with reduced motion', (
    tester,
  ) async {
    var presses = 0;
    await tester.pumpWidget(
      MaterialApp(
        builder: (context, child) => MediaQuery(
          data: MediaQuery.of(context).copyWith(disableAnimations: true),
          child: child!,
        ),
        home: Scaffold(
          appBar: AppBar(
            actions: [NanumiWriteButton(onPressed: () => presses++)],
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(tester.getSize(find.byType(NanumiWriteButton)), const Size(48, 48));
    final pointer = await tester.startGesture(
      tester.getCenter(find.byTooltip('나눔글 작성')),
    );
    await tester.pump();
    expect(tester.widget<AnimatedScale>(find.byType(AnimatedScale)).scale, 1);
    await pointer.up();
    await tester.pumpAndSettle();
    expect(presses, 1);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'heart pops on selection and an unrelated rebuild does not restart it',
    (tester) async {
      late StateSetter update;
      var selected = false;
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: StatefulBuilder(
              builder: (context, setState) {
                update = setState;
                return Center(
                  child: NanumiIcon(name: 'heart', selected: selected),
                );
              },
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      update(() => selected = true);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 130));
      final heartScale = find.descendant(
        of: find.byType(NanumiIcon),
        matching: find.byType(ScaleTransition),
      );
      expect(
        tester.widget<ScaleTransition>(heartScale).scale.value,
        greaterThan(1),
      );
      await tester.pumpAndSettle();
      update(() {});
      await tester.pump();
      expect(tester.widget<ScaleTransition>(heartScale).scale.value, 1);
      expect(tester.takeException(), isNull);
    },
  );
  testWidgets('write button grows on mouse hover and presses once', (
    tester,
  ) async {
    var presses = 0;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          appBar: AppBar(
            actions: [NanumiWriteButton(onPressed: () => presses++)],
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: Offset.zero);
    addTearDown(mouse.removePointer);
    final center = tester.getCenter(find.byTooltip('나눔글 작성'));
    await mouse.moveTo(center);
    await tester.pumpAndSettle();
    expect(
      tester.widget<AnimatedScale>(find.byType(AnimatedScale)).scale,
      1.05,
    );
    await mouse.down(center);
    await tester.pump();
    expect(tester.widget<AnimatedScale>(find.byType(AnimatedScale)).scale, .94);
    await mouse.up();
    await tester.pumpAndSettle();
    expect(presses, 1);
    await mouse.moveTo(Offset.zero);
    await tester.pumpAndSettle();
    expect(tester.widget<AnimatedScale>(find.byType(AnimatedScale)).scale, 1);
    expect(tester.takeException(), isNull);
  });
}
