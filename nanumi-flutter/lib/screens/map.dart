import '../app_palette.dart';

import 'dart:async';
import 'dart:math' as math;

import 'package:geolocator/geolocator.dart' as geo;

import '../map_geometry.dart';
import '../winter_map_clusters.dart';
import '../wish_overlay.dart';

import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:material_ui/material_ui.dart';
import 'package:mapbox_maps_flutter/mapbox_maps_flutter.dart';

import '../data.dart';
import '../ui.dart';
import '../status_colors.dart';
import 'detail.dart';

Point point(double lat, double lng) => Point(coordinates: Position(lng, lat));
Future<void> koreanLabels(MapboxMap map) async {
  try {
    for (final layer in await map.getStyleLayers()) {
      if (layer?.type != 'symbol') continue;
      final field = await map.getStyleLayerProperty(layer!.id, 'text-field');
      final id = layer.id.toLowerCase();
      final type = layer.type.toString().toLowerCase();
      try {
        if (type.contains('background'))
          await map.setStyleLayerProperty(
            layer.id,
            'background-color',
            '#DEE7EE',
          );
        if (type.contains('fill') &&
            RegExp('land|park|grass|wood|residential|industrial|pitch|sand')
                .hasMatch(id))
          await map.setStyleLayerProperty(layer.id, 'fill-color', '#DEE7EE');
        if (type.contains('line') &&
            RegExp('road|path|bridge|tunnel').hasMatch(id))
          await map.setStyleLayerProperty(
            layer.id,
            'line-color',
            id.contains('casing') ? '#C4D2CC' : '#FBFBF9',
          );
      } catch (_) {}
      if (RegExp('poi|facility|building.*label').hasMatch(id)) {
        await map.setStyleLayerProperty(layer.id, 'visibility', 'visible');
        await map.setStyleLayerProperty(layer.id, 'text-size', 13.0);
        await map.setStyleLayerProperty(layer.id, 'text-color', '#01422B');
        await map.setStyleLayerProperty(layer.id, 'text-halo-color', '#FBFBF9');
        await map.setStyleLayerProperty(layer.id, 'text-halo-width', 1.5);
      }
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

Future<Uint8List> wreathImage() async {
  final recorder = ui.PictureRecorder();
  final canvas = Canvas(recorder);
  final green = Paint()..color = const Color(0xff01422b);
  canvas.drawCircle(
    const Offset(48, 44),
    29,
    Paint()..color = const Color(0xfffbfbf9),
  );
  canvas.drawCircle(
    const Offset(48, 44),
    29,
    Paint()
      ..color = const Color(0xff01422b)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 10,
  );
  for (var i = 0; i < 10; i++) {
    canvas.save();
    canvas.translate(48, 44);
    canvas.rotate(i * math.pi / 5);
    canvas.drawOval(const Rect.fromLTWH(-11, -38, 22, 16), green);
    canvas.restore();
  }
  final red = Paint()..color = const Color(0xffa3161a);
  canvas.drawOval(const Rect.fromLTWH(29, 71, 20, 12), red);
  canvas.drawOval(const Rect.fromLTWH(47, 71, 20, 12), red);
  canvas.drawCircle(const Offset(48, 77), 5, red);
  final image = await recorder.endRecording().toImage(96, 96);
  final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
  image.dispose();
  return bytes!.buffer.asUint8List();
}

Future<Uint8List> giftImage(Color color, {bool selected = false}) async {
  final rec = ui.PictureRecorder();
  final paint = Paint()..color = color;
  final c = Canvas(rec);
  if (selected) {
    const center = Offset(48, 48);
    c.drawCircle(
      center,
      42,
      Paint()..color = Color.lerp(Colors.white, color, .25)!,
    );
    c.drawCircle(
      center,
      44,
      Paint()
        ..color = Colors.white.withValues(alpha: .94)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 4,
    );
    c.drawCircle(
      center,
      41,
      Paint()
        ..color = color
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3,
    );
  }
  // Equal padding in both states keeps the gift centered at its registered coordinate.
  c.translate(16, 16);
  c.drawShadow(
    Path()..addRRect(
      RRect.fromRectAndRadius(
        const Rect.fromLTWH(6, 18, 52, 38),
        const Radius.circular(5),
      ),
    ),
    color == colorsForStatus('진행 중').marker
        ? colorsForStatus('진행 중').marker.withValues(alpha: .53)
        : const Color(0x44305c42),
    color == colorsForStatus('진행 중').marker ? 5 : 2,
    true,
  );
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
  paint.style = PaintingStyle.stroke;
  paint.strokeWidth = 4;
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
  paint.style = PaintingStyle.fill;
  paint.color = selected ? const Color(0xffa3161a) : Colors.white;
  c.drawRect(const Rect.fromLTWH(29, 18, 6, 38), paint);
  paint.style = PaintingStyle.stroke;
  paint.strokeWidth = 4;
  c.drawOval(const Rect.fromLTWH(17, 5, 16, 14), paint);
  c.drawOval(const Rect.fromLTWH(32, 5, 16, 14), paint);
  final image = await rec.endRecording().toImage(96, 96);
  final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
  image.dispose();
  return bytes!.buffer.asUint8List();
}

class MapPicker extends StatefulWidget {
  const MapPicker({
    super.key,
    required this.venue,
    this.lat,
    this.lng,
    this.onSelected,
  });
  final RecordData venue;
  final double? lat, lng;
  final void Function(double lat, double lng)? onSelected;
  @override
  State<MapPicker> createState() => _MapPickerState();
}

class _MapPickerState extends State<MapPicker> {
  MapboxMap? map;
  double? lat, lng;
  String? error;
  bool locating = false;
  late final CameraViewportState initialViewport;
  @override
  void initState() {
    super.initState();
    lat = widget.lat;
    lng = widget.lng;
    initialViewport = CameraViewportState(
      center: point(lat ?? widget.venue['lat'], lng ?? widget.venue['lng']),
      zoom: 16,
    );
  }

  Future<void> locate({bool ask = false}) async {
    if (map == null || locating) return;
    setState(() => locating = true);
    try {
      var permission = await geo.Geolocator.checkPermission();
      if (permission == geo.LocationPermission.denied && ask) {
        permission = await geo.Geolocator.requestPermission();
      }
      if (!mounted || map == null) return;
      if (permission != geo.LocationPermission.always &&
          permission != geo.LocationPermission.whileInUse) {
        if (ask) notice(context, '위치 권한을 허용하면 내 위치를 볼 수 있어요.');
        return;
      }
      await map!.location.updateSettings(
        LocationComponentSettings(enabled: true, pulsingEnabled: true),
      );
      if (ask || lat == null) {
        final position = await geo.Geolocator.getCurrentPosition(
          locationSettings: const geo.LocationSettings(
            accuracy: geo.LocationAccuracy.high,
            timeLimit: Duration(seconds: 10),
          ),
        );
        if (!mounted) return;
        await map!.setCamera(
          CameraOptions(
            center: point(position.latitude, position.longitude),
            zoom: 16,
          ),
        );
      }
    } catch (_) {
      if (mounted && ask) notice(context, '현재 위치를 확인하지 못했어요. 지도에서 직접 선택해 주세요.');
    } finally {
      if (mounted) setState(() => locating = false);
    }
  }

  @override
  Widget build(BuildContext c) => Stack(
    children: [
      MapWidget(
        styleUri: MapboxStyles.MAPBOX_STREETS,
        onStyleLoadedListener: (_) async {
          if (map != null) {
            await koreanLabels(map!);
            await locate();
          }
        },
        viewport: initialViewport,
        onMapCreated: (m) {
          setState(() => map = m);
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
        top: 12,
        right: 12,
        child: Card(
          child: IconButton(
            tooltip: '내 위치 표시',
            onPressed: locating ? null : () => locate(ask: true),
            icon: locating
                ? const SizedBox(
                    width: 20,
                    height: 20,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.my_location, color: primary),
          ),
        ),
      ),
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
                            final selectedLat = camera.center.coordinates.lat
                                .toDouble();
                            final selectedLng = camera.center.coordinates.lng
                                .toDouble();
                            if (widget.onSelected != null) {
                              widget.onSelected!(selectedLat, selectedLng);
                            } else {
                              Navigator.pop(c, (selectedLat, selectedLng));
                            }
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
    this.refreshToken = 0,
  });
  final NanumiData data;
  final Future<bool> Function() requireLogin;
  final RecordData? focus;
  final int refreshToken;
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
  final gestureSubscriptions = <StreamSubscription<dynamic>>[];
  final giftImages = <(Color, bool), Uint8List>{};
  Uint8List? winterWreathImage;
  double? clusterZoom;
  WinterMapClusters? winterClusters;
  String? clusterViewport;
  Future<void> refreshZoomClusters() async {
    if (!mounted || map == null) return;
    try {
      final camera = await map!.getCameraState();
      if (mounted &&
          (clusterZoom == null || (camera.zoom - clusterZoom!).abs() > .05)) {
        redraw();
      }
    } catch (_) {
      /* A disposed map has no camera to update. */
    }
  }

  void redraw() {
    if (!mounted) return;
    draw().catchError((_) {
      if (mounted) setState(() => error = '지도를 다시 불러와 주세요.');
    });
  }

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
  void didUpdateWidget(covariant MapPage oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.refreshToken != widget.refreshToken) load();
  }

  @override
  void dispose() {
    widget.data.removeListener(onDataChanged);
    for (final subscription in gestureSubscriptions) {
      subscription.cancel();
    }
    super.dispose();
  }

  @override
  void initState() {
    super.initState();
    radius = widget.data.mapRadius;
    closed = widget.data.mapIncludeClosed;
    wishesOnly = widget.data.uid != null && widget.data.mapWishesOnly;
    venue = widget.data.events.firstWhere(
      (e) =>
          e['id'] ==
          (widget.focus?['map_venue_id'] ??
              widget.focus?['event_id'] ??
              widget.data.mapVenueId),
      orElse: () => widget.data.events.first,
    );
    initialViewport = CameraViewportState(
      center: point(
        (venue['lat'] as num).toDouble() + 60 / 111320,
        (venue['lng'] as num).toDouble() -
            75 / (111320 * math.cos((venue['lat'] as num) * math.pi / 180)),
      ),
      zoom: 15.6,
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
      final list = await widget.data.mapFeed(eventId);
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

  Future<void> chooseRadius(int? next) async {
    if (next == null || !mounted || next == radius) return;
    setState(() {
      radius = next;
      widget.data.mapRadius = next;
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
        setState(() {
          useUserCenter = false;
          selected = [];
        });
        notice(context, e is StateError ? e : '현재 위치를 확인하지 못해 공연장 중심으로 표시해요.');
        await map?.setCamera(
          CameraOptions(center: point(venue['lat'], venue['lng'])),
        );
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
    if (!mounted || manager == null || map == null) return;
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
    clusterZoom = (await map!.getCameraState()).zoom;
    final pixels = await map!.pixelsForCoordinates(
      visible.map((r) {
        final p = storedPoint(r, venue);
        return point(p.$1, p.$2);
      }).toList(),
    );
    if (!mounted) return;
    final winter = NanumiSeasonSettings.current.value == NanumiSeason.winter;
    List<WinterMapClusterGroup>? nativeGroups;
    if (winter) {
      winterClusters ??= WinterMapClusters(map!);
      nativeGroups = await winterClusters!.groups(visible, (row) {
        final position = storedPoint(row, venue);
        return point(position.$1, position.$2);
      }, clusterZoom!);
      if (!mounted || nativeGroups == null) return;
    }
    final groups = winter
        ? nativeGroups!.map((group) => group.rows).toList()
        : clusterScreenPoints(pixels.map((p) => (p.x, p.y)).toList())
              .map((indices) => indices.map((i) => visible[i]).toList())
              .toList();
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
    groups.sort(
      (a, b) => (a.any((r) => selected.any((v) => v['id'] == r['id'])) ? 1 : 0)
          .compareTo(
            b.any((r) => selected.any((v) => v['id'] == r['id'])) ? 1 : 0,
          ),
    );
    for (final group in groups) {
      final p = storedPoint(group.first, venue), state = stateOf(group.first);
      final color = state == '진행 중'
          ? const Color(0xff01422b)
          : state == '종료'
          ? const Color(0xff9cadb8)
          : colorsForStatus(state).marker;
      final isSelected =
          group.length == 1 &&
          group.any((r) => selected.any((v) => v['id'] == r['id']));
      final image = giftImages[(color, isSelected)] ??= await giftImage(
        color,
        selected: isSelected,
      );
      final annotation = await manager!.create(
        PointAnnotationOptions(
          geometry: winter
              ? nativeGroups!
                    .firstWhere((item) => identical(item.rows, group))
                    .geometry
              : point(p.$1, p.$2),
          image: winter && group.length > 1
              ? (winterWreathImage ??= await wreathImage())
              : image,
          iconSize: winter && group.length > 1
              ? .65
              : isSelected
              ? (state == '진행 중' ? 0.82 : 0.72)
              : (state == '진행 중' ? 0.69 : 0.6),
          iconOpacity: winter && group.length > 1
              ? 1
              : state == '종료'
              ? .55
              : 1,
          textField: group.length > 1 ? '${group.length}' : null,
          textOffset: winter && group.length > 1
              ? const [0, -.15]
              : const [1.1, -1.1],
          textSize: 12,
          symbolSortKey: isSelected ? 10 : 1,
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
                    widget.data.mapVenueId = v;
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
                  if (next && widget.data.uid == null) {
                    widget.data.pendingDestination = 'map-wishes';
                  }
                  if (next && !await widget.requireLogin()) return;
                  if (!mounted) return;
                  setState(() {
                    wishesOnly = next;
                    widget.data.mapWishesOnly = next;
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
            Container(
              width: 128,
              height: 42,
              padding: const EdgeInsets.symmetric(horizontal: 12),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: NanumiPalette.border),
              ),
              child: DropdownButtonHideUnderline(
                child: DropdownButton<int>(
                  value: radius,
                  isExpanded: true,
                  menuWidth: 128,
                  borderRadius: BorderRadius.circular(10),
                  style: const TextStyle(fontSize: 14, color: primary),
                  items: [
                    for (final n in [100, 300, 500, 1000])
                      DropdownMenuItem(
                        value: n,
                        child: Text('반경 ${n == 1000 ? '1km' : '${n}m'}'),
                      ),
                  ],
                  onChanged: chooseRadius,
                ),
              ),
            ),
            Checkbox(
              value: closed,
              onChanged: (v) {
                setState(() => closed = v!);
                widget.data.mapIncludeClosed = closed;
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
              onMapIdleListener: (_) => refreshZoomClusters(),
              onSourceDataLoadedListener: (event) {
                if (event.id == WinterMapClusters.sourceId &&
                    event.loaded == true &&
                    winterClusters?.awaitingSource == true) {
                  winterClusters!.awaitingSource = false;
                  redraw();
                }
              },
              onStyleLoadedListener: (_) {
                if (map != null) koreanLabels(map!);
              },
              viewport: initialViewport,
              onMapCreated: (m) async {
                map = m;
                await m.scaleBar.updateSettings(
                  ScaleBarSettings(enabled: false),
                );
                radiusManager = await m.annotations
                    .createPolygonAnnotationManager();
                manager = await m.annotations.createPointAnnotationManager();
                await manager!.setIconAllowOverlap(true);
                await manager!.setIconIgnorePlacement(true);
                manager!.tapEvents(
                  onTap: (a) {
                    if (mounted) {
                      setState(() => selected = markerRows[a.id] ?? []);
                      draw();
                    }
                  },
                );
                gestureSubscriptions.add(
                  m.gestures.pan.gestureEvents.listen((_) {
                    if (mounted && selected.isNotEmpty) {
                      setState(() => selected = []);
                      draw();
                    }
                  }),
                );
                gestureSubscriptions.add(
                  m.gestures.zoom.gestureEvents.listen((_) {
                    if (mounted && selected.isNotEmpty) {
                      setState(() => selected = []);
                      draw();
                    }
                  }),
                );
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
                                          row['nickname'] ?? '나눔하는 팬',
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(fontSize: 11),
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                              Align(
                                alignment: Alignment.centerLeft,
                                child: Text(
                                  row['place'] ?? '',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: primary,
                                  ),
                                ),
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
                                      if (widget.data.uid == null) {
                                        widget.data.pendingDestination = 'map';
                                        widget.data.pendingWish = row['id'];
                                      }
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
      Padding(
        padding: EdgeInsets.all(8),
        child: Wrap(
          spacing: 12,
          runSpacing: 4,
          children: [
            for (final item in giveawayStatusColors.entries)
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Opacity(
                    opacity: item.key == '종료' ? .55 : 1,
                    child: Icon(
                      Icons.circle,
                      size: 10,
                      color: item.value.marker,
                    ),
                  ),
                  const SizedBox(width: 4),
                  Text(
                    item.key,
                    style: const TextStyle(fontSize: 12, color: primary),
                  ),
                ],
              ),
          ],
        ),
      ),
    ],
  );
}
