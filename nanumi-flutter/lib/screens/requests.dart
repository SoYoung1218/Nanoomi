import 'package:material_ui/material_ui.dart';

import '../data.dart';
import '../ui.dart';

class RequestsPage extends StatefulWidget {
  const RequestsPage({super.key, required this.data, this.title = '커뮤니티 게시판'});
  final NanumiData data;
  final String title;
  @override
  State<RequestsPage> createState() => _RequestsPageState();
}

class _RequestsPageState extends State<RequestsPage> {
  late Future<List<RecordData>> future;
  @override
  void initState() {
    super.initState();
    load();
  }

  void load() {
    future = widget.data.requests();
  }

  Future<void> create() async {
    final saved = await route<bool>(
      context,
      RequestForm(
        data: widget.data,
        title: widget.title == '문의사항' ? '문의 작성' : '요청 작성',
      ),
    );
    if (saved == true && mounted) setState(load);
  }

  @override
  Widget build(BuildContext c) => Scaffold(
    appBar: AppBar(
      title: Text(widget.title),
      actions: [
        TextButton(onPressed: () => exitToMy(c), child: const Text('나가기')),
      ],
    ),
    body: Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(18),
          child: NButton(widget.title == '문의사항' ? '문의 작성' : '요청 작성', create),
        ),
        Row(
          children: [
            const SizedBox(width: 18),
            Expanded(
              child: Text(
                widget.title == '문의사항' ? '문의 내역' : '내 요청',
                style: const TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
            IconButton(
              tooltip: '처리 결과 새로고침',
              onPressed: () => setState(load),
              icon: const Icon(Icons.refresh),
            ),
          ],
        ),
        Expanded(
          child: FutureBuilder(
            future: future,
            builder: (c, s) {
              if (s.hasError) return ErrorRetry(s.error!, () => setState(load));
              if (!s.hasData) {
                return const Center(child: CircularProgressIndicator());
              }
              return RefreshIndicator(
                onRefresh: () async {
                  setState(load);
                  await future;
                },
                child: ListView(
                  padding: const EdgeInsets.all(18),
                  children: [
                    if (s.data!.isEmpty) const Text('제출한 요청이 없어요.'),
                    for (final r in s.data!)
                      Card(
                        child: ListTile(
                          title: Text(r['title']),
                          subtitle: Text('${r['type']} · ${r['status']}'),
                          trailing: const Icon(Icons.chevron_right),
                          onTap: () async {
                            await route(
                              c,
                              RequestDetail(data: widget.data, id: r['id']),
                            );
                            if (mounted) setState(load);
                          },
                        ),
                      ),
                  ],
                ),
              );
            },
          ),
        ),
      ],
    ),
  );
}

class RequestForm extends StatefulWidget {
  const RequestForm({super.key, required this.data, this.title = '요청 작성'});
  final NanumiData data;
  final String title;
  @override
  State<RequestForm> createState() => _RequestFormState();
}

class _RequestFormState extends State<RequestForm> {
  final form = GlobalKey<FormState>();
  final title = TextEditingController(),
      body = TextEditingController(),
      link = TextEditingController();
  String type = '아티스트 추가';
  bool busy = false;
  @override
  void initState() {
    super.initState();
    if (widget.title == '문의 작성') type = '앱 이용 의견';
  }

  @override
  void dispose() {
    title.dispose();
    body.dispose();
    link.dispose();
    super.dispose();
  }

  Future<void> save() async {
    if (busy || !form.currentState!.validate()) return;
    setState(() => busy = true);
    try {
      if (widget.data.uid == null) throw StateError('로그인해 주세요.');
      await widget.data.client.from('nanumi_requests').insert({
        'type': type,
        'title': title.text.trim(),
        'body': body.text.trim(),
        'link': link.text.trim(),
      });
      if (mounted) Navigator.pop(context, true);
    } catch (_) {
      if (mounted) notice(context, '요청을 저장하지 못했어요. 다시 시도해 주세요.');
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext c) => Scaffold(
    appBar: AppBar(
      title: Text(widget.title),
      actions: [
        TextButton(
          onPressed: busy ? null : () => exitToMy(c),
          child: const Text('나가기'),
        ),
      ],
    ),
    body: Form(
      key: form,
      child: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          DropdownButtonFormField<String>(
            initialValue: type,
            decoration: const InputDecoration(labelText: '요청 유형'),
            items: [
              '아티스트 추가',
              '소속사 정보 수정',
              '공연 추가·수정',
              '앱 이용 의견',
              '기타',
            ].map((t) => DropdownMenuItem(value: t, child: Text(t))).toList(),
            onChanged: (v) => setState(() => type = v!),
          ),
          const SizedBox(height: 18),
          TextFormField(
            controller: title,
            maxLength: 150,
            decoration: const InputDecoration(labelText: '제목'),
            validator: (v) => v!.trim().isEmpty ? '제목을 입력해 주세요.' : null,
          ),
          const SizedBox(height: 18),
          TextFormField(
            controller: body,
            maxLength: 5000,
            maxLines: 7,
            decoration: const InputDecoration(labelText: '내용'),
            validator: (v) => v!.trim().isEmpty ? '요청 내용을 입력해 주세요.' : null,
          ),
          const SizedBox(height: 18),
          TextFormField(
            controller: link,
            decoration: InputDecoration(
              labelText: ['앱 이용 의견', '기타'].contains(type)
                  ? '공식 공지 링크 (선택)'
                  : '공식 공지 링크',
            ),
            validator: (v) {
              if (v == null || v.trim().isEmpty) {
                return ['앱 이용 의견', '기타'].contains(type)
                    ? null
                    : '확인 가능한 공식 공지 링크를 입력해 주세요.';
              }
              final u = Uri.tryParse(v.trim());
              return u != null &&
                      ['https', 'http'].contains(u.scheme) &&
                      u.host.isNotEmpty
                  ? null
                  : '공식 링크를 확인해 주세요.';
            },
          ),
          const SizedBox(height: 24),
          NButton(busy ? '저장 중…' : '요청 제출', busy ? null : save),
        ],
      ),
    ),
  );
}

class RequestDetail extends StatefulWidget {
  const RequestDetail({super.key, required this.data, required this.id});
  final NanumiData data;
  final int id;
  @override
  State<RequestDetail> createState() => _RequestDetailState();
}

class _RequestDetailState extends State<RequestDetail> {
  late Future<RecordData?> future;
  @override
  void initState() {
    super.initState();
    load();
  }

  void load() {
    future = widget.data.client
        .from('nanumi_requests')
        .select()
        .eq('id', widget.id)
        .eq('owner_id', widget.data.uid!)
        .maybeSingle();
  }

  @override
  Widget build(BuildContext c) => Scaffold(
    appBar: AppBar(
      title: const Text('요청 상세'),
      actions: [
        TextButton(onPressed: () => exitToMy(c), child: const Text('나가기')),
        IconButton(
          tooltip: '처리 결과 새로고침',
          onPressed: () => setState(load),
          icon: const Icon(Icons.refresh),
        ),
      ],
    ),
    body: FutureBuilder(
      future: future,
      builder: (c, s) {
        if (s.hasError) return ErrorRetry(s.error!, () => setState(load));
        if (s.connectionState != ConnectionState.done) {
          return const Center(child: CircularProgressIndicator());
        }
        if (s.data == null) return const Center(child: Text('요청을 찾을 수 없어요.'));
        final r = s.data!;
        return ListView(
          padding: const EdgeInsets.all(24),
          children: [
            Text(
              r['title'],
              style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
            ),
            Text('${r['type']} · ${when(r['created_at'])}'),
            const SizedBox(height: 18),
            Chip(label: Text(r['status'])),
            Text(r['body'], style: const TextStyle(height: 1.7)),
            const SizedBox(height: 24),
            const Text(
              '처리 결과',
              style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),
            Text(
              (r['result'] as String).isEmpty
                  ? '아직 처리 결과가 등록되지 않았어요.'
                  : r['result'],
            ),
            const SizedBox(height: 24),
            NButton('최신 처리 결과 확인', () => setState(load), outlined: true),
          ],
        );
      },
    ),
  );
}
