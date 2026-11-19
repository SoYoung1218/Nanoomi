import 'dart:math';

const earthRadiusMeters = 6371008.8;
// Cluster in logical screen pixels, so zooming in separates nearby giveaways.
List<List<int>> clusterScreenPoints(
  List<(double, double)?> points, {
  double distance = 40,
}) {
  final groups = <List<int>>[];
  for (var i = 0; i < points.length; i++) {
    final p = points[i];
    final group = p == null
        ? null
        : groups.where((g) {
            final anchor = points[g.first];
            return anchor != null &&
                sqrt(pow(anchor.$1 - p.$1, 2) + pow(anchor.$2 - p.$2, 2)) <
                    distance;
          }).firstOrNull;
    if (group == null) {
      groups.add([i]);
    } else {
      group.add(i);
    }
  }
  return groups;
}

double distanceMeters(double lat1, double lng1, double lat2, double lng2) {
  final a = lat1 * pi / 180,
      b = lat2 * pi / 180,
      dlat = b - a,
      dlng = (lng2 - lng1) * pi / 180;
  final h = pow(sin(dlat / 2), 2) + cos(a) * cos(b) * pow(sin(dlng / 2), 2);
  return 2 * earthRadiusMeters * asin(sqrt(h.clamp(0, 1)));
}

List<List<double>> radiusRing(double lat, double lng, int meters) {
  final a = lat * pi / 180, o = lng * pi / 180, d = meters / earthRadiusMeters;
  final ring = List.generate(96, (i) {
    final bearing = 2 * pi * i / 96,
        n = asin(sin(a) * cos(d) + cos(a) * sin(d) * cos(bearing)),
        e = o + atan2(sin(bearing) * sin(d) * cos(a), cos(d) - sin(a) * sin(n));
    return [e * 180 / pi, n * 180 / pi];
  });
  ring.add(List<double>.from(ring.first));
  return ring;
}
