import 'app_palette.dart';
import 'wish_overlay.dart';

import 'dart:async';
import 'dart:math' as math;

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
  await NanumiSeasonSettings.load();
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
  Widget build(BuildContext c) => ValueListenableBuilder<NanumiSeason>(
    valueListenable: NanumiSeasonSettings.current,
    builder: (context, season, _) => MaterialApp(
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
        extensions: [NanumiSeasonTheme(season: season)],
        brightness: Brightness.light,
        fontFamily: 'SUIT',
        textTheme: ThemeData.light().textTheme.apply(
          fontFamily: 'SUIT',
          bodyColor: ink,
          displayColor: ink,
        ),
        scaffoldBackgroundColor: paper,
        colorScheme:
            ColorScheme.fromSeed(
              seedColor: primary,
              brightness: Brightness.light,
            ).copyWith(
              primary: primary,
              onPrimary: paper,
              secondary: primary,
              tertiary: coral,
              surface: NanumiPalette.surface,
            ),
        appBarTheme: const AppBarTheme(
          backgroundColor: paper,
          foregroundColor: ink,
          surfaceTintColor: Colors.transparent,
          scrolledUnderElevation: 0,
        ),
        cardTheme: CardThemeData(
          color: NanumiPalette.surface,
          elevation: 1,
          shadowColor: const Color(0x1401422b),
          surfaceTintColor: Colors.transparent,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
            side: const BorderSide(color: NanumiPalette.border),
          ),
        ),
        filledButtonTheme: FilledButtonThemeData(
          style: FilledButton.styleFrom(
            backgroundColor: primary,
            foregroundColor: Colors.white,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(15),
            ),
          ),
        ),
        outlinedButtonTheme: OutlinedButtonThemeData(
          style: OutlinedButton.styleFrom(
            foregroundColor: primary,
            side: const BorderSide(color: NanumiPalette.border),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(15),
            ),
          ),
        ),
        dialogTheme: DialogThemeData(
          backgroundColor: NanumiPalette.bg,
          surfaceTintColor: Colors.transparent,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(22),
          ),
        ),
        navigationBarTheme: const NavigationBarThemeData(
          backgroundColor: Colors.white,
          indicatorColor: mint,
          surfaceTintColor: Colors.transparent,
        ),
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: NanumiPalette.bg,
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(13),
            borderSide: const BorderSide(color: NanumiPalette.border),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(13),
            borderSide: const BorderSide(
              color: NanumiPalette.borderStrong,
              width: 1.5,
            ),
          ),
        ),
      ),
      home: const AppGate(),
    ),
  );
}

class AppGate extends StatefulWidget {
  const AppGate({super.key});
  @override
  State<AppGate> createState() => _AppGateState();
}

class _AppGateState extends State<AppGate> {
  bool ready = false, intro = true, guest = false;
  bool welcoming = false;
  Object? error;
  StreamSubscription<AuthState>? sub;
  @override
  void initState() {
    super.initState();
    load();
    sub = store.client.auth.onAuthStateChange.listen((s) async {
      if (s.event == AuthChangeEvent.signedIn || s.event == AuthChangeEvent.initialSession || s.event == AuthChangeEvent.tokenRefreshed) {
        final prefs = await SharedPreferences.getInstance();
        final pending = prefs.getString('pending_email_verification');
        final account = s.session?.user;
        if (pending != null && pending == account?.email?.toLowerCase() && account?.emailConfirmedAt != null) {
          await prefs.remove('pending_email_verification');
          await store.client.auth.signOut(scope: SignOutScope.local);
          if (!mounted) return;
          Navigator.of(context).popUntil((route) => route.isFirst);
          setState(() { intro = false; guest = false; welcoming = false; });
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (!mounted) return;
            showDialog<void>(context: context, builder: (c) => AlertDialog(
              title: const Text('이메일 인증 완료', textAlign: TextAlign.center),
              content: const Text('이메일 인증이 완료되었습니다.\n로그인해 주세요.', textAlign: TextAlign.center),
              actions: [SizedBox(width: double.infinity, child: FilledButton(onPressed: () => Navigator.pop(c), child: const Text('확인')))],
            ));
          });
          return;
        }
      }
      if (s.event == AuthChangeEvent.signedIn) {
        unawaited(NanumiSeasonSettings.load());
      }
      if (s.event == AuthChangeEvent.signedIn ||
          s.event == AuthChangeEvent.signedOut) {
        member(welcome: s.event == AuthChangeEvent.signedIn);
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

  Future<void> member({bool welcome = false}) async {
    await store.loadMember();
    if (mounted) {
      setState(() {
        intro = false;
        guest = false;
      });
      if (welcome && store.profile != null) setState(() => welcoming = true);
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
    if (store.uid != null && !store.interestsCompleted) {
      return ArtistsPage(
        data: store,
        onSave: store.saveInterests,
        onComplete: () => member(),
      );
    }
    if (store.uid != null && store.profile == null) {
      return RegistrationPage(data: store, done: () => member(welcome: true));
    }
    if (welcoming) {
      return LoginWelcome(done: () => setState(() => welcoming = false));
    }
    return AppShell(data: store, login: () => setState(() => guest = false));
  }
}

class LoginWelcome extends StatefulWidget {
  const LoginWelcome({super.key, required this.done});
  final VoidCallback done;
  @override
  State<LoginWelcome> createState() => _LoginWelcomeState();
}

class _LoginWelcomeState extends State<LoginWelcome>
    with SingleTickerProviderStateMixin {
  Timer? timer;
  late final AnimationController motion;
  bool finished = false;
  @override
  void initState() {
    super.initState();
    motion = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 3500),
    )..forward();
    timer = Timer(const Duration(milliseconds: 3500), finish);
  }

  void finish() {
    if (!mounted || finished) return;
    finished = true;
    timer?.cancel();
    widget.done();
  }

  @override
  void dispose() {
    timer?.cancel();
    motion.dispose();
    super.dispose();
  }

  Widget reveal(Widget child, double begin) {
    if (MediaQuery.of(context).disableAnimations) return child;
    return AnimatedBuilder(
      animation: motion,
      child: child,
      builder: (context, child) {
        final value = Interval(
          begin,
          begin + .14,
          curve: Curves.easeOut,
        ).transform(motion.value);
        return Opacity(
          opacity: value,
          child: Transform.translate(
            offset: Offset(0, (1 - value) * 12),
            child: child,
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    body: Container(
      decoration: const BoxDecoration(
        gradient: RadialGradient(
          colors: [NanumiPalette.surface2, NanumiPalette.bg],
          radius: 1,
        ),
      ),
      child: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                AnimatedBuilder(
                  animation: motion,
                  builder: (context, child) {
                    final reduced = MediaQuery.of(context).disableAnimations;
                    final value = reduced ? 1.0 : motion.value;
                    final entry = Curves.easeOutBack.transform(
                      (value / .28).clamp(0.0, 1.0),
                    );
                    final greeting = value >= .28 && value <= .82
                        ? math.sin((value - .28) / .54 * math.pi * 4)
                        : 0.0;
                    return Transform.translate(
                      offset: Offset(0, (1 - entry) * 28 - greeting.abs() * 6),
                      child: Transform.rotate(
                        angle: greeting * .025,
                        child: Transform.scale(
                          scale: .8 + entry * .2,
                          child: child,
                        ),
                      ),
                    );
                  },
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      Image.asset(
                        'assets/nanumi-welcome.png',
                        width: 280,
                        fit: BoxFit.contain,
                      ),
                      const Positioned(
                        top: 8,
                        right: 0,
                        child: Text('🍀', style: TextStyle(fontSize: 26)),
                      ),
                      const Positioned(
                        left: 0,
                        top: 64,
                        child: Text(
                          '✦',
                          style: TextStyle(
                            fontSize: 28,
                            color: Color(0xfffe998e),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 24),
                reveal(
                  const Text(
                    '나누미',
                    style: TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w800,
                      color: NanumiPalette.secondary,
                    ),
                  ),
                  .10,
                ),
                const SizedBox(height: 8),
                reveal(
                  const Text(
                    '환영합니다!',
                    style: TextStyle(
                      fontSize: 32,
                      fontWeight: FontWeight.bold,
                      color: NanumiPalette.secondary,
                    ),
                  ),
                  .14,
                ),
                const SizedBox(height: 12),
                reveal(
                  const Text('누미와 함께 나눔을 만나러 가요.', textAlign: TextAlign.center),
                  .18,
                ),
                const SizedBox(height: 32),
                reveal(
                  SizedBox(
                    width: 300,
                    child: FilledButton(
                      onPressed: finish,
                      child: const Text('홈으로 가기'),
                    ),
                  ),
                  .23,
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}
