import '../app_palette.dart';
import '../world_widgets.dart';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:material_ui/material_ui.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'package:image_picker/image_picker.dart';

import '../data.dart';
import '../ui.dart';
import '../sticker_styles.dart';
import '../account_welcome.dart';

import 'package:flutter_svg/flutter_svg.dart';

class Onboarding extends StatefulWidget {
  const Onboarding({super.key, required this.done});
  final VoidCallback done;
  @override
  State<Onboarding> createState() => _OnboardingState();
}

class _OnboardingState extends State<Onboarding> {
  final controller = PageController();
  int page = 0;
  static const titles = ['흩어진 나눔을 한눈에!', '놓치고 싶지 않은 나눔은 찜!', '나눔하는 순간까지 함께!'];
  static const descriptions = [
    '여기저기 흩어진 콘서트 나눔 글,\n이제 나누미에서 쉽고 빠르게 찾아보세요!',
    '관심 아티스트의 나눔을 찾아보고,\n마음에 드는 나눔을 모아보세요!',
    '나눔 글을 간편하게 등록하고,\n남은 수량과 장소를 함께 공유해 보세요!',
  ];
  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext c) => Scaffold(
    appBar: AppBar(
      title: const Text('나누미'),
      actions: [TextButton(onPressed: widget.done, child: const Text('건너뛰기'))],
    ),
    body: SafeArea(
      child: Column(
        children: [
          Expanded(
            child: PageView.builder(
              controller: controller,
              itemCount: 3,
              onPageChanged: (v) => setState(() => page = v),
              itemBuilder: (c, i) => Padding(
                padding: const EdgeInsets.all(26),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Flexible(
                      child: Padding(
                        padding: const EdgeInsets.all(28),
                        child: LayoutBuilder(
                          builder: (context, bounds) {
                            final side = bounds.biggest.shortestSide.clamp(
                              0.0,
                              280.0,
                            );
                            return SizedBox.square(
                              dimension: side,
                              child: ClipRect(
                                child: OverflowBox(
                                  alignment: Alignment(i - 1.0, 0),
                                  minWidth: side * 3,
                                  maxWidth: side * 3,
                                  minHeight: side,
                                  maxHeight: side,
                                  child: Image.asset(
                                    'assets/onboarding-numi-poses-transparent.png',
                                    width: side * 3,
                                    height: side,
                                    fit: BoxFit.fill,
                                  ),
                                ),
                              ),
                            );
                          },
                        ),
                      ),
                    ),
                    const SizedBox(height: 30),
                    Text(
                      titles[i],
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        fontSize: 24,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 16),
                    Text(
                      descriptions[i],
                      textAlign: TextAlign.center,
                      style: const TextStyle(height: 1.7),
                    ),
                  ],
                ),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              children: [
                Text(
                  List.generate(3, (i) => i == page ? '●' : '○').join('  '),
                  style: const TextStyle(color: primary),
                ),
                const SizedBox(height: 18),
                NButton(
                  page == 2 ? '나누미 시작하기' : '다음',
                  () => page == 2
                      ? widget.done()
                      : controller.nextPage(
                          duration: const Duration(milliseconds: 250),
                          curve: Curves.easeOut,
                        ),
                ),
              ],
            ),
          ),
        ],
      ),
    ),
  );
}

class LoginPage extends StatefulWidget {
  const LoginPage({super.key, required this.data, required this.guest});
  final NanumiData data;
  final VoidCallback guest;
  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  bool busy = false;
  Future<void> social(OAuthProvider provider) async {
    try {
      setState(() => busy = true);
      await widget.data.client.auth.signInWithOAuth(
        provider,
        redirectTo: kIsWeb
            ? '${Uri.base.origin}/'
            : 'kr.nanumi.app://login-callback/',
        queryParams: provider == OAuthProvider.google
            ? {'prompt': 'select_account'}
            : null,
      );
    } catch (e) {
      if (mounted) notice(context, '로그인을 시작하지 못했어요. 설정을 확인해 주세요.');
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext c) => Scaffold(
    body: SafeArea(
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 440),
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(28),
            child: Column(
              children: [
                const Text(
                  '나누미',
                  style: TextStyle(
                    color: ink,
                    fontWeight: FontWeight.w900,
                    fontSize: 58,
                  ),
                ),
                const SizedBox(height: 16),
                Image.asset('assets/nanumi-mascot.png', height: 280),
                const Text('누미랑 같이 나누미', style: TextStyle(fontSize: 18)),
                const SizedBox(height: 42),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    for (final item in [
                      ('카카오톡', '●', OAuthProvider.kakao),
                      ('Google', 'G', OAuthProvider.google),
                      ('스레드', '@', null),
                    ])
                      Expanded(
                        child: Padding(
                          padding: const EdgeInsets.all(4),
                          child: Column(
                            children: [
                              SizedBox(
                                height: 64,
                                width: 64,
                                child: OutlinedButton(
                                  style: OutlinedButton.styleFrom(
                                    padding: EdgeInsets.zero,
                                    backgroundColor: mint,
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(16),
                                    ),
                                  ),
                                  onPressed: busy
                                      ? null
                                      : () {
                                          final provider = item.$3;
                                          if (provider == null) {
                                            notice(
                                              context,
                                              '스레드 로그인은 아직 연결 준비 중이에요. 카카오톡이나 Google로 로그인해 주세요.',
                                            );
                                          } else {
                                            social(provider);
                                          }
                                        },
                                  child: Stack(
                                    alignment: Alignment.center,
                                    children: [
                                      const Positioned(
                                        top: 2,
                                        child: Text(
                                          '⋈',
                                          style: TextStyle(fontSize: 20),
                                        ),
                                      ),
                                      Padding(
                                        padding: const EdgeInsets.only(top: 13),
                                        child: socialLogo(item.$1),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                              const SizedBox(height: 8),
                              Text(
                                item.$1,
                                style: const TextStyle(fontSize: 11),
                              ),
                            ],
                          ),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 26),
                NButton(
                  '회원가입 / 로그인',
                  () => route(
                    c,
                    EmailAuth(data: widget.data, guest: widget.guest),
                  ),
                ),
                const SizedBox(height: 10),
                NButton('둘러보기', widget.guest, outlined: true),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}

class EmailAuth extends StatefulWidget {
  const EmailAuth({super.key, required this.data, this.guest});
  final NanumiData data;
  final VoidCallback? guest;
  @override
  State<EmailAuth> createState() => _EmailAuthState();
}

class _EmailAuthState extends State<EmailAuth> {
  final email = TextEditingController(), password = TextEditingController();
  final passwordConfirm = TextEditingController();
  final form = GlobalKey<FormState>();
  bool signup = false, busy = false;
  bool rememberLogin = false, rememberReady = false;
  @override
  void initState() {
    super.initState();
    loadRememberedLogin();
  }

  Future<void> loadRememberedLogin() async {
    try {
      final preferences = await SharedPreferences.getInstance();
      if (!mounted) return;
      setState(() {
        rememberLogin = preferences.getBool('nanumi_remember_login') ?? false;
        if (rememberLogin && email.text.isEmpty) {
          email.text = preferences.getString('nanumi_login_email') ?? '';
        }
        rememberReady = true;
      });
    } catch (_) {
      if (mounted) setState(() => rememberReady = true);
    }
  }

  Future<void> toggleRememberedLogin() async {
    final next = !rememberLogin;
    setState(() => rememberLogin = next);
    try {
      final preferences = await SharedPreferences.getInstance();
      await preferences.setBool('nanumi_remember_login', next);
      if (!next) await preferences.remove('nanumi_login_email');
    } catch (_) {
      /* Storage failure must not block login. */
    }
  }

  Future<void> rememberSuccessfulLogin() async {
    try {
      final preferences = await SharedPreferences.getInstance();
      if (rememberLogin) {
        await preferences.setString('nanumi_login_email', email.text.trim());
      } else {
        await preferences.remove('nanumi_login_email');
      }
    } catch (_) {
      /* The OS password manager is separate from email storage. */
    }
    TextInput.finishAutofillContext(shouldSave: rememberLogin);
  }

  bool passwordVisible = false, confirmVisible = false;
  Widget passwordSuffix({bool confirm = false, bool valid = false}) {
    final visible = confirm ? confirmVisible : passwordVisible;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (valid)
          Semantics(
            label: confirm ? '비밀번호 일치' : '비밀번호 조건 충족',
            child: const Text('🍀', style: TextStyle(fontSize: 23)),
          ),
        IconButton(
          tooltip: '${confirm ? "비밀번호 확인" : "비밀번호"} ${visible ? "숨기기" : "보기"}',
          isSelected: visible,
          onPressed: () => setState(() {
            if (confirm) {
              confirmVisible = !confirmVisible;
            } else {
              passwordVisible = !passwordVisible;
            }
          }),
          icon: Icon(
            visible ? Icons.visibility_outlined : Icons.visibility_off_outlined,
            color: primary,
          ),
        ),
      ],
    );
  }

  String message = '';
  bool get passwordUsable =>
      password.text.length >= 8 &&
      RegExp(r'[A-Za-z]').hasMatch(password.text) &&
      RegExp(r'[0-9]').hasMatch(password.text) &&
      RegExp(r'''[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]''')
          .hasMatch(password.text);
  @override
  void dispose() {
    email.dispose();
    password.dispose();
    passwordConfirm.dispose();
    super.dispose();
  }

  Future<AuthResponse> signupWithPolicy() async {
    final result = await widget.data.client.functions.invoke(
      'nanumi-signup',
      body: {
        'email': email.text.trim(),
        'password': password.text,
        'redirectTo': kIsWeb
            ? '${Uri.base.origin}/'
            : 'kr.nanumi.app://login-callback/',
      },
    );
    final payload = Map<String, dynamic>.from(result.data as Map);
    if (payload['error'] != null) {
      throw AuthException(
        '회원가입 요청을 완료하지 못했어요.',
        code: payload['error']['code'] as String?,
      );
    }
    final data = Map<String, dynamic>.from(payload['data'] as Map);
    final response = AuthResponse(
      user: User.fromJson(Map<String, dynamic>.from(data['user'] as Map)),
      session: data['session'] == null
          ? null
          : Session.fromJson(Map<String, dynamic>.from(data['session'] as Map)),
    );
    if (response.session != null) {
      return widget.data.client.auth.setSession(
        response.session!.refreshToken!,
        accessToken: response.session!.accessToken,
      );
    }
    return response;
  }

  Future<void> submit() async {
    if (!form.currentState!.validate() || busy) return;
    setState(() => busy = true);
    try {
      if (!signup) await (await SharedPreferences.getInstance()).remove('pending_email_verification');
      final response = signup
          ? await signupWithPolicy()
          : await widget.data.client.auth.signInWithPassword(
              email: email.text.trim(),
              password: password.text,
            );
      if (!mounted) return;
      if (signup && response.user?.identities?.isEmpty == true) {
        setState(
          () => message = '이미 가입한 이메일이에요. 이메일 로그인이나 기존 소셜 로그인을 이용해 주세요.',
        );
      } else if (response.session == null) {
        await (await SharedPreferences.getInstance()).setString('pending_email_verification', email.text.trim().toLowerCase());
        if (!mounted) return;
        setState(() => message = '인증 메일을 확인한 뒤 앱으로 돌아와 주세요.');
      } else {
        if (!signup) await rememberSuccessfulLogin();
        if (!mounted) return;
        Navigator.pop(context);
      }
    } on AuthException catch (e) {
      if (mounted) {
        setState(
          () =>
              message = ['user_already_exists', 'email_exists'].contains(e.code)
              ? '이미 가입한 이메일이에요. 이메일 로그인이나 기존 소셜 로그인을 이용해 주세요.'
              : e.code == 'weak_password'
              ? '영문·숫자·특수문자 3종류를 조합해 최소 8자 이상 입력해 주세요.'
              : e.code == 'email_not_confirmed'
              ? '인증 메일에서 이메일을 확인해 주세요.'
              : e.code == 'invalid_credentials'
              ? '이메일 또는 비밀번호를 확인해 주세요.'
              : e.code == 'over_email_send_rate_limit'
              ? '이메일 요청이 많아요. 잠시 후 다시 시도해 주세요.'
              : '인증 요청을 처리하지 못했어요. 입력 내용과 연결 상태를 확인해 주세요.',
        );
      }
    } catch (_) {
      if (mounted) setState(() => message = '연결을 확인하고 다시 시도해 주세요.');
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext c) => Scaffold(
    backgroundColor: NanumiPalette.bg,
    appBar: AppBar(
      backgroundColor: NanumiPalette.bg,
      title: const SizedBox.shrink(),
      leading: Padding(
        padding: const EdgeInsets.all(6),
        child: IconButton(
          tooltip: '뒤로가기',
          onPressed: () => Navigator.maybePop(c),
          style: IconButton.styleFrom(
            backgroundColor: NanumiPalette.surface2,
            shape: const CircleBorder(),
          ),
          icon: const Icon(
            Icons.arrow_back_rounded,
            color: NanumiPalette.secondary,
            size: 23,
          ),
        ),
      ),
    ),
    body: Theme(
      data: Theme.of(c).copyWith(
        inputDecorationTheme: Theme.of(c).inputDecorationTheme.copyWith(
          filled: true,
          fillColor: Colors.white,
          contentPadding: const EdgeInsets.all(16),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(18),
            borderSide: const BorderSide(color: NanumiPalette.border),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(18),
            borderSide: const BorderSide(color: NanumiPalette.border),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(18),
            borderSide: const BorderSide(
              color: NanumiPalette.borderStrong,
              width: 1.5,
            ),
          ),
          errorBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(18),
            borderSide: const BorderSide(color: Color(0xffd97878)),
          ),
          focusedErrorBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(18),
            borderSide: const BorderSide(color: Color(0xffd97878), width: 1.5),
          ),
        ),
      ),
      child: AccountPageBackdrop(
        child: AutofillGroup(
          onDisposeAction: AutofillContextAction.cancel,
          child: Form(
            key: form,
            child: Column(
              children: [
                Expanded(
                  child: ListView(
                    padding: const EdgeInsets.fromLTRB(20, 14, 20, 16),
                    children: [
                      WorldEntrance(child: AccountWelcomeCard(signup: signup)),
                      const SizedBox(height: 14),
                      Text(
                        signup
                            ? '이메일을 인증하면 나만의 프로필을 만들 수 있어요.'
                            : '가입한 이메일과 비밀번호를 입력해 주세요.',
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          color: NanumiPalette.muted,
                          height: 1.6,
                          fontSize: 13,
                        ),
                      ),
                      const SizedBox(height: 30),
                      WorldEntrance(
                        delay: 40,
                        child: TextFormField(
                          controller: email,
                          keyboardType: TextInputType.emailAddress,
                          autofillHints: const [
                            AutofillHints.username,
                            AutofillHints.email,
                          ],
                          decoration: const InputDecoration(
                            labelText: '이메일',
                            hintText: 'myday@example.com',
                            prefixIcon: Icon(Icons.mail_outline, size: 20),
                          ),
                          validator: (v) =>
                              v != null &&
                                  RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$')
                                      .hasMatch(v)
                              ? null
                              : '이메일 주소를 확인해 주세요.',
                        ),
                      ),
                      const SizedBox(height: 18),
                      WorldEntrance(
                        delay: 75,
                        child: TextFormField(
                          controller: password,
                          onChanged: (_) => setState(() {}),
                          obscureText: !passwordVisible,
                          autofillHints: [
                            signup
                                ? AutofillHints.newPassword
                                : AutofillHints.password,
                          ],
                          decoration: InputDecoration(
                            labelText: '비밀번호',
                            prefixIcon: const Icon(
                              Icons.lock_outline,
                              size: 20,
                            ),
                            suffixIcon: passwordSuffix(
                              valid: signup && passwordUsable,
                            ),
                            helperMaxLines: 3,
                            helperText: signup
                                ? password.text.isEmpty
                                      ? '영문·숫자·특수문자 3종류 조합 · 최소 8자 이상'
                                      : passwordUsable
                                      ? '사용 가능한 비밀번호예요.'
                                      : '사용할 수 없는 비밀번호예요. 영문·숫자·특수문자 3종류를 조합해 최소 8자 이상 입력해 주세요.'
                                : null,
                            helperStyle: TextStyle(
                              color: password.text.isEmpty
                                  ? NanumiPalette.muted
                                  : passwordUsable
                                  ? primary
                                  : const Color(0xffa85e4f),
                            ),
                          ),
                          validator: (v) {
                            if (!signup) {
                              return (v?.isNotEmpty ?? false)
                                  ? null
                                  : '비밀번호를 입력해 주세요.';
                            }
                            final value = v ?? '';
                            return value.length >= 8 &&
                                    RegExp(r'[A-Za-z]').hasMatch(value) &&
                                    RegExp(r'[0-9]').hasMatch(value) &&
                                    RegExp(
                                      r'''[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]''',
                                    ).hasMatch(value)
                                ? null
                                : '영문·숫자·특수문자 3종류를 조합해 최소 8자 이상 입력해 주세요.';
                          },
                        ),
                      ),
                      if (signup) ...[
                        const SizedBox(height: 18),
                        WorldEntrance(
                          delay: 110,
                          child: TextFormField(
                            controller: passwordConfirm,
                            onChanged: (_) => setState(() {}),
                            obscureText: !confirmVisible,
                            autofillHints: const [AutofillHints.newPassword],
                            decoration: InputDecoration(
                              labelText: '비밀번호 확인',
                              helperMaxLines: 2,
                              suffixIcon: passwordSuffix(
                                confirm: true,
                                valid:
                                    passwordUsable &&
                                    passwordConfirm.text.isNotEmpty &&
                                    passwordConfirm.text == password.text,
                              ),
                              helperText: passwordConfirm.text.isEmpty
                                  ? null
                                  : passwordConfirm.text != password.text
                                  ? '비밀번호가 달라요. 다시 확인해 주세요.'
                                  : passwordUsable
                                  ? '비밀번호가 일치해요.'
                                  : '위 비밀번호의 조건을 먼저 확인해 주세요.',
                              helperStyle: TextStyle(
                                color:
                                    passwordUsable &&
                                        passwordConfirm.text == password.text
                                    ? primary
                                    : const Color(0xffa85e4f),
                              ),
                            ),
                            validator: (v) =>
                                v == password.text ? null : '비밀번호가 일치하지 않아요.',
                          ),
                        ),
                      ],
                      if (!signup) ...[
                        OutlinedButton.icon(
                          onPressed: busy || !rememberReady
                              ? null
                              : toggleRememberedLogin,
                          icon: Icon(
                            rememberLogin
                                ? Icons.check_box
                                : Icons.check_box_outline_blank,
                            color: primary,
                          ),
                          label: const Text('이메일·비밀번호 저장'),
                        ),
                        const Text(
                          '비밀번호는 기기의 비밀번호 관리자로 저장해요.',
                          style: TextStyle(
                            fontSize: 12,
                            color: NanumiPalette.muted,
                          ),
                        ),
                      ],
                      if (message.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.symmetric(vertical: 14),
                          child: Text(
                            message,
                            style: const TextStyle(color: Colors.red),
                          ),
                        ),
                      const SizedBox(height: 8),
                      AccountSubmitButton(
                        label: busy
                            ? '연결 중…'
                            : signup
                            ? '인증 메일 받기'
                            : '로그인',
                        onPressed: busy ? null : submit,
                        mail: signup && !busy,
                      ),
                      const SizedBox(height: 18),

                      TextButton(
                        onPressed: () {
                          if (signup) {
                            setState(() {
                              signup = false;
                              message = '';
                            });
                          } else {
                            Navigator.maybePop(c);
                          }
                        },
                        style: TextButton.styleFrom(
                          foregroundColor: NanumiPalette.muted,
                          overlayColor: NanumiPalette.surface2,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(18),
                          ),
                          textStyle: const TextStyle(
                            fontWeight: FontWeight.w700,
                            decoration: TextDecoration.underline,
                            decorationColor: NanumiPalette.border,
                            decorationThickness: 1.5,
                          ),
                        ),
                        child: Text(signup ? '이메일 로그인' : '소셜 로그인'),
                      ),
                      if (signup)
                        const Padding(
                          padding: EdgeInsets.only(top: 12),
                          child: Text(
                            '이메일 인증 후 약관 동의와 프로필 설정이 이어져요.',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              fontSize: 12,
                              color: NanumiPalette.muted,
                            ),
                          ),
                        ),
                      if (!signup)
                        TextButton(
                          onPressed: () => setState(() {
                            signup = true;
                            message = '';
                          }),
                          child: const Text('이메일로 회원가입'),
                        ),
                    ],
                  ),
                ),
                SafeArea(
                  top: false,
                  minimum: const EdgeInsets.fromLTRB(20, 12, 20, 12),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      if (widget.guest != null)
                        TextButton(
                          onPressed: () {
                            Navigator.pop(c);
                            widget.guest!();
                          },
                          style: TextButton.styleFrom(
                            foregroundColor: NanumiPalette.muted,
                            overlayColor: NanumiPalette.surface2,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(18),
                            ),
                            textStyle: const TextStyle(
                              fontWeight: FontWeight.w700,
                              decoration: TextDecoration.underline,
                              decorationColor: NanumiPalette.border,
                              decorationThickness: 1.5,
                            ),
                          ),
                          child: const Text('둘러보기'),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}

class ArtistsPage extends StatefulWidget {
  const ArtistsPage({
    super.key,
    required this.data,
    this.onSave,
    this.onComplete,
  });
  final NanumiData data;
  final Future<void> Function(List<String>)? onSave;
  final VoidCallback? onComplete;
  @override
  State<ArtistsPage> createState() => _ArtistsPageState();
}

class _ArtistsPageState extends State<ArtistsPage> {
  late List<String> selected = [...widget.data.interests];
  String agency = '전체', query = '';
  bool busy = false;
  Future<void> save(bool skip) async {
    if (skip && widget.onSave == null) {
      Navigator.pop(context);
      return;
    }
    if (!skip && selected.isEmpty) {
      notice(context, '아티스트를 선택하거나 건너뛰기를 눌러 주세요.');
      return;
    }
    setState(() => busy = true);
    try {
      final next = skip ? <String>[] : selected;
      if (widget.onSave != null) {
        await widget.onSave!(next);
      } else {
        await widget.data.saveInterests(next);
      }
      if (mounted) {
        if (widget.onComplete != null) {
          widget.onComplete!();
        } else {
          Navigator.pop(context);
        }
      }
    } catch (_) {
      if (mounted) notice(context, '관심 아티스트를 저장하지 못했어요. 다시 시도해 주세요.');
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext c) {
    final rows = widget.data.artists
        .where(
          (a) =>
              (agency == '전체' || a['agency']['name'] == agency) &&
              matchesArtist(a, query),
        )
        .toList();
    return Scaffold(
      appBar: AppBar(
        title: const Text('관심있는 아티스트를 골라보세요', style: TextStyle(fontSize: 18)),
      ),
      body: SafeArea(
        child: Column(
          children: [
            SizedBox(
              height: 52,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 8),
                children: [
                  for (final a in ['전체', '하이브', 'SM', 'JYP', 'YG'])
                    Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: ChoiceChip(
                        shape: const StadiumBorder(),
                        selectedColor: primary,
                        backgroundColor: Colors.white,
                        side: BorderSide(
                          color: a == agency ? primary : StickerStyle.border,
                        ),
                        labelStyle: TextStyle(
                          color: a == agency ? Colors.white : ink,
                        ),
                        checkmarkColor: Colors.white,
                        label: Text(a),
                        selected: a == agency,
                        onSelected: (_) => setState(() => agency = a),
                      ),
                    ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(8, 4, 8, 12),
              child: TextField(
                decoration: InputDecoration(
                  prefixIcon: Padding(
                    padding: const EdgeInsets.all(12),
                    child: SvgPicture.asset(
                      'assets/ui-search.svg',
                      width: 24,
                      height: 24,
                    ),
                  ),
                  hintText: '한글 또는 영문으로 검색',
                  filled: true,
                  fillColor: NanumiPalette.bg,
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(
                      StickerStyle.inputRadius,
                    ),
                    borderSide: const BorderSide(color: StickerStyle.border),
                  ),
                  focusedBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(
                      StickerStyle.inputRadius,
                    ),
                    borderSide: const BorderSide(
                      color: NanumiPalette.borderStrong,
                      width: 1.5,
                    ),
                  ),
                ),
                onChanged: (v) => setState(() => query = v),
              ),
            ),
            Expanded(
              child: GridView.builder(
                padding: const EdgeInsets.all(8),
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 3,
                  childAspectRatio: 1,
                  mainAxisSpacing: 12,
                  crossAxisSpacing: 12,
                ),
                itemCount: rows.length,
                itemBuilder: (c, i) {
                  final a = rows[i],
                      name = a['english_name'] as String,
                      on = selected.contains(name);
                  return ArtistStickerCard(
                    key: ValueKey(name),
                    agency: a['agency']['name'],
                    name: name,
                    caption: a['korean_name'],
                    selected: on,
                    onTap: () => setState(
                      () => on ? selected.remove(name) : selected.add(name),
                    ),
                  );
                },
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(8),
              child: Column(
                children: [
                  Text('${selected.length}개 선택됨'),
                  const SizedBox(height: 8),
                  NButton(
                    selected.isEmpty ? '선택 완료' : '${selected.length}개 선택 완료',
                    busy ? null : () => save(false),
                    sticker: true,
                  ),
                  TextButton(
                    onPressed: busy ? null : () => save(true),
                    child: const Text(
                      '건너뛰기',
                      style: TextStyle(color: Colors.grey),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class RegistrationPage extends StatefulWidget {
  const RegistrationPage({super.key, required this.data, required this.done});
  final NanumiData data;
  final VoidCallback done;
  @override
  State<RegistrationPage> createState() => _RegistrationPageState();
}

class _RegistrationPageState extends State<RegistrationPage> {
  int step = 0;
  bool terms = false, privacy = false, marketing = false, busy = false;
  String role = 'receiver';
  final nick = TextEditingController();
  XFile? avatar;
  Future<void> chooseAvatar() async {
    try {
      final file = await ImagePicker().pickImage(source: ImageSource.gallery);
      if (file != null) {
        if (await file.length() > 2 * 1024 * 1024) {
          throw StateError('사진은 2MB 이하로 선택해 주세요.');
        }
        setState(() => avatar = file);
      }
    } catch (e) {
      if (mounted) notice(context, e);
    }
  }

  @override
  void dispose() {
    nick.dispose();
    super.dispose();
  }

  Future<void> persistRegistration(List<String> names) async {
    setState(() => busy = true);
    try {
      await widget.data.client.from('nanumi_profiles').upsert({
        'id': widget.data.uid,
        'nickname': nick.text,
        'photo_url': avatar == null
            ? ''
            : await widget.data.upload(
                await avatar!.readAsBytes(),
                avatar!.name.split('.').last.toLowerCase(),
                avatar!.mimeType ?? 'image/jpeg',
              ),
        'role': role,
        'marketing': marketing,
        'terms_accepted_at': DateTime.now().toUtc().toIso8601String(),
        'privacy_accepted_at': DateTime.now().toUtc().toIso8601String(),
      });
      await widget.data.saveInterests(names);
      await widget.data.loadMember();
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> next() async {
    if (step == 0) {
      if (!terms || !privacy) {
        notice(context, '필수 약관에 동의해 주세요.');
        return;
      }
      setState(() => step = 1);
      return;
    }
    if (step == 1) {
      if (!RegExp(r'^[가-힣a-zA-Z0-9_]{2,12}$').hasMatch(nick.text)) {
        notice(context, '닉네임은 한글·영문·숫자·밑줄 2~12자로 입력해 주세요.');
        return;
      }
      try {
        final ok = await widget.data.client.rpc(
          'nanumi_nickname_available',
          params: {'candidate': nick.text},
        );
        if (ok != true) {
          if (mounted) notice(context, '이미 사용 중인 닉네임이에요.');
          return;
        }
        if (mounted) setState(() => step = 2);
      } catch (_) {
        if (mounted) notice(context, '닉네임을 확인하지 못했어요.');
      }
      return;
    }
    try {
      if (widget.data.interestsCompleted) {
        await persistRegistration(widget.data.interests);
      } else {
        await route(
          context,
          ArtistsPage(data: widget.data, onSave: persistRegistration),
        );
      }
    } catch (e) {
      if (mounted) notice(context, e);
      return;
    }
    if (widget.data.profile != null && mounted) {
      await showDialog(
        context: context,
        builder: (c) => AlertDialog(
          title: const Text('회원가입이 완료되었어요!'),
          content: Image.asset('assets/nanumi-mascot.png', height: 170),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(c),
              child: const Text('나누미 시작하기'),
            ),
          ],
        ),
      );
      widget.done();
    }
  }

  @override
  Widget build(BuildContext c) => Scaffold(
    appBar: AppBar(
      title: const Text('회원가입'),
      leading: step == 0
          ? null
          : IconButton(
              icon: const Icon(Icons.arrow_back),
              tooltip: '이전 단계',
              onPressed: busy ? null : () => setState(() => step -= 1),
            ),
    ),
    bottomNavigationBar: SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(24, 12, 24, 16),
        child: NButton(
          step == 2
              ? (widget.data.interestsCompleted ? '가입 완료' : '관심 아티스트 선택')
              : step == 1
              ? '이 이름으로 계속하기'
              : '동의하고 계속하기',
          busy ? null : next,
        ),
      ),
    ),
    body: ListView(
      padding: const EdgeInsets.all(24),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            for (var i = 0; i < 4; i++)
              Row(
                children: [
                  CircleAvatar(
                    radius: 12,
                    backgroundColor:
                        i == (widget.data.interestsCompleted ? step + 1 : step)
                        ? primary
                        : NanumiPalette.surface2,
                    child: Text(
                      i < (widget.data.interestsCompleted ? step + 1 : step)
                          ? '✓'
                          : '${i + 1}',
                      style: TextStyle(
                        fontSize: 11,
                        color:
                            i ==
                                (widget.data.interestsCompleted
                                    ? step + 1
                                    : step)
                            ? Colors.white
                            : primary,
                      ),
                    ),
                  ),
                  const SizedBox(width: 5),
                  Text(
                    (widget.data.interestsCompleted
                        ? ['아티스트', '약관 동의', '프로필', '이용 역할']
                        : ['약관 동의', '프로필', '이용 역할', '아티스트'])[i],
                    style: TextStyle(
                      fontSize: 10,
                      color:
                          i ==
                              (widget.data.interestsCompleted ? step + 1 : step)
                          ? primary
                          : NanumiPalette.muted,
                    ),
                  ),
                ],
              ),
          ],
        ),
        const SizedBox(height: 24),
        Text(
          ['나누미와 함께할 준비됐나요?', '어떤 이름으로 만날까요?', '나누미를 어떻게 이용할까요?'][step],
          style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 10),
        Text(
          [
            '나눔을 시작하기 전에 필요한 내용을 확인해 주세요.',
            '나눔 친구들에게 보여 줄 프로필을 만들어 주세요.',
            '나에게 맞는 역할로 시작해 보세요. 마이에서 바꿀 수 있어요.',
          ][step],
          style: const TextStyle(
            fontSize: 14,
            color: NanumiPalette.muted,
            height: 1.7,
          ),
        ),
        const SizedBox(height: 24),
        if (step == 0) ...[
          CheckboxListTile(
            title: const Text('전체 동의'),
            value: terms && privacy && marketing,
            onChanged: (v) => setState(() {
              terms = v!;
              privacy = v;
              marketing = v;
            }),
          ),
          CheckboxListTile(
            title: const Text('[필수] 서비스 이용약관 동의'),
            value: terms,
            onChanged: (v) => setState(() => terms = v!),
          ),
          CheckboxListTile(
            title: const Text('[필수] 개인정보 수집 및 이용 동의'),
            value: privacy,
            onChanged: (v) => setState(() => privacy = v!),
          ),
          CheckboxListTile(
            title: const Text('[선택] 마케팅 및 이벤트 알림'),
            value: marketing,
            onChanged: (v) => setState(() => marketing = v!),
          ),
        ],
        if (step == 1) ...[
          Container(
            padding: const EdgeInsets.all(22),
            decoration: BoxDecoration(
              color: NanumiPalette.surface2,
              borderRadius: BorderRadius.circular(22),
            ),
            child: Column(
              children: [
                Image.asset(
                  'assets/nanumi-mascot.png',
                  height: 84,
                  fit: BoxFit.contain,
                ),
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  onPressed: chooseAvatar,
                  icon: const Icon(Icons.add_a_photo_outlined),
                  label: Text(avatar == null ? '프로필 사진 선택 (선택)' : avatar!.name),
                ),
                const Text(
                  '사진은 나중에 등록해도 괜찮아요.',
                  style: TextStyle(fontSize: 12, color: NanumiPalette.muted),
                ),
              ],
            ),
          ),
          const SizedBox(height: 26),
          TextField(
            controller: nick,
            maxLength: 12,
            decoration: const InputDecoration(
              labelText: '닉네임',
              hintText: '나를 표현하는 이름',
              helperText: '한글·영문·숫자·밑줄 2~12자 · 다음 단계에서 중복 확인',
              helperMaxLines: 2,
            ),
          ),
        ],
        if (step == 2) ...[
          for (final r in ['receiver', 'giver'])
            Card(
              color: role == r ? NanumiPalette.surface2 : Colors.white,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(18),
                side: BorderSide(
                  color: role == r
                      ? NanumiPalette.borderSelected
                      : NanumiPalette.border,
                  width: role == r ? 2 : 1,
                ),
              ),
              margin: const EdgeInsets.only(bottom: 14),
              child: ListTile(
                contentPadding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 18,
                ),
                leading: Icon(
                  role == r
                      ? Icons.radio_button_checked
                      : Icons.radio_button_off,
                  color: primary,
                ),
                title: Text(r == 'giver' ? '나눔하는 팬' : '나눔 받는 팬'),
                subtitle: Text(
                  r == 'giver'
                      ? '나눔을 등록·관리하고 다른 나눔도 찜해요.'
                      : '나눔을 둘러보고 마음에 드는 나눔을 찜해요.',
                ),
                onTap: () => setState(() => role = r),
              ),
            ),
        ],
        const SizedBox(height: 24),
      ],
    ),
  );
}
