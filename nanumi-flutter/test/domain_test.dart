import 'package:flutter_test/flutter_test.dart';
import 'package:nanumi/data.dart';

void main() {
  final now = DateTime.parse('2026-11-19T12:00:00+09:00');
  final row = <String, dynamic>{
    'starts_at': '2026-11-19T11:00:00+09:00',
    'ends_at': '2026-11-19T14:00:00+09:00',
    'remaining': 5,
    'total': 10,
    'ended': false,
    'paused': false,
  };
  test(
    'time and remaining determine states without modifying stored quantity',
    () {
      expect(stateOf(row, now), '진행 중');
      expect(row['remaining'], 5);
      expect(stateOf({...row, 'remaining': 0}, now), '종료');
      expect(stateOf({...row, 'ended': true}, now), '종료');
      expect(stateOf({...row, 'paused': true}, now), '자리 비움');
      expect(stateOf(row, now.subtract(const Duration(hours: 2))), '예정');
      expect(stateOf(row, now.add(const Duration(hours: 3))), '종료');
    },
  );
  test('inventory must be integer range and total positive', () {
    expect(stockError(10, 11), isNotNull);
    expect(stockError(10, -1), isNotNull);
    expect(stockError(0, 0), isNotNull);
    expect(stockError(10, 0), isNull);
    expect(stockError(10, 10), isNull);
  });
  test(
    'photos grouped by type, preserve within-type order, no lost photos',
    () {
      final photos = photosOf({
        'photo_gallery': [
          {'url': 'place', 'kind': '장소'},
          {'url': 'goods1', 'kind': '물품'},
          {'url': 'outfit', 'kind': '착장'},
          {'url': 'goods2', 'kind': '물품'},
        ],
      });
      expect(photos.map((p) => p['url']), [
        'goods1',
        'goods2',
        'outfit',
        'place',
      ]);
      expect(
        photosOf({'photo': 'legacy', 'location_photo': 'venue'})
            .map((p) => p['kind']),
        ['물품', '장소'],
      );
    },
  );
  test('Korean English aliases partial and case insensitive', () {
    final a = {
      'english_name': 'Stray Kids',
      'korean_name': '스트레이 키즈',
      'aliases': ['스키즈'],
    };
    expect(matchesArtist(a, 'sTrAy'), true);
    expect(matchesArtist(a, '스트레이'), true);
    expect(matchesArtist(a, '스키즈'), true);
    expect(matchesArtist(a, 'DAY6'), false);
  });
  test('web normalized coordinates round trip without location drift', () {
    final venue = {'lat': 37.51916, 'lng': 127.127514};
    final value = pointToStorage(37.5201, 127.1281, venue);
    final p = storedPoint(value, venue);
    expect(p.$1, closeTo(37.5201, 1e-9));
    expect(p.$2, closeTo(127.1281, 1e-9));
  });
}
