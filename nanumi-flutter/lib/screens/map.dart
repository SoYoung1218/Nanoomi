import 'dart:math';

import 'package:geolocator/geolocator.dart' as geo;

import '../map_geometry.dart';

import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:material_ui/material_ui.dart';
import 'package:mapbox_maps_flutter/mapbox_maps_flutter.dart';

import '../data.dart';
import '../ui.dart';
import 'detail.dart';

Point point(double lat, double lng) => Point(coordinates: Position(lng, lat));
Future<void> koreanLabels(MapboxMap map) async {
  try {
    for (final layer in await map.getStyleLayers()) {
      if (layer?.type != 'symbol') continue;
      final field = await map.getStyleLayerProperty(layer!.id, 'text-field');
      if (field.value.toString().contains('name')) {
        await map.setStyleLayerProperty(layer.id, 'text-field', [
          'coalesce',
          ['get', 'name_ko'],
          ['get', 'name:ko'],
          ['get', 'name'],
        ]);
      }
    }
  } catch (_) {
    /* Keep labels intact if a style has no translated name layers. */
  }
}

Future<Uint8List> giftImage(Color color) async {
  final rec = ui.PictureRecorder();
  final paint = Paint()..color = color;
  final c = Canvas(rec);
  c.drawRRect(
    RRect.fromRectAndRadius(
      const Rect.fromLTWH(10, 24, 44, 32),
      const Radius.circular(5),
    ),
    paint,
  );
  c.drawRRect(
    RRect.fromRectAndRadius(
      const Rect.fromLTWH(6, 18, 52, 12),
      const Radius.circular(3),
    ),
    paint,
  );
  paint.color = Colors.white;
  c.drawRect(const Rect.fromLTWH(29, 18, 6, 38), paint);
  paint.style = PaintingStyle.stroke;
  paint.strokeWidth = 4;
  c.drawOval(const Rect.fromLTWH(17, 5, 16, 14), paint);
  c.drawOval(const Rect.fromLTWH(32, 5, 16, 14), paint);
  final image = await rec.endRecording().toImage(64, 64);
  final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
  image.dispose();
  return bytes!.buffer.asUint8List();
}

class MapPicker extends StatefulWidget {
  const MapPicker({super.key, required this.venue, this.lat, this.lng});
  final RecordData venue;
  final double? lat, lng;
  @override
  State<MapPicker> createState() => _MapPickerState();
}

class _MapPickerState extends State<MapPicker> {
  MapboxMap? map;
  double? lat, lng;
  String? error;
  @override
  void initState() {
    super.initState();
    lat = widget.lat;
    lng = widget.lng;
  }

  @override
  Widget build(BuildContext c) => Stack(
    children: [
      MapWidget(
        styleUri: MapboxStyles.MAPBOX_STREETS,
        onStyleLoadedListener: (_) {
          if (map != null) koreanLabels(map!);
        },
        viewport: CameraViewportState(
          center: point(lat ?? widget.venue['lat'], lng ?? widget.venue['lng']),
          zoom: 16,
        ),
        onMapCreated: (m) {
          map = m;
          m.addInteraction(
            TapInteraction.onMap((ctx) {
              m.setCamera(CameraOptions(center: ctx.point));
              setState(() {
                lat = ctx.point.coordinates.lat.toDouble();
                lng = ctx.point.coordinates.lng.toDouble();
              });
            }),
          );
        },
        onMapLoadErrorListener: (e) {
          if (mounted) setState(() => error = e.message);
        },
      ),
      const Center(child: Icon(Icons.location_on, color: primary, size: 40)),
      Positioned(
        left: 20,
        right: 20,
        bottom: 28,
        child: Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Text('지도를 움직여 만날 위치를 가운데에 맞춰 주세요.'),
                if (error != null)
                  const Text(
                    '지도를 불러오지 못했어요. 연결을 확인해 주세요.',
                    style: TextStyle(color: Colors.red),
                  ),
                NButton(
                  '이 위치로 선택',
                  map == null
                      ? null
                      : () async {
                          final camera = await map!.getCameraState();
                          if (c.mounted) {
                            Navigator.pop(c, (
                              camera.center.coordinates.lat.toDouble(),
                              camera.center.coordinates.lng.toDouble(),
                            ));
                          }
                        },
                ),
              ],
            ),
          ),
        ),
      ),
    ],
  );
}

class MapPage extends StatefulWidget {
  const MapPage({
    super.key,
    required this.data,
    required this.requireLogin,
    this.focus,
  });
  final NanumiData data;
  final Future<bool> Function() requireLogin;
  final RecordData? focus;
  @override
  State<MapPage> createState() => _MapPageState();
}

class _MapPageState extends State<MapPage> {
  MapboxMap? map;
  PointAnnotationManager? manager;
  PolygonAnnotationManager? radiusManager;
  late final CameraViewportState initialViewport;
  (double, double)? userPosition;
  bool useUserCenter = false,
      locating = false,
      drawing = false,
      drawQueued = false;
  (double, double) get searchCenter => useUserCenter && userPosition != null
      ? userPosition!
      : ((venue['lat'] as num).toDouble(), (venue['lng'] as num).toDouble());
  late RecordData venue;
  List<RecordData> rows = [], selected = [];
  int radius = 500;
  bool busy = false, closed = true, wishesOnly = false;
  String? error;
  final markerRows = <String, List<RecordData>>{};
  bool pendingReload = false;
  void onDataChanged() {
    if (!mounted) return;
    if (widget.data.lastChange == 'giveaways') {
      load();
    } else {
      draw().catchError((_) {
        if (mounted) setState(() => error = '지도를 다시 불러와 주세요.');
      });
    }
  }

  @override
  void dispose() {
    widget.data.removeListener(onDataChanged);
    super.dispose();
  }

  @override
  void initState() {
    super.initState();
    venue = widget.data.events.firstWhere(
      (e) =>
          e['id'] ==
          (widget.focus?['map_venue_id'] ?? widget.focus?['event_id']),
      orElse: () => widget.data.events.first,
    );
    initialViewport = CameraViewportState(
      center: point(venue['lat'], venue['lng']),
      zoom: 16,
    );
    widget.data.addListener(onDataChanged);
    load();
  }

  Future<void> load() async {
    if (busy) {
      pendingReload = true;
      return;
    }
    final eventId = venue['id'];
    setState(() => busy = true);
    try {
      final list = await widget.data.client
          .from('nanumi_giveaway_feed')
          .select()
          .or(
            'event_id.eq.$eventId,and(event_id.is.null,map_venue_id.eq.$eventId)',
          );
      if (!mounted) return;
      if (eventId != venue['id']) {
        pendingReload = true;
        return;
      }
      setState(() {
        rows = List<RecordData>.from(list);
        error = null;
        if (widget.focus != null) {
          selected = rows.where((r) => r['id'] == widget.focus!['id']).toList();
        }
      });
      await draw();
    } catch (_) {
      if (mounted) setState(() => error = '정보를 불러오지 못했어요. 다시 시도해 주세요.');
    } finally {
      if (mounted) {
        setState(() => busy = false);
        if (pendingReload) {
          pendingReload = false;
          load();
        }
      }
    }
  }

  Future<void> chooseRadius() async {
    final next = await showModalBottomSheet<int>(
      context: context,
      showDragHandle: true,
      builder: (c) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Padding(
              padding: EdgeInsets.all(16),
              child: Text(
                '검색 반경 선택',
                style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
              ),
            ),
            for (final n in [100, 300, 500, 1000])
              ListTile(
                title: Text(n == 1000 ? '1km' : '${n}m'),
                subtitle: Text(
                  {
                    100: '공연장 바로 근처',
                    300: '공연장 주변',
                    500: '기본 검색 반경',
                    1000: '넓은 범위 탐색',
                  }[n]!,
                ),
                trailing: radius == n
                    ? const Icon(Icons.check_circle, color: primary)
                    : null,
                onTap: () => Navigator.pop(c, n),
              ),
          ],
        ),
      ),
    );
    if (next == null || !mounted) return;
    setState(() {
      radius = next;
      selected = [];
    });
    await draw();
  }

  Future<void> locateUser() async {
    final consent = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('현재 위치를 사용할까요?'),
        content: const Text(
          '현재 위치를 중심으로 반경 안의 나눔을 찾아요. 허용하지 않아도 공연장 중심으로 이용할 수 있어요.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(c, false),
            child: const Text('허용 안 함'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(c, true),
            child: const Text('허용'),
          ),
        ],
      ),
    );
    if (consent != true || !mounted) return;
    final eventId = venue['id'];
    setState(() => locating = true);
    try {
      if (!await geo.Geolocator.isLocationServiceEnabled()) {
        throw StateError('기기의 위치 서비스를 켜 주세요.');
      }
      var permission = await geo.Geolocator.checkPermission();
      if (permission == geo.LocationPermission.denied) {
        permission = await geo.Geolocator.requestPermission();
      }
      if (permission == geo.LocationPermission.denied ||
          permission == geo.LocationPermission.deniedForever) {
        throw StateError('위치 권한이 없어 공연장 중심으로 표시해요.');
      }
      final position = await geo.Geolocator.getCurrentPosition(
        locationSettings: const geo.LocationSettings(
          accuracy: geo.LocationAccuracy.high,
          timeLimit: Duration(seconds: 8),
        ),
      );
      if (!mounted || eventId != venue['id']) return;
      setState(() {
        userPosition = (position.latitude, position.longitude);
        useUserCenter = true;
        selected = [];
      });
      await map?.setCamera(
        CameraOptions(
          center: point(position.latitude, position.longitude),
          zoom: 16,
        ),
      );
      await draw();
    } catch (e) {
      if (mounted) {
        setState(() => useUserCenter = false);
        notice(context, e is StateError ? e : '현재 위치를 확인하지 못해 공연장 중심으로 표시해요.');
        await draw();
      }
    } finally {
      if (mounted) setState(() => locating = false);
    }
  }

  Future<void> draw() async {
    if (drawing) {
      drawQueued = true;
      return;
    }
    drawing = true;
    try {
      await drawMarkers();
    } finally {
      drawing = false;
      if (drawQueued && mounted) {
        drawQueued = false;
        await draw();
      }
    }
  }

  Future<void> drawMarkers() async {
    if (manager == null) return;
    final center = searchCenter;
    if (radiusManager != null) {
      await radiusManager!.deleteAll();
      await radiusManager!.create(
        PolygonAnnotationOptions(
          geometry: Polygon(
            coordinates: [
              radiusRing(
                center.$1,
                center.$2,
                radius,
              ).map((p) => Position(p[0], p[1])).toList(),
            ],
          ),
          fillColor: primary.toARGB32(),
          fillOpacity: .12,
          fillOutlineColor: primary.toARGB32(),
        ),
      );
    }
    await manager!.deleteAll();
    markerRows.clear();
    await manager!.create(
      PointAnnotationOptions(
        geometry: point(venue['lat'], venue['lng']),
        textField: venue['venue'],
        textSize: 13,
        textColor: primary.toARGB32(),
        textHaloColor: Colors.white.toARGB32(),
        textHaloWidth: 2,
      ),
    );
    if (userPosition != null) {
      await manager!.create(
        PointAnnotationOptions(
          geometry: point(userPosition!.$1, userPosition!.$2),
          textField: '● 내 위치',
          textSize: 12,
          textColor: const Color(0xff2879bd).toARGB32(),
          textHaloColor: Colors.white.toARGB32(),
          textHaloWidth: 2,
        ),
      );
    }
    final visible = rows.where((r) {
      final p = storedPoint(r, venue);
      return (closed || stateOf(r) != '종료') &&
          (!wishesOnly || widget.data.wishes.contains(r['id'])) &&
          distanceMeters(center.$1, center.$2, p.$1, p.$2) <= radius;
    }).toList();
    final available = visible.map((r) => r['id']).toSet();
    final nextSelected = selected
        .where((r) => available.contains(r['id']))
        .map((r) => visible.firstWhere((v) => v['id'] == r['id']))
        .toList();
    if (mounted) setState(() => selected = nextSelected);
    final groups = <List<RecordData>>[];
    for (final r in visible) {
      final group = groups
          .where(
            (g) =>
                sqrt(
                  pow((g.first['x'] as num) - (r['x'] as num), 2) +
                      pow((g.first['y'] as num) - (r['y'] as num), 2),
                ) <
                35,
          )
          .firstOrNull;
      if (group == null) {
        groups.add([r]);
      } else {
        group.add(r);
      }
    }
    groups.sort(
      (a, b) => (a.any((r) => selected.any((v) => v['id'] == r['id'])) ? 1 : 0)
          .compareTo(
            b.any((r) => selected.any((v) => v['id'] == r['id'])) ? 1 : 0,
          ),
    );
    for (final group in groups) {
      final p = storedPoint(group.first, venue), state = stateOf(group.first);
      final image = await giftImage(
        state == '종료'
            ? Colors.grey
            : state == '자리 비움'
            ? const Color(0xffe8bc8e)
            : state == '예정'
            ? const Color(0xffaddbbd)
            : primary,
      );
      final annotation = await manager!.create(
        PointAnnotationOptions(
          geometry: point(p.$1, p.$2),
          image: image,
          iconSize: group.any((r) => selected.any((v) => v['id'] == r['id']))
              ? 0.72
              : 0.6,
          textField: group.length > 1 ? '${group.length}' : null,
          textOffset: const [1.1, -1.1],
          textSize: 12,
        ),
      );
      markerRows[annotation.id] = group;
    }
  }

  @override
  Widget build(BuildContext c) => Column(
    children: [
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14),
        child: Row(
          children: [
            Expanded(
              child: DropdownButton<String>(
                value: venue['id'],
                isExpanded: true,
                items: widget.data.events
                    .map(
                      (e) => DropdownMenuItem<String>(
                        value: e['id'],
                        child: Text(
                          '${e['venue']} · ${e['round']}',
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    )
                    .toList(),
                onChanged: (v) {
                  if (v == null) return;
                  setState(() {
                    venue = widget.data.events.firstWhere((e) => e['id'] == v);
                    selected = [];
                    useUserCenter = false;
                  });
                  map?.setCamera(
                    CameraOptions(
                      center: point(venue['lat'], venue['lng']),
                      zoom: 16,
                    ),
                  );
                  load();
                },
              ),
            ),
            IconButton(
              tooltip: '지도 전체 새로고침',
              onPressed: busy ? null : load,
              icon: const Icon(Icons.refresh, color: primary),
            ),
          ],
        ),
      ),
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
        child: Row(
          children: [
            Expanded(
              child: SegmentedButton<bool>(
                style: ButtonStyle(
                  backgroundColor: WidgetStateProperty.resolveWith(
                    (states) => states.contains(WidgetState.selected)
                        ? primary
                        : Colors.white,
                  ),
                  foregroundColor: WidgetStateProperty.resolveWith(
                    (states) => states.contains(WidgetState.selected)
                        ? Colors.white
                        : primary,
                  ),
                ),
                segments: const [
                  ButtonSegment(value: false, label: Text('전체 목록')),
                  ButtonSegment(value: true, label: Text('찜한 목록')),
                ],
                selected: {wishesOnly},
                showSelectedIcon: false,
                onSelectionChanged: (v) async {
                  final next = v.first;
                  if (next && !await widget.requireLogin()) return;
                  if (!mounted) return;
                  setState(() {
                    wishesOnly = next;
                    selected = [];
                  });
                  await draw();
                },
              ),
            ),
          ],
        ),
      ),
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14),
        child: Wrap(
          spacing: 8,
          runSpacing: 4,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            OutlinedButton.icon(
              onPressed: chooseRadius,
              icon: const Icon(Icons.expand_more, size: 18),
              label: Text('반경 ${radius == 1000 ? '1km' : '${radius}m'}'),
            ),
            Checkbox(
              value: closed,
              onChanged: (v) {
                setState(() => closed = v!);
                draw();
              },
            ),
            const Text('종료 포함', style: TextStyle(fontSize: 11)),
          ],
        ),
      ),
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14),
        child: Row(
          children: [
            ChoiceChip(
              label: const Text('공연장 중심'),
              selected: !useUserCenter,
              onSelected: (_) {
                setState(() {
                  useUserCenter = false;
                  selected = [];
                });
                map?.setCamera(
                  CameraOptions(center: point(venue['lat'], venue['lng'])),
                );
                draw();
              },
            ),
            const SizedBox(width: 8),
            ChoiceChip(
              label: Text(locating ? '위치 확인 중…' : '현재 위치 중심'),
              selected: useUserCenter,
              onSelected: locating
                  ? null
                  : (_) async {
                      if (userPosition == null) {
                        await locateUser();
                      } else {
                        setState(() {
                          useUserCenter = true;
                          selected = [];
                        });
                        map?.setCamera(
                          CameraOptions(
                            center: point(userPosition!.$1, userPosition!.$2),
                          ),
                        );
                        await draw();
                      }
                    },
            ),
          ],
        ),
      ),
      if (error != null)
        Text(error!, style: const TextStyle(color: Colors.red)),
      Expanded(
        child: Stack(
          children: [
            MapWidget(
              styleUri: MapboxStyles.MAPBOX_STREETS,
              onStyleLoadedListener: (_) {
                if (map != null) koreanLabels(map!);
              },
              viewport: initialViewport,
              onMapCreated: (m) async {
                map = m;
                radiusManager = await m.annotations
                    .createPolygonAnnotationManager();
                manager = await m.annotations.createPointAnnotationManager();
                manager!.tapEvents(
                  onTap: (a) {
                    if (mounted) {
                      setState(() => selected = markerRows[a.id] ?? []);
                      draw();
                    }
                  },
                );
                m.gestures.pan.gestureEvents.listen((_) {
                  if (mounted && selected.isNotEmpty) {
                    setState(() => selected = []);
                    draw();
                  }
                });
                m.gestures.zoom.gestureEvents.listen((_) {
                  if (mounted && selected.isNotEmpty) {
                    setState(() => selected = []);
                    draw();
                  }
                });
                await draw();
              },
              onMapLoadErrorListener: (e) {
                if (mounted) {
                  setState(() => error = '지도를 불러오지 못했어요. 토큰과 연결을 확인해 주세요.');
                }
              },
            ),
            Positioned(
              right: 12,
              top: 12,
              child: Column(
                children: [
                  for (final amount in [1.0, -1.0])
                    Card(
                      child: IconButton(
                        tooltip: amount > 0 ? '지도 확대' : '지도 축소',
                        onPressed: () async {
                          if (map == null) return;
                          final camera = await map!.getCameraState();
                          await map!.setCamera(
                            CameraOptions(
                              zoom: (camera.zoom + amount).clamp(2, 22),
                            ),
                          );
                        },
                        icon: Icon(amount > 0 ? Icons.add : Icons.remove),
                      ),
                    ),
                  Card(
                    child: IconButton(
                      tooltip: '공연장 위치로',
                      onPressed: () => map?.setCamera(
                        CameraOptions(
                          center: point(venue['lat'], venue['lng']),
                          zoom: 16,
                        ),
                      ),
                      icon: const Icon(Icons.my_location),
                    ),
                  ),
                ],
              ),
            ),
            if (selected.isNotEmpty)
              Positioned(
                left: 12,
                right: 12,
                bottom: 36,
                child: SizedBox(
                  height: 210,
                  child: Card(
                    child: ListView(
                      padding: const EdgeInsets.all(10),
                      children: [
                        for (final row in selected)
                          Column(
                            children: [
                              Row(
                                children: [
                                  photo(row['photo'], width: 52, height: 52),
                                  const SizedBox(width: 10),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        StatusBadge(row),
                                        Text(
                                          row['name'],
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(
                                            fontWeight: FontWeight.bold,
                                          ),
                                        ),
                                        Text(
                                          ' · ',
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(fontSize: 11),
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                              Text(
                                '${when(row['starts_at'])} – ${when(row['ends_at'])}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 11,
                                  color: Colors.grey,
                                ),
                              ),
                              Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  IconButton(
                                    tooltip: '나눔 정보 닫기',
                                    onPressed: () {
                                      setState(() => selected = []);
                                      draw();
                                    },
                                    icon: const Icon(Icons.close, size: 18),
                                  ),
                                  IconButton(
                                    tooltip:
                                        widget.data.wishes.contains(row['id'])
                                        ? '찜 해제'
                                        : '찜하기',
                                    onPressed: () async {
                                      if (!await widget.requireLogin()) return;
                                      try {
                                        await widget.data.wish(row['id']);
                                      } catch (_) {
                                        if (mounted) {
                                          notice(context, '찜을 저장하지 못했어요.');
                                        }
                                      }
                                    },
                                    icon: Icon(
                                      widget.data.wishes.contains(row['id'])
                                          ? Icons.favorite
                                          : Icons.favorite_border,
                                      color: primary,
                                      size: 22,
                                    ),
                                  ),
                                ],
                              ),
                              Align(
                                alignment: Alignment.centerLeft,
                                child: Text(
                                  '남은 수량 ${row['remaining']}개',
                                  style: const TextStyle(
                                    color: primary,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ),
                              SizedBox(
                                height: 36,
                                width: double.infinity,
                                child: FilledButton(
                                  onPressed: () async {
                                    await route(
                                      c,
                                      DetailPage(
                                        data: widget.data,
                                        id: row['id'],
                                        requireLogin: widget.requireLogin,
                                      ),
                                    );
                                    load();
                                  },
                                  child: const Text('상세 보기 →'),
                                ),
                              ),
                              const SizedBox(height: 12),
                            ],
                          ),
                      ],
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
      const Padding(
        padding: EdgeInsets.all(8),
        child: Text(
          '● 진행 중    ● 자리 비움    ● 예정    ● 종료',
          style: TextStyle(fontSize: 12, color: primary),
        ),
      ),
    ],
  );
}
