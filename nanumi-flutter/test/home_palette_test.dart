import 'dart:math' as math;

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:nanumi/data.dart';
import 'package:nanumi/ui.dart';

class _CardData extends Fake implements NanumiData {
  @override
  final Set<int> wishes = {};
}

void main() {
  test('home badge text meets 4.5:1 contrast for every state', () {
    for (final colors in homeBadgePalette.values) {
      final a = colors.$1.computeLuminance(), b = colors.$2.computeLuminance();
      expect(
        (math.max(a, b) + .05) / (math.min(a, b) + .05),
        greaterThanOrEqualTo(4.5),
      );
    }
  });
  testWidgets(
    'pastel home cards fit large text and keep detail and wish taps separate',
    (tester) async {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = const Size(320, 800);
      addTearDown(tester.view.resetDevicePixelRatio);
      addTearDown(tester.view.resetPhysicalSize);
      var opens = 0, wishes = 0;
      await tester.pumpWidget(
        MaterialApp(
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(context)
                .copyWith(textScaler: TextScaler.linear(1.5)),
            child: child!,
          ),
          home: Scaffold(
            backgroundColor: homeSurface,
            body: Padding(
              padding: const EdgeInsets.all(18),
              child: Align(
                alignment: Alignment.topCenter,
                child: GiveawayCard(
                  row: {
                    'id': 1,
                    'name': '콘서트 응원 포토카드와 스티커 나눔',
                    'nickname': '행운을 나누는 누미',
                    'remaining': 18,
                    'photo': '',
                    'starts_at': '2020-01-01T00:00:00Z',
                    'ends_at': '2099-01-01T00:00:00Z',
                  },
                  data: _CardData(),
                  homeStyle: true,
                  thumbnailTone: homeButter,
                  open: () => opens++,
                  wish: () => wishes++,
                ),
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      expect(find.text('진행 중'), findsOneWidget);
      expect(find.text('남은 수량 18개'), findsOneWidget);
      await tester.tap(find.byTooltip('찜하기'));
      expect(wishes, 1);
      expect(opens, 0);
      await tester.tap(find.text('콘서트 응원 포토카드와 스티커 나눔'));
      expect(opens, 1);
      expect(wishes, 1);
      expect(tester.takeException(), isNull);
    },
  );
}
