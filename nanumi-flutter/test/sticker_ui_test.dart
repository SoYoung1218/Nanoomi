import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:nanumi/data.dart';
import 'package:nanumi/screens/auth.dart';
import 'package:nanumi/sticker_styles.dart';

class _ArtistData extends Fake implements NanumiData {
  @override
  final List<String> interests = [];
  @override
  final List<RecordData> artists = [
    {
      'english_name': 'BTS',
      'korean_name': '방탄소년단',
      'agency': {'name': '하이브'},
    },
    {
      'english_name': 'DAY6',
      'korean_name': '데이식스',
      'agency': {'name': 'JYP'},
    },
    {
      'english_name': 'TWICE',
      'korean_name': '트와이스',
      'agency': {'name': 'JYP'},
    },
    {
      'english_name': 'EXO',
      'korean_name': '엑소',
      'agency': {'name': 'SM'},
    },
    {
      'english_name': 'WINNER',
      'korean_name': '위너',
      'agency': {'name': 'YG'},
    },
    {
      'english_name': 'SEVENTEEN',
      'korean_name': '세븐틴',
      'agency': {'name': '하이브'},
    },
  ];
}

void main() {
  testWidgets(
    'three-column stickers retain choices through Korean search, agency filtering and save',
    (tester) async {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = const Size(320, 800);
      addTearDown(tester.view.resetDevicePixelRatio);
      addTearDown(tester.view.resetPhysicalSize);
      List<String>? saved;
      await tester.pumpWidget(
        MaterialApp(
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(context)
                .copyWith(textScaler: TextScaler.linear(1.3)),
            child: child!,
          ),
          home: Builder(
            builder: (context) => Scaffold(
              body: TextButton(
                onPressed: () => Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (_) => ArtistsPage(
                      data: _ArtistData(),
                      onSave: (value) async => saved = value,
                    ),
                  ),
                ),
                child: const Text('선택 화면 열기'),
              ),
            ),
          ),
        ),
      );
      await tester.tap(find.text('선택 화면 열기'));
      await tester.pumpAndSettle();
      final cards = find.byType(ArtistStickerCard);
      expect(cards, findsNWidgets(6));
      expect(
        tester.getTopLeft(cards.at(0)).dy,
        tester.getTopLeft(cards.at(2)).dy,
      );
      expect(tester.getBottomRight(cards.at(2)).dx, lessThanOrEqualTo(320));
      await tester.tap(find.text('BTS'));
      await tester.pumpAndSettle();
      expect(find.text('1개 선택 완료'), findsOneWidget);
      await tester.enterText(find.byType(TextField), '데이식스');
      await tester.pumpAndSettle();
      expect(find.text('DAY6'), findsOneWidget);
      expect(find.text('BTS'), findsNothing);
      await tester.enterText(find.byType(TextField), '');
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.text('JYP').first);
      await tester.pumpAndSettle();
      await tester.tap(find.text('JYP').first);
      await tester.pumpAndSettle();
      expect(find.byType(ArtistStickerCard), findsNWidgets(2));
      expect(find.text('1개 선택 완료'), findsOneWidget);
      await tester.tap(find.text('DAY6'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('2개 선택 완료'));
      await tester.pumpAndSettle();
      expect(saved, ['BTS', 'DAY6']);
      expect(find.text('선택 화면 열기'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );
}
