import 'dart:typed_data';

import 'package:image_picker/image_picker.dart';
import 'package:material_ui/material_ui.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../data.dart';
import '../ui.dart';

AppBar settingsBar(BuildContext context, String title) => AppBar(
  title: Text(title),
  actions: [
    TextButton(
      onPressed: () => Navigator.pop(context),
      child: const Text('나가기'),
    ),
  ],
);

class ProfileSettingsPage extends StatefulWidget {
  const ProfileSettingsPage({super.key, required this.data});
  final NanumiData data;
  @override
  State<ProfileSettingsPage> createState() => _ProfileSettingsPageState();
}

class _ProfileSettingsPageState extends State<ProfileSettingsPage> {
  late final TextEditingController nickname;
  XFile? image;
  Uint8List? preview;
  bool busy = false;
  @override
  void initState() {
    super.initState();
    nickname = TextEditingController(
      text: widget.data.profile?['nickname'] ?? '',
    );
  }

  @override
  void dispose() {
    nickname.dispose();
    super.dispose();
  }

  Future<void> pick() async {
    try {
      final selected = await ImagePicker().pickImage(
        source: ImageSource.gallery,
      );
      if (selected == null) return;
      final bytes = await selected.readAsBytes();
      final extension = selected.name.split('.').last.toLowerCase();
      if (!['jpg', 'jpeg', 'png', 'webp', 'gif'].contains(extension) ||
          bytes.length > 2 * 1024 * 1024) {
        throw StateError('JPG·PNG·WebP·GIF 사진을 2MB 이하로 선택해 주세요.');
      }
      if (mounted) {
        setState(() {
          image = selected;
          preview = bytes;
        });
      }
    } catch (e) {
      if (mounted) notice(context, e);
    }
  }

  Future<void> save() async {
    if (busy) return;
    final name = nickname.text.trim();
    if (!RegExp(r'^[가-힣a-zA-Z0-9_]{2,12}$').hasMatch(name)) {
      notice(context, '닉네임은 한글·영문·숫자·밑줄 2~12자로 입력해 주세요.');
      return;
    }
    setState(() => busy = true);
    String? uploaded;
    try {
      final available = await widget.data.client.rpc(
        'nanumi_nickname_available',
        params: {'candidate': name},
      );
      if (available != true) throw StateError('이미 사용 중인 닉네임이에요.');
      if (image != null) {
        final extension = image!.name.split('.').last.toLowerCase();
        uploaded = await widget.data.upload(
          preview!,
          extension,
          image!.mimeType ??
              (extension == 'png'
                  ? 'image/png'
                  : extension == 'webp'
                  ? 'image/webp'
                  : extension == 'gif'
                  ? 'image/gif'
                  : 'image/jpeg'),
        );
      }
      await widget.data.saveProfile(
        nickname: name,
        photoUrl: uploaded ?? widget.data.profile?['photo_url'] ?? '',
      );
      if (mounted) {
        notice(context, '프로필을 저장했어요.');
        Navigator.pop(context);
      }
    } catch (e) {
      if (uploaded != null) {
        final path = Uri.decodeComponent(
          uploaded.split('/nanumi-giveaways/').last,
        );
        if (widget.data.uid != null && path.startsWith('${widget.data.uid}/')) {
          try {
            await widget.data.client.storage.from('nanumi-giveaways').remove([
              path,
            ]);
          } catch (_) {
            /* Keep the original save error. */
          }
        }
      }
      if (mounted) notice(context, e);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: settingsBar(context, '프로필 수정'),
    body: ListView(
      padding: const EdgeInsets.all(24),
      children: [
        Center(
          child: ClipOval(
            child: preview != null
                ? Image.memory(
                    preview!,
                    width: 112,
                    height: 112,
                    fit: BoxFit.cover,
                  )
                : photo(
                    widget.data.profile?['photo_url'],
                    width: 112,
                    height: 112,
                    fit: BoxFit.cover,
                  ),
          ),
        ),
        TextButton.icon(
          onPressed: busy ? null : pick,
          icon: const Icon(Icons.add_a_photo_outlined),
          label: const Text('프로필 사진 변경'),
        ),
        const SizedBox(height: 24),
        TextField(
          controller: nickname,
          maxLength: 12,
          enabled: !busy,
          decoration: const InputDecoration(
            labelText: '닉네임',
            helperText: '한글·영문·숫자·밑줄 2~12자',
          ),
        ),
        const SizedBox(height: 20),
        ListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('로그인 계정'),
          subtitle: Text(widget.data.client.auth.currentUser?.email ?? ''),
        ),
        const SizedBox(height: 24),
        NButton(busy ? '저장 중…' : '저장', busy ? null : save),
      ],
    ),
  );
}

class NotificationSettingsPage extends StatefulWidget {
  const NotificationSettingsPage({super.key, required this.data});
  final NanumiData data;
  @override
  State<NotificationSettingsPage> createState() =>
      _NotificationSettingsPageState();
}

class _NotificationSettingsPageState extends State<NotificationSettingsPage> {
  Map<String, bool>? preferences;
  Object? error;
  bool busy = false;
  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    try {
      final value = await widget.data.getNotificationPreferences();
      if (mounted) {
        setState(() {
          preferences = value;
          error = null;
        });
      }
    } catch (e) {
      if (mounted) setState(() => error = e);
    }
  }

  Future<void> change(String key, bool value) async {
    if (busy || preferences == null) return;
    setState(() => busy = true);
    try {
      final saved = await widget.data.saveNotificationPreferences({
        ...preferences!,
        key: value,
      });
      if (mounted) setState(() => preferences = saved);
    } catch (e) {
      if (mounted) notice(context, e);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: settingsBar(context, '알림 설정'),
    body: error != null
        ? ErrorRetry(error!, load)
        : preferences == null
        ? const Center(child: CircularProgressIndicator())
        : ListView(
            padding: const EdgeInsets.all(20),
            children: [
              for (final item in [
                ('enabled', '전체 알림'),
                ('start', '나눔 시작 알림'),
                ('wishes', '찜한 나눔 알림'),
                ('notices', '공지사항 알림'),
                ('changes', '장소·시간 변경 알림'),
                ('ended', '나눔 종료 알림'),
              ])
                Card(
                  child: SwitchListTile(
                    title: Text(item.$2),
                    value: preferences![item.$1]!,
                    onChanged:
                        busy ||
                            (item.$1 != 'enabled' && !preferences!['enabled']!)
                        ? null
                        : (value) => change(item.$1, value),
                  ),
                ),
              if (busy) const LinearProgressIndicator(),
            ],
          ),
  );
}

class AccountSettingsPage extends StatefulWidget {
  const AccountSettingsPage({super.key, required this.data});
  final NanumiData data;
  @override
  State<AccountSettingsPage> createState() => _AccountSettingsPageState();
}

class _AccountSettingsPageState extends State<AccountSettingsPage> {
  late Future<UserResponse> account;
  bool deleting = false;
  @override
  void initState() {
    super.initState();
    account = widget.data.client.auth.getUser();
  }

  Future<void> withdraw() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('나누미를 탈퇴할까요?'),
        content: const Text('계정과 프로필, 관심 아티스트, 찜, 작성한 나눔과 문의가 삭제되며 복구할 수 없어요.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(c, false),
            child: const Text('계속 이용하기'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(c, true),
            child: const Text('탈퇴하기'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    setState(() => deleting = true);
    try {
      await widget.data.deleteAccount();
      if (mounted) Navigator.popUntil(context, (r) => r.isFirst);
    } catch (e) {
      if (mounted) notice(context, e);
    } finally {
      if (mounted) setState(() => deleting = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: settingsBar(context, '계정 관리'),
    body: FutureBuilder<UserResponse>(
      future: account,
      builder: (c, s) {
        if (s.hasError) {
          return ErrorRetry(
            s.error!,
            () => setState(() => account = widget.data.client.auth.getUser()),
          );
        }
        if (!s.hasData) return const Center(child: CircularProgressIndicator());
        final user = s.data!.user;
        if (user == null) return const Center(child: Text('다시 로그인해 주세요.'));
        final providers =
            user.identities?.map((i) => i.provider).toSet() ?? <String>{};
        return ListView(
          padding: const EdgeInsets.all(20),
          children: [
            Card(
              child: ListTile(
                title: const Text('로그인 계정'),
                subtitle: Text(user.email ?? ''),
              ),
            ),
            for (final item in [
              ('kakao', '카카오'),
              ('apple', 'Apple'),
              ('google', 'Google'),
              ('threads', 'Threads'),
            ])
              Card(
                child: ListTile(
                  title: Text(item.$2),
                  subtitle: Text(
                    providers.any(
                          (p) =>
                              p == item.$1 ||
                              (item.$1 == 'threads' && p.endsWith(':threads')),
                        )
                        ? '연결됨'
                        : '연결되지 않음',
                  ),
                  trailing: Icon(
                    providers.any(
                          (p) =>
                              p == item.$1 ||
                              (item.$1 == 'threads' && p.endsWith(':threads')),
                        )
                        ? Icons.check_circle
                        : Icons.link_off,
                    color: primary,
                  ),
                ),
              ),
            const SizedBox(height: 24),
            NButton(
              '로그아웃',
              deleting
                  ? null
                  : () async {
                      try {
                        await widget.data.client.auth.signOut();
                        if (context.mounted) {
                          Navigator.popUntil(context, (r) => r.isFirst);
                        }
                      } catch (e) {
                        if (context.mounted) notice(context, e);
                      }
                    },
              outlined: true,
            ),
            TextButton(
              onPressed: deleting ? null : withdraw,
              child: Text(deleting ? '탈퇴 처리 중…' : '회원 탈퇴'),
            ),
          ],
        );
      },
    ),
  );
}
