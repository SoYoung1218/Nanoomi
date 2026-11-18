import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:mapbox_maps_flutter/mapbox_maps_flutter.dart';

import 'data.dart';
import 'ui.dart';
import 'screens/auth.dart';
import 'screens/home.dart';

late NanumiData store;
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await loadLogos();
  await Supabase.initialize(
    url: const String.fromEnvironment(
      'SUPABASE_URL',
      defaultValue: 'https://hcvtcbdxzvyrdkfkbcvu.supabase.co',
    ),
    publishableKey: const String.fromEnvironment(
      'SUPABASE_PUBLISHABLE_KEY',
      defaultValue: 'sb_publishable_krJYQsxfXbf3BIRn7-CW6Q_hXUd22hY',
    ),
  );
  MapboxOptions.setAccessToken(
    const String.fromEnvironment('MAPBOX_PUBLIC_TOKEN'),
  );
  store = NanumiData(Supabase.instance.client);
  runApp(const NanumiApp());
}

class NanumiApp extends StatelessWidget {
  const NanumiApp({super.key});
  @override
  Widget build(BuildContext c) => MaterialApp(
    title: '나누미',
    debugShowCheckedModeBanner: false,
    builder: (context, child) => Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 480),
        child: child!,
      ),
    ),
    locale: const Locale('ko'),
    supportedLocales: const [Locale('ko'), Locale('en')],
    localizationsDelegates: GlobalMaterialLocalizations.delegates,
    theme: ThemeData(
      brightness: Brightness.light,
      fontFamily: 'SUIT',
      scaffoldBackgroundColor: cream,
      colorScheme: ColorScheme.fromSeed(
        seedColor: primary,
        brightness: Brightness.light,
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: Colors.white,
        foregroundColor: ink,
      ),
      cardTheme: CardThemeData(
        color: Colors.white,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: const BorderSide(color: Color(0xffd9ded8)),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Colors.white,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: Color(0xffd9ded8)),
        ),
      ),
    ),
    home: const AppGate(),
  );
}

class AppGate extends StatefulWidget {
  const AppGate({super.key});
  @override
  State<AppGate> createState() => _AppGateState();
}

class _AppGateState extends State<AppGate> {
  bool ready = false, intro = true, guest = false;
  Object? error;
  StreamSubscription<AuthState>? sub;
  @override
  void initState() {
    super.initState();
    load();
    sub = store.client.auth.onAuthStateChange.listen((s) {
      if (s.event == AuthChangeEvent.signedIn ||
          s.event == AuthChangeEvent.signedOut) {
        member();
      }
    });
  }

  Future<void> load() async {
    try {
      await store.load();
      final p = await SharedPreferences.getInstance();
      intro =
          Uri.base.queryParameters['onboarding'] == 'preview' ||
          store.uid == null && !(p.getBool('onboarding_done') ?? false);
      if (mounted) {
        setState(() {
          ready = true;
          error = null;
        });
      }
    } catch (e) {
      if (mounted) setState(() => error = e);
    }
  }

  Future<void> member() async {
    await store.loadMember();
    if (mounted) {
      setState(() {
        intro = false;
        guest = false;
      });
    }
  }

  Future<void> finishIntro() async {
    await (await SharedPreferences.getInstance()).setBool(
      'onboarding_done',
      true,
    );
    if (mounted) setState(() => intro = false);
  }

  @override
  void dispose() {
    sub?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext c) {
    if (error != null) return Scaffold(body: ErrorRetry(error!, load));
    if (!ready) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    if (intro) return Onboarding(done: finishIntro);
    if (store.uid == null && !guest) {
      return LoginPage(data: store, guest: () => setState(() => guest = true));
    }
    if (store.uid != null && store.profile == null) {
      return RegistrationPage(data: store, done: member);
    }
    return AppShell(data: store, login: () => setState(() => guest = false));
  }
}
