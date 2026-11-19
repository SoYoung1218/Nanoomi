import 'dart:typed_data';
import 'dart:convert';

import 'package:material_ui/material_ui.dart';
import 'package:image_picker/image_picker.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../data.dart';
import '../ui.dart';
import '../status_colors.dart';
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
  bool draftBusy = false;
  String? draftStatus;
  String get draftKey =>
      'nanumi_post_draft:${widget.data.uid}:${widget.original?['id'] ?? 'new'}';

  Future<void> saveTemporary() async {
    if (busy || draftBusy || widget.data.uid == null) return;
    final savedKey = draftKey;
    setState(() => draftBusy = true);
    try {
      final snapshot = jsonEncode({
        'name': name.text,
        'description': description.text,
        'place': place.text,
        'total': total.text,
        'remaining': remaining.text,
        'artist': artist,
        'event': event,
        'venue': venue['id'],
        'lat': lat,
        'lng': lng,
        'date': date.toIso8601String(),
        'start': [start.hour, start.minute],
        'end': [end.hour, end.minute],
        'paused': paused,
        'ended': ended,
        'photos': photos
            .map(
              (p) => {
                'kind': p.kind,
                'url': p.url,
                'name': p.name,
                'bytes': p.bytes == null ? null : base64Encode(p.bytes!),
              },
            )
            .toList(),
      });
      final prefs = await SharedPreferences.getInstance();
      if (!await prefs.setString(savedKey, snapshot)) {
        throw StateError('임시저장 실패');
      }
      if (mounted) {
        setState(() => draftStatus = '이 기기에 임시저장했어요.');
        notice(context, draftStatus!);
      }
    } catch (_) {
      if (mounted) notice(context, '임시저장하지 못했어요. 저장 공간을 확인해 주세요.');
    } finally {
      if (mounted) setState(() => draftBusy = false);
    }
  }

  Future<void> loadTemporary() async {
    if (busy || draftBusy || widget.data.uid == null) return;
    final savedKey = draftKey;
    setState(() => draftBusy = true);
    try {
      final prefs = await SharedPreferences.getInstance();
      final saved = prefs.getString(savedKey);
      if (!mounted || savedKey != draftKey) return;
      if (saved == null) {
        notice(context, '저장된 작성 내용이 없어요.');
        return;
      }
      final d = jsonDecode(saved) as Map<String, dynamic>;
      final yes = await showDialog<bool>(
        context: context,
        builder: (c) => AlertDialog(
          title: const Text('임시저장을 불러올까요?'),
          content: const Text('현재 작성 중인 내용 대신 저장한 내용을 불러와요.'),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(c, false),
              child: const Text('계속 작성'),
            ),
            TextButton(
              onPressed: () => Navigator.pop(c, true),
              child: const Text('불러오기'),
            ),
          ],
        ),
      );
      if (!mounted || yes != true || savedKey != draftKey) return;
      setState(() {
        name.text = d['name'];
        description.text = d['description'];
        place.text = d['place'];
        total.text = d['total'];
        remaining.text = d['remaining'];
        artist = d['artist'];
        event = d['event'];
        venue = widget.data.events.firstWhere(
          (e) => e['id'] == d['venue'],
          orElse: () => venue,
        );
        lat = (d['lat'] as num?)?.toDouble();
        lng = (d['lng'] as num?)?.toDouble();
        date = DateTime.parse(d['date']);
        start = TimeOfDay(hour: d['start'][0], minute: d['start'][1]);
        end = TimeOfDay(hour: d['end'][0], minute: d['end'][1]);
        paused = d['paused'];
        ended = d['ended'];
        photos = (d['photos'] as List)
            .map(
              (p) => DraftPhoto(
                kind: p['kind'],
                url: p['url'],
                name: p['name'],
                bytes: p['bytes'] == null ? null : base64Decode(p['bytes']),
              ),
            )
            .toList();
        draftStatus = '저장한 작성 내용을 불러왔어요.';
      });
    } catch (_) {
      if (mounted) notice(context, '임시저장을 불러오지 못했어요. 다시 시도해 주세요.');
    } finally {
      if (mounted) setState(() => draftBusy = false);
    }
  }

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
    if (photos.isEmpty) {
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
              StatusBadge({
                'starts_at': at(start).toIso8601String(),
                'ends_at': at(end).toIso8601String(),
                'remaining': int.tryParse(remaining.text) ?? 0,
                'paused': paused,
                'ended': ended,
              }),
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
      for (final p in photos) {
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
        gallery.add({'kind': p.kind, 'url': url});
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
      try {
        final prefs = await SharedPreferences.getInstance();
        await prefs.remove(draftKey);
      } catch (_) {
        /* The post is already saved; do not retry publishing. */
      }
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
        titleSpacing: 0,
        title: FittedBox(
          fit: BoxFit.scaleDown,
          child: Text(
            widget.original == null ? '새 나눔 작성' : '나눔 수정',
            style: const TextStyle(fontSize: 18),
          ),
        ),
        actions: [
          TextButton(
            style: TextButton.styleFrom(
              padding: const EdgeInsets.symmetric(horizontal: 6),
              minimumSize: const Size(0, 44),
              textStyle: const TextStyle(fontSize: 11),
            ),
            onPressed: busy || draftBusy ? null : loadTemporary,
            child: const Text('임시저장 불러오기'),
          ),
          TextButton(
            style: TextButton.styleFrom(
              padding: const EdgeInsets.symmetric(horizontal: 6),
              minimumSize: const Size(0, 44),
              textStyle: const TextStyle(fontSize: 11),
            ),
            onPressed: busy || draftBusy ? null : saveTemporary,
            child: Text(draftBusy ? '저장 중…' : '임시저장'),
          ),
        ],
      ),
      body: Form(
        key: form,
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            Text(
              draftStatus ?? '임시저장은 이 기기에만 보관돼요.',
              style: const TextStyle(fontSize: 12, color: Colors.grey),
            ),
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
                height: 174,
                child: ReorderableListView.builder(
                  scrollDirection: Axis.horizontal,
                  buildDefaultDragHandles: false,
                  itemCount: photos.length,
                  onReorderItem: (from, to) {
                    if (busy || draftBusy) return;
                    setState(() {
                      photos.insert(to, photos.removeAt(from));
                    });
                  },
                  itemBuilder: (c, i) {
                    final p = photos[i];
                    return Padding(
                      key: ObjectKey(p),
                      padding: const EdgeInsets.only(right: 10),
                      child: SizedBox(
                        width: 116,
                        child: Column(
                          children: [
                            ReorderableDelayedDragStartListener(
                              index: i,
                              enabled: !busy && !draftBusy,
                              child: Stack(
                                children: [
                                  ClipRRect(
                                    borderRadius: BorderRadius.circular(12),
                                    child: SizedBox(
                                      width: 116,
                                      height: 116,
                                      child: p.bytes != null
                                          ? Image.memory(
                                              p.bytes!,
                                              fit: BoxFit.contain,
                                            )
                                          : photo(p.url),
                                    ),
                                  ),
                                  Positioned(
                                    top: 4,
                                    left: 4,
                                    child: DecoratedBox(
                                      decoration: BoxDecoration(
                                        color: primary,
                                        borderRadius: BorderRadius.circular(12),
                                      ),
                                      child: Padding(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 7,
                                          vertical: 3,
                                        ),
                                        child: Text(
                                          i == 0 ? '대표 사진' : (i + 1).toString(),
                                          style: const TextStyle(
                                            color: Colors.white,
                                            fontSize: 10,
                                          ),
                                        ),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            TextButton(
                              onPressed: busy || draftBusy
                                  ? null
                                  : () => setState(() => photos.removeAt(i)),
                              child: const Text('삭제'),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
              ),
            NButton('＋ 사진 추가', busy || draftBusy ? null : add, outlined: true),
            const Text(
              '물품 사진을 먼저 올리고, 착장·장소 사진도 함께 추가해 주세요. 첫 사진이 대표 사진이에요. 길게 눌러 순서를 바꿀 수 있어요. 최대 10장 · 사진당 2MB',
              style: TextStyle(fontSize: 12),
            ),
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
                  lat = null;
                  lng = null;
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
            const Text(
              '나눔 위치 지정',
              style: TextStyle(fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            SizedBox(
              height: 320,
              child: ClipRRect(
                borderRadius: BorderRadius.circular(16),
                child: MapPicker(
                  key: ValueKey('${venue['id']}:$lat:$lng'),
                  venue: venue,
                  lat: lat,
                  lng: lng,
                  onSelected: (selectedLat, selectedLng) {
                    setState(() {
                      lat = selectedLat;
                      lng = selectedLng;
                    });
                    notice(c, '나눔 위치를 지정했어요.');
                  },
                ),
              ),
            ),
            NButton(
              lat == null ? '지도 크게 열기' : '지도 위치를 지정했어요 · 크게 열기',
              () async {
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
              },
              outlined: true,
            ),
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
              activeThumbColor: colorsForStatus('자리 비움').foreground,
              activeTrackColor: colorsForStatus('자리 비움').background,
              value: paused,
              onChanged: (v) => setState(() => paused = v),
            ),
            SwitchListTile(
              title: const Text('나눔 종료'),
              activeThumbColor: colorsForStatus('종료').foreground,
              activeTrackColor: colorsForStatus('종료').background,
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
