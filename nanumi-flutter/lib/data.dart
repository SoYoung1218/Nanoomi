import 'dart:math';

import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'account_preferences.dart';

typedef RecordData = Map<String, dynamic>;
const green = 0xff287347;
const states = ['전체', '진행 중', '자리 비움', '예정', '종료'];
String stateOf(RecordData row, [DateTime? now]) {
  final time = now ?? DateTime.now();
  if (row['ended'] == true ||
      row['remaining'] == 0 ||
      !time.isBefore(DateTime.parse(row['ends_at']))) {
    return '종료';
  }
  if (time.isBefore(DateTime.parse(row['starts_at']))) return '예정';
  return row['paused'] == true ? '자리 비움' : '진행 중';
}

List<RecordData> photosOf(RecordData row) {
  final list = (row['photo_gallery'] as List? ?? [])
      .map((e) => Map<String, dynamic>.from(e))
      .toList();
  if (list.isEmpty) {
    for (final pair in [
      ('photo', '물품'),
      ('outfit_photo', '착장'),
      ('location_photo', '장소'),
    ]) {
      if ((row[pair.$1] as String? ?? '').isNotEmpty) {
        list.add({'url': row[pair.$1], 'kind': pair.$2});
      }
    }
  }
  return list;
}

String normalize(String value) =>
    value.toLowerCase().replaceAll(RegExp(r'[\s&·!._-]'), '');
bool matchesArtist(RecordData a, String query) => [
  a['english_name'],
  a['korean_name'],
  ...(a['aliases'] as List? ?? []),
].any((v) => normalize('$v').contains(normalize(query)));
String? stockError(int total, int remaining) => total < 1
    ? '전체 수량은 1개 이상 입력해 주세요.'
    : remaining < 0 || remaining > total
    ? '남은 수량은 0개부터 전체 수량까지 입력해 주세요.'
    : null;
RecordData pointToStorage(double lat, double lng, RecordData venue) => {
  'x':
      500 +
      (lng - (venue['lng'] as num).toDouble()) *
          111320 *
          cos((venue['lat'] as num) * pi / 180),
  'y': 450 - (lat - (venue['lat'] as num)) * 111320,
};
(double, double) storedPoint(RecordData row, RecordData venue) => (
  (venue['lat'] as num).toDouble() - ((row['y'] as num) - 450) / 111320,
  (venue['lng'] as num).toDouble() +
      ((row['x'] as num) - 500) /
          (111320 * cos((venue['lat'] as num) * pi / 180)),
);

class NanumiData extends ChangeNotifier {
  NanumiData(this.client);
  final SupabaseClient client;
  RecordData? profile;
  RecordData? lastCreatedGiveaway;
  List<RecordData> artists = [], events = [];
  Set<int> wishes = {};
  List<String> interests = [];
  bool get interestsCompleted =>
      client.auth.currentUser?.userMetadata?['nanumi_interests_completed'] ==
      true;
  String? pendingDestination;
  int? pendingWish;
  int mapRadius = 500;
  bool mapWishesOnly = false, mapIncludeClosed = true;
  String? mapVenueId;
  String lastChange = 'member';
  void changed(String kind) {
    lastChange = kind;
    notifyListeners();
  }

  String? get uid => client.auth.currentUser?.id;
  bool get giver => profile?['role'] == 'giver';
  Future<void> load() async {
    artists = List<RecordData>.from(
      await client
          .from('nanumi_artists')
          .select('*,agency:nanumi_agencies(name)')
          .eq('active', true)
          .order('sort_order'),
    );
    events = List<RecordData>.from(
      await client.from('nanumi_events').select().order('id'),
    );
    await loadMember();
  }

  Future<void> loadMember() async {
    final owner = uid, revision = _wishRevision;

    profile = null;
    if (uid == null) wishes = {};
    interests = [];
    if (uid != null) {
      profile = await client
          .from('nanumi_profiles')
          .select()
          .eq('id', uid!)
          .maybeSingle();
      interests = List<String>.from(
        client.auth.currentUser?.userMetadata?['nanumi_interests'] ?? [],
      );
      final remoteWishes =
          (await client
                  .from('nanumi_wishes')
                  .select('giveaway_id')
                  .eq('user_id', uid!))
              .map((r) => (r['giveaway_id'] as num).toInt())
              .toSet();
      if (uid == owner && revision == _wishRevision) wishes = remoteWishes;
    }
    for (final entry in _wishInFlight.entries) {
      if (entry.value.owner == uid) {
        entry.value.on ? wishes.add(entry.key) : wishes.remove(entry.key);
      }
    }
    changed('member');
  }

  Future<void> saveInterests(List<String> names) async {
    if (uid == null) throw StateError('로그인해 주세요.');
    final agencies = <String>{};
    for (final name in names) {
      final artist = artists
          .where((a) => a['english_name'] == name)
          .firstOrNull;
      if (artist != null) agencies.add(artist['agency']['name']);
    }
    await client.auth.updateUser(
      UserAttributes(
        data: {
          'nanumi_interests': names,
          'nanumi_agencies': agencies.toList(),
          'nanumi_interests_completed': true,
        },
      ),
    );
    interests = [...names];
    changed('member');
  }

  Future<Map<String, bool>> getNotificationPreferences() async {
    final user = (await client.auth.getUser()).user;
    if (user == null) throw StateError('로그인해 주세요.');
    return notificationPreferences(user.userMetadata?['nanumi_notifications']);
  }

  Future<Map<String, bool>> saveNotificationPreferences(
    Map<String, bool> value,
  ) async {
    if (uid == null) throw StateError('로그인해 주세요.');
    final preferences = notificationPreferences(value);
    await client.auth.updateUser(
      UserAttributes(data: {'nanumi_notifications': preferences}),
    );
    changed('member');
    return preferences;
  }

  Future<void> saveProfile({
    required String nickname,
    required String photoUrl,
  }) async {
    if (uid == null) throw StateError('로그인해 주세요.');
    final name = nickname.trim();
    if (!RegExp(r'^[가-힣a-zA-Z0-9_]{2,12}$').hasMatch(name)) {
      throw StateError('닉네임은 한글·영문·숫자·밑줄 2~12자로 입력해 주세요.');
    }
    if (await client.rpc(
          'nanumi_nickname_available',
          params: {'candidate': name},
        ) !=
        true) {
      throw StateError('이미 사용 중인 닉네임이에요.');
    }
    final saved = await client
        .from('nanumi_profiles')
        .update({'nickname': name, 'photo_url': photoUrl})
        .eq('id', uid!)
        .select()
        .single();
    profile = saved;
    changed('member');
  }

  Future<void> deleteAccount() async {
    if (uid == null) throw StateError('로그인해 주세요.');
    final result = await client.functions.invoke(
      'delete-account',
      body: {'confirmation': 'DELETE_MY_ACCOUNT'},
    );
    if (result.data is! Map || result.data['deleted'] != true) {
      throw StateError('탈퇴를 처리하지 못했어요. 다시 시도해 주세요.');
    }
    await client.auth.signOut(scope: SignOutScope.local);
  }

  Future<List<RecordData>> feed({
    String? event,
    String? artist,
    String state = '전체',
    int page = 0,
    int size = 5,
    bool lookahead = false,
    bool own = false,
  }) => _feed(
    event: event,
    artist: artist,
    state: state,
    page: page,
    size: size,
    lookahead: lookahead,
    own: own,
  );

  Future<List<RecordData>> feedByArtists(
    Iterable<String> names, {
    String state = '전체',
    int page = 0,
    int size = 5,
    bool lookahead = false,
  }) {
    final unique = names.toSet().toList();
    if (unique.isEmpty) return Future.value(<RecordData>[]);
    return _feed(
      artistNames: unique,
      state: state,
      page: page,
      size: size,
      lookahead: lookahead,
    );
  }

  Future<List<RecordData>> _feed({
    String? event,
    String? artist,
    List<String>? artistNames,
    String state = '전체',
    int page = 0,
    int size = 5,
    bool lookahead = false,
    bool own = false,
  }) async {
    var query = client.from('nanumi_giveaway_feed').select();
    if (event != null) {
      query = query.eq('event_id', event);
    } else if (artist != null) {
      query = query.eq('artist_name', artist);
    } else if (artistNames != null) {
      query = query.inFilter('artist_name', artistNames);
    }
    if (own) query = query.eq('owner_id', uid!);
    const map = {
      '진행 중': 'live',
      '자리 비움': 'away',
      '예정': 'upcoming',
      '종료': 'ended',
    };
    if (map[state] != null) query = query.eq('state', map[state]!);
    return List<RecordData>.from(
      await query
          .order('created_at', ascending: false)
          .order('id', ascending: false)
          .range(page * size, (page + 1) * size - 1 + (lookahead ? 1 : 0)),
    );
  }

  Future<RecordData?> get(int id) async => await client
      .from('nanumi_giveaway_feed')
      .select()
      .eq('id', id)
      .maybeSingle();
  Future<List<RecordData>> ownFeed() async {
    final owner = uid;
    if (owner == null) return [];
    final rows = <int, RecordData>{};
    for (var offset = 0; ; offset += 500) {
      final batch = await client
          .from('nanumi_giveaway_feed')
          .select()
          .eq('owner_id', owner)
          .order('created_at', ascending: false)
          .order('id', ascending: false)
          .range(offset, offset + 499);
      if (uid != owner) return [];
      for (final row in batch) {
        rows[(row['id'] as num).toInt()] = row;
      }
      if (batch.length < 500) return rows.values.toList();
    }
  }

  Future<List<RecordData>> mapFeed(String eventId) async {
    // Read every batch: Supabase caps a single response, even for map queries.
    final rows = <int, RecordData>{};
    const batchSize = 500;
    for (var offset = 0; ; offset += batchSize) {
      final batch = await client
          .from('nanumi_giveaway_feed')
          .select()
          .or(
            'event_id.eq.$eventId,and(event_id.is.null,map_venue_id.eq.$eventId)',
          )
          .order('id')
          .range(offset, offset + batchSize - 1);
      for (final row in batch) {
        rows[(row['id'] as num).toInt()] = row;
      }
      if (batch.length < batchSize) return rows.values.toList();
    }
  }

  int _wishRevision = 0;
  final _wishInFlight = <int, ({String owner, bool on})>{};
  Future<void> wish(int id) async {
    final owner = uid;
    if (owner == null) throw StateError('로그인해 주세요.');
    if (_wishInFlight.containsKey(id)) return;
    final before = wishes.contains(id);
    _wishRevision++;
    _wishInFlight[id] = (owner: owner, on: !before);
    before ? wishes.remove(id) : wishes.add(id);
    changed('wishes');
    try {
      if (before) {
        await client
            .from('nanumi_wishes')
            .delete()
            .eq('user_id', owner)
            .eq('giveaway_id', id);
      } else {
        await client.from('nanumi_wishes').insert({
          'user_id': owner,
          'giveaway_id': id,
        });
      }
    } catch (_) {
      if (uid == owner) {
        before ? wishes.add(id) : wishes.remove(id);
        changed('wishes');
      }
      rethrow;
    } finally {
      _wishRevision++;
      _wishInFlight.remove(id);
    }
  }

  Future<RecordData> save(RecordData row, {RecordData? original}) async {
    if (uid == null) throw StateError('로그인해 주세요.');
    if (original != null && original['owner_id'] != uid) {
      throw StateError('작성자만 수정할 수 있어요.');
    }
    final RecordData? result;
    if (original == null) {
      result = await client
          .from('nanumi_giveaways')
          .insert({...row, 'owner_id': uid})
          .select()
          .single();
    } else {
      result = await client
          .from('nanumi_giveaways')
          .update(row)
          .eq('id', original['id'])
          .eq('updated_at', original['updated_at'])
          .select()
          .maybeSingle();
    }
    if (result == null) throw StateError('다른 곳에서 먼저 수정했어요. 최신 정보를 확인해 주세요.');
    if (original == null) {
      lastCreatedGiveaway = Map<String, dynamic>.from(result);
    }
    changed('giveaways');
    return result;
  }

  Future<RecordData> stock(RecordData row, int remaining) async {
    final error = stockError(row['total'], remaining);
    if (error != null) throw StateError(error);
    return save({'remaining': remaining}, original: row);
  }

  Future<void> remove(RecordData row) async {
    if (uid == null || row['owner_id'] != uid) {
      throw StateError('작성자만 삭제할 수 있어요.');
    }
    final rows = await client
        .from('nanumi_giveaways')
        .delete()
        .eq('id', row['id'])
        .select('id');
    if (rows.isEmpty) throw StateError('게시물을 삭제하지 못했어요.');
    changed('giveaways');
  }

  Future<String> upload(Uint8List bytes, String extension, String mime) async {
    if (uid == null) throw StateError('로그인해 주세요.');
    if (bytes.length > 2 * 1024 * 1024) {
      throw StateError('사진은 2MB 이하로 선택해 주세요.');
    }
    final path =
        '$uid/${DateTime.now().microsecondsSinceEpoch}-${Random.secure().nextInt(1000000)}.$extension';
    await client.storage
        .from('nanumi-giveaways')
        .uploadBinary(path, bytes, fileOptions: FileOptions(contentType: mime));
    return client.storage.from('nanumi-giveaways').getPublicUrl(path);
  }

  Future<List<RecordData>> requests() async {
    if (uid == null) throw StateError('로그인해 주세요.');
    return List<RecordData>.from(
      await client
          .from('nanumi_requests')
          .select()
          .eq('owner_id', uid!)
          .order('created_at', ascending: false),
    );
  }
}
