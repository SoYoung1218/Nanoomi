import 'package:flutter_test/flutter_test.dart';
import 'package:nanumi/home_concert_link.dart';

void main() {
  test('agency and artist changes never keep an unrelated concert', () {
    final artists = [
      {
        'english_name': 'DAY6',
        'agency': {'name': 'JYP'},
      },
      {
        'english_name': 'TWICE',
        'agency': {'name': 'JYP'},
      },
      {
        'english_name': 'BTS',
        'agency': {'name': '하이브'},
      },
    ];
    final events = [
      {'id': 'day1', 'artist_name': 'DAY6'},
      {'id': 'day2', 'artist_name': 'DAY6'},
      {'id': 'bts1', 'artist_name': 'BTS'},
    ];
    List<Map<String, dynamic>> options(String agency, [String artist = '']) =>
        matchingHomeConcerts(
          events: events,
          artists: artists,
          agency: agency,
          artist: artist,
        );
    expect(options('JYP').map((e) => e['id']), ['day1', 'day2']);
    expect(
      linkedHomeConcertId(options('하이브'), 'day2', hasFilter: true),
      'bts1',
    );
    expect(
      linkedHomeConcertId(options('JYP'), 'day2', hasFilter: true),
      'day2',
    );
    expect(
      linkedHomeConcertId(options('JYP', 'TWICE'), 'day1', hasFilter: true),
      isNull,
    );
    expect(linkedHomeConcertId(options(''), 'day1', hasFilter: false), isNull);
  });
}
