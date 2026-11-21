import 'package:material_ui/material_ui.dart';

import '../data.dart';
import '../ui.dart';
import 'editor.dart';
import 'map.dart';

class DetailPage extends StatefulWidget {
  const DetailPage({
    super.key,
    required this.data,
    required this.id,
    required this.requireLogin,
  });
  final NanumiData data;
  final int id;
  final Future<bool> Function() requireLogin;
  @override
  State<DetailPage> createState() => _DetailPageState();
}

class _DetailPageState extends State<DetailPage> {
  RecordData? row;
  Object? error;
  bool busy = false;
  int index = 0;
  final pages = PageController();
  @override
  void initState() {
    super.initState();
    load();
  }

  @override
  void dispose() {
    pages.dispose();
    super.dispose();
  }

  Future<void> load() async {
    try {
      final r = await widget.data.get(widget.id);
      if (mounted) {
        setState(() {
          row = r;
          error = r == null ? '게시물을 찾을 수 없어요.' : null;
        });
      }
    } catch (e) {
      if (mounted) setState(() => error = e);
    }
  }

  Future<void> stock(int value) async {
    if (busy) return;
    setState(() => busy = true);
    try {
      await widget.data.stock(row!, value);
      await load();
    } catch (e) {
      if (mounted) notice(context, e);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> quantity() async {
    final input = TextEditingController(text: '${row!['remaining']}');
    final value = await showDialog<int>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('남은 수량 수정'),
        content: TextField(
          controller: input,
          keyboardType: TextInputType.number,
          decoration: InputDecoration(helperText: '0개부터 ${row!['total']}개까지'),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(c),
            child: const Text('취소'),
          ),
          TextButton(
            onPressed: () {
              final n = int.tryParse(input.text);
              if (n == null || stockError(row!['total'], n) != null) {
                notice(c, '전체 수량 범위 안에서 입력해 주세요.');
                return;
              }
              Navigator.pop(c, n);
            },
            child: const Text('저장'),
          ),
        ],
      ),
    );
    input.dispose();
    if (value != null) await stock(value);
  }

  @override
  Widget build(BuildContext c) {
    if (error != null) {
      return Scaffold(
        appBar: AppBar(title: const Text('나눔 상세')),
        body: ErrorRetry(error!, load),
      );
    }
    if (row == null) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    final r = row!,
        photos = photosOf(r),
        owner = r['owner_id'] == widget.data.uid,
        concert = widget.data.events
            .where((e) => e['id'] == r['event_id'])
            .firstOrNull;
    return Scaffold(
      appBar: AppBar(
        title: const Text('나눔 상세'),
        actions: [
          IconButton(
            tooltip: '새로고침',
            onPressed: load,
            icon: const Icon(Icons.refresh),
          ),
          IconButton(
            tooltip: '찜하기',
            onPressed: () async {
              if (widget.data.uid == null) {
                widget.data.pendingWish = widget.id;
                widget.data.pendingDestination = 'detail:${widget.id}';
              }
              if (await widget.requireLogin()) {
                try {
                  await widget.data.wish(widget.id);
                  if (mounted) setState(() {});
                } catch (_) {
                  if (mounted) notice(context, '찜을 저장하지 못했어요.');
                }
              }
            },
            icon: Icon(
              widget.data.wishes.contains(widget.id)
                  ? Icons.favorite
                  : Icons.favorite_border,
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(18),
        children: [
          if (photos.isNotEmpty) ...[
            SizedBox(
              height: 280,
              child: PageView.builder(
                controller: pages,
                itemCount: photos.length,
                onPageChanged: (v) => setState(() => index = v),
                itemBuilder: (c, i) => InkWell(
                  onTap: () => showDialog(
                    context: c,
                    builder: (c) => Dialog(
                      child: InteractiveViewer(
                        minScale: 1,
                        maxScale: 5,
                        child: photo(photos[i]['url']),
                      ),
                    ),
                  ),
                  child: photo(photos[i]['url'], height: 280),
                ),
              ),
            ),
            Text(
              '사진 ${index + 1} / ${photos.length}',
              textAlign: TextAlign.center,
            ),
          ],
          const SizedBox(height: 20),
          Align(
            alignment: Alignment.centerLeft,
            child: StatusBadge(r, fontSize: 13),
          ),
          Text(
            r['name'],
            style: const TextStyle(
              fontSize: 28,
              height: 1.4,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 14),
          Text(
            r['description'],
            style: const TextStyle(fontSize: 16, height: 1.8),
          ),
          const SizedBox(height: 18),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                children: [
                  for (final pair in [
                    ('나눔자', r['nickname']),
                    ('아티스트', r['artist_name']),
                    (
                      '공연',
                      concert == null
                          ? '선택 안 함'
                          : '${concert['name']} · ${concert['round']}',
                    ),
                    (
                      '날짜·시간',
                      '${when(r['starts_at'])} ~ ${when(r['ends_at'])}',
                    ),
                    ('나눔 장소', r['place']),
                    ('전체 수량', '${r['total']}개'),
                    ('남은 수량', '${r['remaining']}개'),
                    ('마지막 수량 갱신', quantityWhen(r['quantity_updated_at'])),
                  ])
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 6),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          SizedBox(
                            width: 112,
                            child: Text(
                              pair.$1,
                              style: const TextStyle(
                                fontSize: 14,
                                height: 1.65,
                                color: Colors.grey,
                              ),
                            ),
                          ),
                          Expanded(
                            child: Text(
                              '${pair.$2}',
                              textAlign: TextAlign.right,
                              style: const TextStyle(
                                fontSize: 15,
                                height: 1.65,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                ],
              ),
            ),
          ),
          NButton(
            '지도에서 위치 확인',
            () => route(
              c,
              Scaffold(
                appBar: AppBar(title: const Text('나눔 위치')),
                body: MapPage(
                  data: widget.data,
                  requireLogin: widget.requireLogin,
                  focus: r,
                ),
              ),
            ),
          ),
          if (owner) ...[
            const SizedBox(height: 24),
            const Text(
              '내 나눔 관리',
              style: TextStyle(fontSize: 19, fontWeight: FontWeight.bold),
            ),
            Wrap(
              spacing: 8,
              children: [
                for (final n in [1, 5])
                  FilledButton(
                    onPressed: busy || r['remaining'] < n
                        ? null
                        : () => stock((r['remaining'] as int) - n),
                    child: Text('$n개 나눔'),
                  ),
                OutlinedButton(
                  onPressed: busy ? null : quantity,
                  child: const Text('직접 수정'),
                ),
              ],
            ),
            Wrap(
              spacing: 8,
              children: [
                TextButton(
                  onPressed: busy
                      ? null
                      : () async {
                          try {
                            await widget.data.save({
                              'paused': r['paused'] != true,
                            }, original: r);
                            await load();
                          } catch (e) {
                            if (mounted) notice(context, e);
                          }
                        },
                  child: Text(r['paused'] == true ? '나눔 재개' : '자리 비움'),
                ),
                TextButton(
                  onPressed: stateOf(r) == '종료' || busy
                      ? null
                      : () async {
                          final yes = await showDialog<bool>(
                            context: c,
                            builder: (c) => AlertDialog(
                              title: const Text('나눔을 종료할까요?'),
                              actions: [
                                TextButton(
                                  onPressed: () => Navigator.pop(c, false),
                                  child: const Text('취소'),
                                ),
                                TextButton(
                                  onPressed: () => Navigator.pop(c, true),
                                  child: const Text('종료'),
                                ),
                              ],
                            ),
                          );
                          if (yes == true) {
                            try {
                              await widget.data.save({
                                'ended': true,
                              }, original: r);
                              await load();
                            } catch (e) {
                              if (mounted) notice(context, e);
                            }
                          }
                        },
                  child: const Text('나눔 종료'),
                ),
                TextButton(
                  onPressed: () async {
                    await route(c, PostEditor(data: widget.data, original: r));
                    await load();
                  },
                  child: const Text('게시글 수정'),
                ),
                TextButton(
                  onPressed: () async {
                    final yes = await showDialog<bool>(
                      context: c,
                      builder: (c) => AlertDialog(
                        title: const Text('나눔을 삭제할까요?'),
                        content: const Text('삭제한 글은 복구할 수 없어요.'),
                        actions: [
                          TextButton(
                            onPressed: () => Navigator.pop(c, false),
                            child: const Text('취소'),
                          ),
                          TextButton(
                            onPressed: () => Navigator.pop(c, true),
                            child: const Text('삭제'),
                          ),
                        ],
                      ),
                    );
                    if (yes == true) {
                      try {
                        await widget.data.remove(r);
                        if (c.mounted) Navigator.pop(c);
                      } catch (e) {
                        if (c.mounted) notice(c, e);
                      }
                    }
                  },
                  child: const Text('삭제', style: TextStyle(color: Colors.red)),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}
