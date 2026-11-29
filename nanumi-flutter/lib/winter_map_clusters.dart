import 'dart:convert';

import 'package:mapbox_maps_flutter/mapbox_maps_flutter.dart';

import 'data.dart';

class WinterMapClusterGroup {
  WinterMapClusterGroup(this.rows, this.geometry);
  final List<RecordData> rows;
  final Point geometry;
}

/// Mapbox clusters through integer zoom 13; zoom 14 and above is individual.
class WinterMapClusters {
  WinterMapClusters(this.map);
  static const sourceId = 'nanumi-winter-giveaways';
  static const clusterMaxZoom = 13.0;
  static const clusterRadius = 24.0;
  static const clusterMinPoints = 3.0;
  final MapboxMap map;
  String? _signature;
  bool awaitingSource = false;

  Future<List<WinterMapClusterGroup>?> groups(
    List<RecordData> rows,
    Point Function(RecordData) coordinate,
    double zoom,
  ) async {
    if (zoom >= 14) {
      return rows
          .map((row) => WinterMapClusterGroup([row], coordinate(row)))
          .toList();
    }
    final data = jsonEncode({
      'type': 'FeatureCollection',
      'features': rows
          .map(
            (row) => {
              'type': 'Feature',
              'id': row['id'],
              'properties': {
                'nanumi_id': row['id'].toString(),
                'nanumi_ids': '${row['id']}|',
              },
              'geometry': coordinate(row).toJson(),
            },
          )
          .toList(),
    });
    if (!await map.styleSourceExists(sourceId)) {
      awaitingSource = true;
      _signature = data;
      await map.addSource(
        GeoJsonSource(
          id: sourceId,
          data: data,
          cluster: true,
          clusterMaxZoom: clusterMaxZoom,
          clusterRadius: clusterRadius,
          clusterMinPoints: clusterMinPoints,
          clusterProperties: {
            'nanumi_ids': [
              'concat',
              ['get', 'nanumi_ids'],
            ],
          },
        ),
      );
      await map.addLayer(
        CircleLayer(
          id: '$sourceId-index',
          sourceId: sourceId,
          circleRadius: 1,
          circleOpacity: 0,
        ),
      );
      return null;
    }
    if (_signature != data) {
      awaitingSource = true;
      _signature = data;
      await map.setStyleSourceProperty(sourceId, 'data', data);
      return null;
    }
    if (awaitingSource) return null;
    final features = await map.querySourceFeatures(
      sourceId,
      SourceQueryOptions(filter: 'true'),
    );
    final byId = {for (final row in rows) row['id'].toString(): row};
    final seen = <String>{}, result = <WinterMapClusterGroup>[];
    for (final item in features) {
      if (item == null) continue;
      final feature = item.queriedFeature.feature;
      final properties = Map<String, dynamic>.from(
        feature['properties'] as Map,
      );
      final cluster = properties['cluster'] == true;
      final key = cluster
          ? 'c${properties['cluster_id']}'
          : 'p${properties['nanumi_id']}';
      if (!seen.add(key)) continue;
      final ids = cluster
          ? (properties['nanumi_ids'] as String? ?? '')
                .split('|')
                .where((id) => id.isNotEmpty)
          : [properties['nanumi_id'].toString()];
      final members = ids
          .toSet()
          .map((id) => byId[id])
          .whereType<RecordData>()
          .toList();
      if (members.isEmpty) continue;
      final geometry = Map<String, dynamic>.from(feature['geometry'] as Map);
      final coordinates = geometry['coordinates'] as List;
      result.add(
        WinterMapClusterGroup(
          members,
          Point(
            coordinates: Position(coordinates[0] as num, coordinates[1] as num),
          ),
        ),
      );
    }
    return result;
  }
}
