import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:nanumi/data.dart';
import 'package:nanumi/screens/auth.dart';

void main() {
  final client = SupabaseClient('https://example.supabase.co', 'public-test');
  tearDownAll(() => client.dispose());
  testWidgets(
    'password clovers reflect strength, confirmation and later edits',
    (tester) async {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = const Size(800, 1400);
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      await tester.pumpWidget(
        MaterialApp(home: EmailAuth(data: NanumiData(client))),
      );
      await tester.tap(find.text('이메일로 회원가입'));
      await tester.pump();
      final fields = find.byType(TextFormField);
      await tester.enterText(fields.at(1), 'short');
      await tester.pump();
      expect(find.textContaining('사용할 수 없는 비밀번호'), findsOneWidget);
      expect(find.text('🍀'), findsNothing);
      await tester.enterText(fields.at(1), 'example9!');
      await tester.pump();
      expect(find.text('사용 가능한 비밀번호예요.'), findsOneWidget);
      expect(find.text('🍀'), findsOneWidget);
      await tester.enterText(fields.at(1), 'EXAMPLE9!');
      await tester.pump();
      expect(find.text('사용 가능한 비밀번호예요.'), findsOneWidget);
      expect(find.text('🍀'), findsOneWidget);
      await tester.enterText(fields.at(1), 'Example9!');
      await tester.pump();
      expect(find.text('사용 가능한 비밀번호예요.'), findsOneWidget);
      expect(find.text('🍀'), findsOneWidget);
      await tester.enterText(fields.at(2), 'Different9!');
      await tester.pump();
      expect(find.text('비밀번호가 달라요. 다시 확인해 주세요.'), findsOneWidget);
      expect(find.text('🍀'), findsOneWidget);
      await tester.enterText(fields.at(2), 'Example9!');
      await tester.pump();
      expect(find.text('비밀번호가 일치해요.'), findsOneWidget);
      expect(find.text('🍀'), findsNWidgets(2));
      await tester.enterText(fields.at(1), 'Changed9!');
      await tester.pump();
      expect(find.text('비밀번호가 달라요. 다시 확인해 주세요.'), findsOneWidget);
      expect(find.text('🍀'), findsOneWidget);
    },
  );
}
