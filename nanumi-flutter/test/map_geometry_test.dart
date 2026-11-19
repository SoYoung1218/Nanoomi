import 'package:flutter_test/flutter_test.dart';
import 'package:nanumi/map_geometry.dart';

void main() {
  test('screen clustering splits gifts on zoom and never drops a point', () {
    expect(clusterScreenPoints([(0.0, 0.0), (20.0, 0.0), (120.0, 0.0)]), [
      [0, 1],
      [2],
    ]);
    expect(clusterScreenPoints([(0.0, 0.0), (80.0, 0.0), (480.0, 0.0)]), [
      [0],
      [1],
      [2],
    ]);
    expect(clusterScreenPoints([null, (0.0, 0.0), (5.0, 0.0)]), [
      [0],
      [1, 2],
    ]);
    expect(clusterScreenPoints([]), isEmpty);
  });
  test(
    'radius polygons preserve metres at all supported radii and centres',
    () {
      for (final centre in [(37.5206, 127.1277), (35.1796, 129.0756)]) {
        for (final radius in [100, 300, 500, 1000]) {
          final ring = radiusRing(centre.$1, centre.$2, radius);
          expect(ring.length, 97);
          for (final p in ring) {
            expect(
              distanceMeters(centre.$1, centre.$2, p[1], p[0]),
              closeTo(radius, .001),
            );
          }
        }
      }
    },
  );
  test('distance filtering changes with search centre', () {
    expect(distanceMeters(37.52, 127.12, 37.52, 127.12), 0);
    final distance = distanceMeters(37.52, 127.12, 37.522, 127.12);
    expect(distance, greaterThan(100));
    expect(distance, lessThan(300));
  });
}
