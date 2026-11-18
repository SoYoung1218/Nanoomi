import 'dart:typed_data';

import 'package:material_ui/material_ui.dart';
import 'package:image_picker/image_picker.dart';

import '../data.dart';
import '../ui.dart';
import 'map.dart';
import 'detail.dart';

class DraftPhoto {
  DraftPhoto({required this.kind, this.url, this.bytes, this.name});
  String kind;
  String? url, name;
  Uint8List? bytes;
}

class PostEditor extends StatefulWidget {
  const PostEditor({
    super.key,
    required this.data,
    this.original,
    this.source = 'direct',
  });
  final NanumiData data;
  final RecordData? original;
  final String source;
  @override
  State<PostEditor> createState() => _PostEditorState();
}

class _PostEditorState extends State<PostEditor> {
  final form = GlobalKey<FormState>();
  final name = TextEditingController(),
      description = TextEditingController(),
      place = TextEditingController(),
      total = TextEditingController(text: '1'),
      remaining = TextEditingController(text: '1');
  List<DraftPhoto> photos = [];
  String? artist, event;
  late RecordData venue;
  double? lat, lng;
  DateTime date = DateTime.now();
  TimeOfDay start = const TimeOfDay(hour: 12, minute: 0),
      end = const TimeOfDay(hour: 14, minute: 0);
  bool busy = false;
  bool paused = false, ended = false;
  @override
  void initState() {
    super.initState();
    venue = widget.data.events.first;
    final p = widget.original;
    if (p != null) {
      name.text = p['name'];
      description.text = p['description'];
      place.text = p['place'];
      total.text = '${p['total']}';
      remaining.text = '${p['remaining']}';
      artist = p['artist_name'];
      event = p['event_id'];
      venue = widget.data.events.firstWhere(
        (e) => e['id'] == (p['map_venue_id'] ?? p['event_id']),
        orElse: () => venue,
      );
      final point = storedPoint(p, venue);
      lat = point.$1;
      lng = point.$2;
      date = DateTime.parse(p['starts_at']).toLocal();
      start = TimeOfDay.fromDateTime(date);
      end = TimeOfDay.fromDateTime(DateTime.parse(p['ends_at']).toLocal());
      paused = p['paused'];
      ended = p['ended'];
      photos = photosOf(p)
          .map((p) => DraftPhoto(kind: p['kind'], url: p['url']))
          .toList();
    } else {
      artist = widget.data.interests.firstOrNull;
    }
  }

  @override
  void dispose() {
    for (final c in [name, description, place, total, remaining]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> add() async {
    try {
      final files = await ImagePicker().pickMultiImage();
      if (files.length + photos.length > 10) throw StateError('사진은 최대 10장이에요.');
      final next = <DraftPhoto>[];
      for (final f in files) {
        final bytes = await f.readAsBytes();
        final extension = f.name.split('.').last.toLowerCase();
        if (!['jpg', 'jpeg', 'png', 'webp', 'gif'].contains(extension)) {
          throw StateError('JPG·PNG·WebP·GIF 사진을 선택해 주세요.');
        }
        if (bytes.length > 2 * 1024 * 1024) {
          throw StateError('사진 한 장은 2MB 이하로 선택해 주세요.');
        }
        next.add(DraftPhoto(kind: '물품', bytes: bytes, name: f.name));
      }
      if (mounted) setState(() => photos.addAll(next));
    } catch (e) {
      if (mounted) notice(context, e);
    }
  }

  DateTime at(TimeOfDay t) =>
      DateTime(date.year, date.month, date.day, t.hour, t.minute);
  String? requiredText(String? value) =>
      (value?.trim().isEmpty ?? true) ? '팬에게 알려줄 내용을 입력해 주세요.' : null;
  Future<void> publish() async {
    if (busy || !form.currentState!.validate()) return;
    if (!photos.any((p) => p.kind == '물품')) {
      notice(context, '물품 사진을 한 장 이상 추가해 주세요.');
      return;
    }
    if (lat == null || lng == null) {
      notice(context, '지도에서 만날 위치를 선택해 주세요.');
      return;
    }
    if (!at(end).isAfter(at(start))) {
      notice(context, '종료 시간을 시작 시간보다 늦게 선택해 주세요.');
      return;
    }
    final quantityError = stockError(
      int.tryParse(total.text) ?? 0,
      int.tryParse(remaining.text) ?? -1,
    );
    if (quantityError != null) {
      notice(context, quantityError);
      return;
    }
    final yes = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('등록 전 미리보기'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (photos.isNotEmpty)
                SizedBox(
                  height: 180,
                  child: photos.first.bytes != null
                      ? Image.memory(photos.first.bytes!)
                      : photo(photos.first.url),
                ),
              Text(
                name.text,
                style: const TextStyle(
                  fontSize: 21,
                  fontWeight: FontWeight.bold,
                ),
              ),
              Text(description.text),
              Text('$artist · ${place.text}'),
              Text('${when(at(start).toIso8601String())} ~ ${end.format(c)}'),
              Text('남은 수량 ${remaining.text} / ${total.text}개'),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(c, false),
            child: const Text('계속 수정'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(c, true),
            child: const Text('저장'),
          ),
        ],
      ),
    );
    if (yes != true || !mounted) return;
    setState(() => busy = true);
    try {
      final gallery = <RecordData>[];
      for (final kind in ['물품', '착장', '장소']) {
        for (final p in photos.where((p) => p.kind == kind)) {
          var url = p.url;
          if (p.bytes != null) {
            final ext = p.name!.split('.').last.toLowerCase();
            url = await widget.data.upload(
              p.bytes!,
              ext,
              {
                'jpg': 'image/jpeg',
                'jpeg': 'image/jpeg',
                'png': 'image/png',
                'webp': 'image/webp',
                'gif': 'image/gif',
              }[ext]!,
            );
            p.url = url;
            p.bytes = null;
          }
          gallery.add({'kind': kind, 'url': url});
        }
      }
      final point = pointToStorage(lat!, lng!, venue);
      final saved = await widget.data.save({
        'name': name.text.trim(),
        'description': description.text.trim(),
        'nickname': widget.data.profile!['nickname'],
        'artist_name': artist,
        'event_id': event,
        'map_venue_id': venue['id'],
        'photo_gallery': gallery,
        'photo': gallery.first['url'],
        'outfit_photo': '',
        'location_photo': '',
        'place': place.text.trim(),
        'starts_at': at(start).toUtc().toIso8601String(),
        'ends_at': at(end).toUtc().toIso8601String(),
        'total': int.parse(total.text),
        'remaining': int.parse(remaining.text),
        ...point,
        'paused': paused,
        'ended': ended,
        'source': widget.original?['source'] ?? widget.source,
      }, original: widget.original);
      if (!mounted) return;
      if (widget.original != null) {
        Navigator.pop(context);
        return;
      }
      await Navigator.of(context).pushReplacement(
        MaterialPageRoute(
          builder: (_) => PostComplete(data: widget.data, row: saved),
        ),
      );
    } catch (e) {
      if (mounted) {
        notice(
          context,
          e is StateError ? e : '저장하지 못했어요. 입력 내용과 연결 상태를 확인해 주세요.',
        );
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext c) => PopScope(
    canPop: !busy,
    child: Scaffold(
      appBar: AppBar(
        title: Text(widget.original == null ? '새 나눔 작성' : '나눔 수정'),
      ),
      body: Form(
        key: form,
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            if (widget.source == 'threads') ...[
              const Text(
                'Threads 내용 붙여넣기',
                style: TextStyle(fontWeight: FontWeight.bold),
              ),
              const Text(
                '실제 API 가져오기는 계정 연결과 권한 승인이 필요해요. 현재는 본인 게시글을 붙여넣어 작성할 수 있어요.',
              ),
              const SizedBox(height: 16),
            ],
            TextFormField(
              initialValue: widget.data.profile?['nickname'],
              readOnly: true,
              decoration: const InputDecoration(labelText: '나눔자'),
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: name,
              maxLength: 70,
              decoration: const InputDecoration(labelText: '나눔 물품 이름'),
              validator: requiredText,
            ),
            TextFormField(
              controller: description,
              maxLines: 4,
              maxLength: 5000,
              decoration: InputDecoration(
                labelText: widget.source == 'threads'
                    ? 'Threads 게시글 내용 / 나눔 설명'
                    : '나눔 설명',
              ),
              validator: requiredText,
            ),
            const SizedBox(height: 16),
            DropdownButtonFormField<String>(
              initialValue: artist,
              isExpanded: true,
              decoration: const InputDecoration(labelText: '관련 아티스트'),
              items: widget.data.artists
                  .map(
                    (a) => DropdownMenuItem<String>(
                      value: a['english_name'],
                      child: Text(
                        a['english_name'],
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  )
                  .toList(),
              onChanged: (v) => setState(() {
                artist = v;
                event = null;
              }),
              validator: (v) => v == null ? '관련 아티스트를 선택해 주세요.' : null,
            ),
            const SizedBox(height: 24),
            Text(
              '사진 등록 ${photos.length} / 10',
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18),
            ),
            const SizedBox(height: 12),
            if (photos.isNotEmpty)
              SizedBox(
                height: 290,
                child: PageView(
                  children: [
                    for (final p in photos)
                      Column(
                        children: [
                          Expanded(
                            child: p.bytes != null
                                ? Image.memory(p.bytes!, fit: BoxFit.contain)
                                : photo(p.url),
                          ),
                          Row(
                            children: [
                              DropdownButton<String>(
                                value: p.kind,
                                items: ['물품', '착장', '장소']
                                    .map(
                                      (k) => DropdownMenuItem(
                                        value: k,
                                        child: Text(k),
                                      ),
                                    )
                                    .toList(),
                                onChanged: (v) => setState(() => p.kind = v!),
                              ),
                              const Spacer(),
                              IconButton(
                                tooltip: '앞으로',
                                onPressed: photos.indexOf(p) == 0
                                    ? null
                                    : () => setState(() {
                                        final i = photos.indexOf(p);
                                        photos.removeAt(i);
                                        photos.insert(i - 1, p);
                                      }),
                                icon: const Icon(Icons.arrow_back),
                              ),
                              IconButton(
                                tooltip: '뒤로',
                                onPressed:
                                    photos.indexOf(p) == photos.length - 1
                                    ? null
                                    : () => setState(() {
                                        final i = photos.indexOf(p);
                                        photos.removeAt(i);
                                        photos.insert(i + 1, p);
                                      }),
                                icon: const Icon(Icons.arrow_forward),
                              ),
                              IconButton(
                                tooltip: '삭제',
                                onPressed: () =>
                                    setState(() => photos.remove(p)),
                                icon: const Icon(Icons.close),
                              ),
                            ],
                          ),
                        ],
                      ),
                  ],
                ),
              ),
            NButton('＋ 사진 추가', busy ? null : add, outlined: true),
            const Text('물품 사진 필수 · 착장·장소 선택 · 사진당 최대 2MB'),
            const SizedBox(height: 24),
            ListTile(
              title: const Text('나눔 날짜'),
              subtitle: Text('${date.year}.${date.month}.${date.day}'),
              trailing: const Icon(Icons.calendar_month),
              onTap: () async {
                final d = await showDatePicker(
                  context: c,
                  initialDate: date,
                  firstDate: DateTime(2020),
                  lastDate: DateTime(2100),
                );
                if (d != null) setState(() => date = d);
              },
            ),
            DropdownButtonFormField<String>(
              key: ValueKey(artist),
              initialValue: event,
              isExpanded: true,
              decoration: const InputDecoration(labelText: '공연 회차 (선택)'),
              items: [
                const DropdownMenuItem<String>(
                  value: null,
                  child: Text('공연 회차 선택 안 함'),
                ),
                ...widget.data.events
                    .where((e) => e['artist_name'] == artist)
                    .map(
                      (e) => DropdownMenuItem<String>(
                        value: e['id'],
                        child: Text(
                          '${e['date']} · ${e['round']}',
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ),
              ],
              onChanged: (v) => setState(() {
                event = v;
                if (v != null) {
                  venue = widget.data.events.firstWhere((e) => e['id'] == v);
                }
              }),
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: place,
              maxLength: 150,
              decoration: const InputDecoration(labelText: '나눔 장소'),
              validator: requiredText,
            ),
            NButton(lat == null ? '지도에서 위치 선택' : '지도 위치를 지정했어요 · 변경', () async {
              final p = await route<(double, double)>(
                c,
                Scaffold(
                  appBar: AppBar(title: const Text('만날 위치 선택')),
                  body: MapPicker(venue: venue, lat: lat, lng: lng),
                ),
              );
              if (p != null) {
                setState(() {
                  lat = p.$1;
                  lng = p.$2;
                });
              }
            }, outlined: true),
            Row(
              children: [
                Expanded(
                  child: ListTile(
                    title: const Text('시작 시간'),
                    subtitle: Text(start.format(c)),
                    onTap: () async {
                      final t = await showTimePicker(
                        context: c,
                        initialTime: start,
                      );
                      if (t != null) setState(() => start = t);
                    },
                  ),
                ),
                Expanded(
                  child: ListTile(
                    title: const Text('종료 시간'),
                    subtitle: Text(end.format(c)),
                    onTap: () async {
                      final t = await showTimePicker(
                        context: c,
                        initialTime: end,
                      );
                      if (t != null) setState(() => end = t);
                    },
                  ),
                ),
              ],
            ),
            Row(
              children: [
                Expanded(
                  child: TextFormField(
                    controller: total,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(labelText: '전체 수량'),
                    validator: (v) =>
                        int.tryParse(v ?? '') == null ? '수량을 입력해 주세요.' : null,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: TextFormField(
                    controller: remaining,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(labelText: '남은 수량'),
                    validator: (v) =>
                        int.tryParse(v ?? '') == null ? '수량을 입력해 주세요.' : null,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            SwitchListTile(
              title: const Text('자리 비움'),
              value: paused,
              onChanged: (v) => setState(() => paused = v),
            ),
            SwitchListTile(
              title: const Text('나눔 종료'),
              value: ended,
              onChanged: (v) => setState(() => ended = v),
            ),
            const Text('남은 수량이 0개가 되면 자동으로 종료돼요.'),
            const SizedBox(height: 24),
            NButton(busy ? '저장 중…' : '미리보기 / 등록하기', busy ? null : publish),
            const SizedBox(height: 24),
          ],
        ),
      ),
    ),
  );
}

class PostComplete extends StatelessWidget {
  const PostComplete({super.key, required this.data, required this.row});
  final NanumiData data;
  final RecordData row;
  @override
  Widget build(BuildContext c) => Scaffold(
    appBar: AppBar(
      title: const Text('등록 완료'),
      automaticallyImplyLeading: false,
    ),
    body: ListView(
      padding: const EdgeInsets.all(24),
      children: [
        Image.asset('assets/nanumi-mascot.png', height: 170),
        const Text(
          '나눔이 등록되었어요!',
          textAlign: TextAlign.center,
          style: TextStyle(fontSize: 26, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 24),
        photo(row['photo'], height: 160),
        Text(
          row['name'],
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 21, fontWeight: FontWeight.bold),
        ),
        Text(when(row['starts_at']), textAlign: TextAlign.center),
        Center(child: StatusBadge(row)),
        const SizedBox(height: 30),
        NButton(
          '등록한 나눔 보기',
          () => Navigator.of(c).pushReplacement(
            MaterialPageRoute(
              builder: (_) => DetailPage(
                data: data,
                id: row['id'],
                requireLogin: () async => true,
              ),
            ),
          ),
        ),
        const SizedBox(height: 12),
        NButton('홈으로 이동', () => Navigator.pop(c), outlined: true),
      ],
    ),
  );
}
