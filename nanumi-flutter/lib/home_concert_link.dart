List<Map<String, dynamic>> matchingHomeConcerts({
  required Iterable<Map<String, dynamic>> events,
  required Iterable<Map<String, dynamic>> artists,
  String agency = '',
  String artist = '',
}) {
  final names = artists
      .where((a) => agency.isEmpty || a['agency']?['name'] == agency)
      .map((a) => a['english_name'])
      .toSet();
  return events
      .where(
        (e) =>
            (artist.isEmpty || e['artist_name'] == artist) &&
            (agency.isEmpty || names.contains(e['artist_name'])),
      )
      .toList();
}

String? linkedHomeConcertId(
  List<Map<String, dynamic>> options,
  String? current, {
  required bool hasFilter,
}) {
  if (!hasFilter || options.isEmpty) return null;
  return (options.where((e) => e['id'] == current).firstOrNull ??
          options.first)['id']
      as String;
}
