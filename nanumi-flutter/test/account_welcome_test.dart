import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:nanumi/data.dart';
import 'package:nanumi/screens/auth.dart';
import 'package:nanumi/account_welcome.dart';

void main() {
  void aligned(Rect actual, Rect expected) {
    expect(actual.top, closeTo(expected.top, .5));
    expect(actual.bottom, closeTo(expected.bottom, .5));
    expect(actual.left, closeTo(expected.left, .5));
    expect(actual.right, closeTo(expected.right, .5));
  }

  final client = SupabaseClient('https://example.test', 'public-test-key');
  tearDownAll(client.dispose);
  testWidgets(
    'primary buttons follow the fields; secondary links stay 18px below; browse is pinned',
    (tester) async {
      SharedPreferences.setMockInitialValues({});
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      addTearDown(tester.view.resetViewInsets);
      tester.view.devicePixelRatio = 1;
      for (final width in [320.0, 430.0]) {
        tester.view.physicalSize = Size(width, 800);
        await tester.pumpWidget(
          MaterialApp(
            key: ValueKey(width),
            builder: (context, child) => MediaQuery(
              data: MediaQuery.of(context)
                  .copyWith(textScaler: TextScaler.linear(1.5)),
              child: child!,
            ),
            home: EmailAuth(data: NanumiData(client), guest: () {}),
          ),
        );
        await tester.pumpAndSettle();
        final primary = find.byType(AccountSubmitButton);
        Finder link(String text) => find.ancestor(
          of: find.text(text),
          matching: find.byType(TextButton),
        );
        Future<void> show(Finder target) async {
          await tester.scrollUntilVisible(
            target,
            100,
            scrollable: find.byWidgetPredicate(
              (w) => w is Scrollable && w.axisDirection == AxisDirection.down,
            ),
          );
          await tester.ensureVisible(target);
          await tester.pumpAndSettle();
        }

        await show(primary);
        expect(
          tester.getTopLeft(primary).dy -
              tester.getBottomLeft(find.text('비밀번호는 기기의 비밀번호 관리자로 저장해요.')).dy,
          closeTo(8, .5),
        );
        expect(
          tester.getTopLeft(link('소셜 로그인')).dy -
              tester.getBottomLeft(primary).dy,
          closeTo(18, .5),
        );
        final browse = tester.getRect(find.text('둘러보기'));
        await show(link('이메일로 회원가입'));
        await tester.tap(link('이메일로 회원가입'));
        await tester.pumpAndSettle();
        await show(primary);
        expect(
          tester.getTopLeft(primary).dy -
              tester.getBottomLeft(find.byType(TextFormField).last).dy,
          closeTo(8, .5),
        );
        expect(
          tester.getTopLeft(link('이메일 로그인')).dy -
              tester.getBottomLeft(primary).dy,
          closeTo(18, .5),
        );
        aligned(tester.getRect(find.text('둘러보기')), browse);
        tester.view.viewInsets = const FakeViewPadding(bottom: 280);
        await tester.pumpAndSettle();
        await show(primary);
        expect(tester.getRect(primary).bottom, lessThanOrEqualTo(520));
        expect(tester.takeException(), isNull);
        tester.view.resetViewInsets();
        await tester.pumpWidget(const SizedBox());
      }
    },
  );
  testWidgets(
    'mint welcome form fits narrow and large text screens; eye and back actions still work',
    (tester) async {
      SharedPreferences.setMockInitialValues({});
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      tester.view.devicePixelRatio = 1;
      for (final setting in [(320.0, 1.0), (320.0, 1.5), (430.0, 1.0)]) {
        tester.view.physicalSize = Size(setting.$1, 800);
        await tester.pumpWidget(
          MaterialApp(
            key: ValueKey(setting),
            builder: (context, child) => MediaQuery(
              data: MediaQuery.of(context)
                  .copyWith(textScaler: TextScaler.linear(setting.$2)),
              child: child!,
            ),
            home: Scaffold(
              body: Builder(
                builder: (context) => TextButton(
                  onPressed: () => Navigator.push(
                    context,
                    MaterialPageRoute<void>(
                      builder: (_) => EmailAuth(data: NanumiData(client)),
                    ),
                  ),
                  child: const Text('열기'),
                ),
              ),
            ),
          ),
        );
        await tester.tap(find.text('열기'));
        await tester.pumpAndSettle();
        expect(find.text('반가워요!'), findsNothing);
        final title = find.text('주머니는 작아도\n나눌 마음은 한가득!');
        expect(title, findsOneWidget);
        final mascot = find.byWidgetPredicate(
          (widget) =>
              widget is Image &&
              widget.image is AssetImage &&
              (widget.image as AssetImage).assetName ==
                  'assets/nanumi-welcome.png',
        );
        expect(
          tester.getTopLeft(title).dx,
          lessThan(tester.getTopLeft(mascot).dx),
        );
        expect(find.text('✦'), findsNWidgets(2));
        expect(tester.takeException(), isNull);
        await tester.scrollUntilVisible(
          find.byTooltip('비밀번호 보기'),
          180,
          scrollable: find.byWidgetPredicate(
            (widget) =>
                widget is Scrollable &&
                widget.axisDirection == AxisDirection.down,
          ),
        );
        final fields = find.byType(TextFormField);
        final inputTheme = Theme.of(tester.element(fields.last))
            .inputDecorationTheme;
        expect(
          (inputTheme.enabledBorder! as OutlineInputBorder).borderRadius,
          BorderRadius.circular(18),
        );
        expect(
          (inputTheme.enabledBorder! as OutlineInputBorder).borderSide.color,
          const Color(0xffc4dec3),
        );
        await tester.enterText(fields.last, 'example9!');
        await tester.tap(find.byTooltip('비밀번호 보기'));
        await tester.pump();
        final password = find.descendant(
          of: fields.last,
          matching: find.byType(EditableText),
        );
        expect(tester.widget<EditableText>(password).obscureText, false);
        await tester.tap(find.byTooltip('뒤로가기'));
        await tester.pumpAndSettle();
        expect(find.text('열기'), findsOneWidget);
        expect(tester.takeException(), isNull);
      }
    },
  );
}
