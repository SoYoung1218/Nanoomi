import 'package:flutter_svg/flutter_svg.dart';

import '../home_concert_link.dart';
import '../wish_overlay.dart';
import '../app_palette.dart';
import '../world_widgets.dart';
import '../sticker_styles.dart';

import 'package:material_ui/material_ui.dart';

import 'dart:async';

import '../data.dart';
import '../ui.dart';
import '../brand_icons.dart';
import '../agency_card.dart';
import 'auth.dart';
import 'detail.dart';
import 'editor.dart';
import 'map.dart';
import 'requests.dart';
import 'settings.dart';

class AppShell extends StatefulWidget {
  const AppShell({super.key, required this.data, required this.login});
  final NanumiData data;
  final VoidCallback login;
  @override
  State<AppShell> createState() => _AppShellState();
}

class _AppShellState extends State<AppShell> {
  int tab = 0;
  int mapRefreshToken = 0;
  final homeKey = GlobalKey<_HomePageState>();
  final savedKey = GlobalKey<_SavedPageState>();
  @override
  void initState() {
    super.initState();
    if (widget.data.pendingDestination == 'map-wishes' &&
        widget.data.uid != null) {
      widget.data.mapWishesOnly = true;
    }
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      if (widget.data.uid == null) return;
      final destination = widget.data.pendingDestination,
          wish = widget.data.pendingWish;
      widget.data.pendingDestination = null;
      widget.data.pendingWish = null;
      if (wish != null) {
        try {
          await widget.data.wish(wish);
        } catch (_) {
          if (mounted) notice(context, '찜을 저장하지 못했어요. 다시 눌러 주세요.');
        }
      }
      if (!mounted) return;
      if (destination == 'create') {
        create();
      } else if (destination == 'my' ||
          destination == 'wishes' ||
          destination == 'map' ||
          destination == 'map-wishes') {
        if (destination == 'map-wishes') widget.data.mapWishesOnly = true;
        setState(
          () => tab = destination == 'my'
              ? 3
              : destination == 'wishes'
              ? 2
              : 1,
        );
      } else if (destination?.startsWith('detail:') == true) {
        final id = int.tryParse(destination!.split(':').last);
        if (id != null) {
          route(
            context,
            DetailPage(data: widget.data, id: id, requireLogin: requireLogin),
          );
        }
      }
    });
  }

  Future<bool> requireLogin() async {
    if (widget.data.uid != null) return true;
    final yes = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('로그인이 필요한 서비스예요!'),
        content: const Text('로그인하고 나누미의 다양한 기능을 이용해 보세요.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(c, false),
            child: const Text('계속 둘러보기'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(c, true),
            child: const Text('로그인하기'),
          ),
        ],
      ),
    );
    if (yes == true) {
      widget.login();
    } else {
      widget.data.pendingDestination = null;
      widget.data.pendingWish = null;
    }
    return false;
  }

  Future<void> create() async {
    if (widget.data.uid == null) widget.data.pendingDestination = 'create';
    if (!await requireLogin() || !mounted) return;
    if (!widget.data.giver) {
      notice(context, '마이에서 나눔하는 팬으로 변경해 주세요.');
      return;
    }
    final method = await showModalBottomSheet<String>(
      context: context,
      builder: (c) => SafeArea(
        child: Wrap(
          children: [
            ListTile(
              leading: const Icon(Icons.edit_outlined),
              title: const Text('직접 글 작성'),
              onTap: () => Navigator.pop(c, 'direct'),
            ),
            ListTile(
              leading: const Icon(Icons.alternate_email),
              title: const Text('Threads 글 불러오기'),
              onTap: () => Navigator.pop(c, 'threads'),
            ),
          ],
        ),
      ),
    );
    if (method != null && mounted) {
      final previousCreatedId = widget.data.lastCreatedGiveaway?['id'];
      await route(context, PostEditor(data: widget.data, source: method));
      final created = widget.data.lastCreatedGiveaway;
      if (mounted &&
          created != null &&
          created['id'] != previousCreatedId &&
          created['owner_id'] == widget.data.uid) {
        setState(() => tab = 0);
        await homeKey.currentState?.showCreated(created);
        return;
      }
    }
    if (mounted) {
      homeKey.currentState?.load(reset: true);
      setState(() {});
    }
  }

  @override
  Widget build(BuildContext c) => Scaffold(
    backgroundColor: tab == 0 ? NanumiPalette.homeBg : paper,
    appBar: AppBar(
      backgroundColor: tab == 0 ? NanumiPalette.homeBg : paper,
      title: Semantics(
        label: '나누미',
        image: true,
        child: SizedBox(
          width: 116,
          height: 56,
          child: Stack(
            children: [
              SvgPicture.asset(
                'assets/santa-brand.svg',
                width: 116,
                height: 56,
              ),
              const Positioned(
                left: 18,
                top: 26,
                width: 57,
                child: Text(
                  '나누미',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 19,
                    height: 1.15,
                    color: ink,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
      actions: [
        if (tab == 0 || widget.data.giver) NanumiWriteButton(onPressed: create),
      ],
    ),
    body: ColoredBox(
      color: tab == 0 ? homeSurface : paper,
      child: IndexedStack(
        index: tab,
        children: [
          HomePage(key: homeKey, data: widget.data, requireLogin: requireLogin),
          MapPage(
            data: widget.data,
            requireLogin: requireLogin,
            refreshToken: mapRefreshToken,
          ),
          SavedPage(
            key: savedKey,
            data: widget.data,
            requireLogin: requireLogin,
          ),
          MyPage(
            data: widget.data,
            requireLogin: requireLogin,
            updated: () => setState(() {}),
            create: create,
          ),
        ],
      ),
    ),
    bottomNavigationBar: DecoratedBox(
      decoration: const BoxDecoration(
        border: Border(top: BorderSide(color: Color(0xffdde5e0), width: 1)),
      ),
      child: Padding(
        padding: const EdgeInsets.only(top: 1),
        child: NavigationBar(
          selectedIndex: tab,
          onDestinationSelected: (i) async {
            if (widget.data.uid == null && (i == 2 || i == 3)) {
              widget.data.pendingDestination = i == 2 ? 'wishes' : 'my';
            }
            if ((i == 2 || i == 3) && !await requireLogin()) return;
            if (mounted) {
              if (i == 2) savedKey.currentState?.refresh();
              if (i == 0) homeKey.currentState?.load();
              if (i == 1) mapRefreshToken++;
              setState(() => tab = i);
            }
          },
          destinations: [
            NavigationDestination(
              icon: NanumiIcon(name: 'home', selected: tab == 0),
              label: '홈',
            ),
            NavigationDestination(
              icon: NanumiIcon(name: 'map', selected: tab == 1),
              label: '지도',
            ),
            NavigationDestination(
              icon: NanumiIcon(name: 'heart', selected: tab == 2),
              label: '찜',
            ),
            NavigationDestination(
              icon: NanumiIcon(name: 'my', selected: tab == 3),
              label: '마이',
            ),
          ],
        ),
      ),
    ),
  );
}

class HomePage extends StatefulWidget {
  const HomePage({super.key, required this.data, required this.requireLogin});
  final NanumiData data;
  final Future<bool> Function() requireLogin;
  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  String agency = '', artist = '', state = '전체';
  String? event;
  int page = 0;
  List<RecordData> rows = [];
  bool busy = false, more = false;
  Object? error;
  DateTime? refreshed;
  int epoch = 0;
  final scroll = ScrollController();
  void onDataChanged() {
    if (!mounted) return;
    if (widget.data.lastChange == 'giveaways') {
      load();
    } else {
      setState(() {});
    }
  }

  @override
  void initState() {
    super.initState();
    widget.data.addListener(onDataChanged);
    if (widget.data.interests.isNotEmpty) artist = widget.data.interests.first;
    load();
  }

  Future<void> load({bool reset = false}) async {
    if (reset) page = 0;
    final id = ++epoch;
    setState(() => busy = true);
    try {
      final list = event == null && artist.isEmpty && agency.isNotEmpty
          ? await widget.data.feedByArtists(
              artists.map((a) => a['english_name'] as String),
              state: state,
              page: page,
              size: 5,
              lookahead: true,
            )
          : await widget.data.feed(
              event: event,
              artist: artist.isEmpty ? null : artist,
              state: state,
              page: page,
              size: 5,
              lookahead: true,
            );
      if (!mounted || id != epoch) return;
      setState(() {
        more = list.length > 5;
        rows = list.take(5).toList();
        error = null;
        refreshed = DateTime.now();
      });
    } catch (e) {
      if (mounted && id == epoch) setState(() => error = e);
    } finally {
      if (mounted && id == epoch) setState(() => busy = false);
    }
  }

  Future<void> showCreated(RecordData row) async {
    setState(() {
      artist = row['artist_name'] ?? '';
      agency =
          widget.data.artists
              .where((a) => a['english_name'] == artist)
              .firstOrNull?['agency']?['name'] ??
          '';
      event = row['event_id'];
      state = '전체';
      page = 0;
      rows = [row];
    });
    await load(reset: true);
    if (!mounted) return;
    if (error != null) {
      setState(() {
        rows = [row];
        more = false;
      });
    }
    if (scroll.hasClients) scroll.jumpTo(0);
  }

  @override
  void dispose() {
    widget.data.removeListener(onDataChanged);
    scroll.dispose();
    super.dispose();
  }

  Future<void> open(RecordData row) async {
    await route(
      context,
      DetailPage(
        data: widget.data,
        id: row['id'],
        requireLogin: widget.requireLogin,
      ),
    );
    if (mounted) load();
  }

  List<RecordData> get concertOptions => matchingHomeConcerts(
    events: widget.data.events,
    artists: widget.data.artists,
    agency: agency,
    artist: artist,
  );
  int ticketTearToken = 0;
  String lastTornSelection = '';
  void syncConcert() {
    final key = agency.isNotEmpty && artist.isNotEmpty ? '$agency|$artist' : '';
    if (key.isNotEmpty && key != lastTornSelection) ticketTearToken++;
    lastTornSelection = key;
    event = linkedHomeConcertId(
      concertOptions,
      event,
      hasFilter: agency.isNotEmpty || artist.isNotEmpty,
    );
  }

  List<RecordData> get artists {
    final list = widget.data.artists
        .where((a) => agency.isEmpty || a['agency']['name'] == agency)
        .toList();
    final order = widget.data.interests;
    list.sort((a, b) {
      final ai = order.indexOf(a['english_name']),
          bi = order.indexOf(b['english_name']);
      return (ai < 0 ? 999 : ai).compareTo(bi < 0 ? 999 : bi);
    });
    return list;
  }

  Widget rail(List<Widget> children, {double height = 85}) =>
      ArtistDragRail(height: height, children: children);
  Widget artistRail() {
    final fixed = artists
        .where((a) => widget.data.interests.contains(a['english_name']))
        .toList();
    final others = artists
        .where((a) => !widget.data.interests.contains(a['english_name']))
        .toList();
    Widget item(RecordData a) => chip(
      a['english_name'],
      artist == a['english_name'],
      widget.data.interests.contains(a['english_name']),
      () {
        artist = artist == a['english_name'] ? '' : a['english_name'];
        if (artist.isNotEmpty) agency = a['agency']['name'];
        state = '전체';
        syncConcert();
        load(reset: true);
      },
    );
    if (fixed.isEmpty) return rail(others.map(item).toList());
    if (others.isEmpty) return rail(fixed.map(item).toList());
    return LayoutBuilder(
      builder: (context, box) => Row(
        children: [
          SizedBox(
            width: (fixed.length * 99.0).clamp(0.0, box.maxWidth * .60),
            child: rail(fixed.map(item).toList()),
          ),
          Expanded(child: rail(others.map(item).toList())),
        ],
      ),
    );
  }

  Widget chip(
    String name,
    bool selected,
    bool pinned,
    VoidCallback tap, {
    bool isAgency = false,
  }) => isAgency
      ? NanumiAgencyCard(
          name: name,
          selected: selected,
          favorite: pinned,
          logo: artistLogo(name),
          onTap: tap,
        )
      : Padding(
          padding: const EdgeInsets.only(right: 8, top: 4, bottom: 4),
          child: StickerSelection(
            selected: false,
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 180),
              width: pinned ? 91 : 83,
              decoration: BoxDecoration(
                color: pinned ? NanumiPalette.surface : NanumiPalette.bg,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(
                  color: selected
                      ? NanumiPalette.borderSelected
                      : pinned
                      ? mint
                      : NanumiPalette.border,
                  width: selected ? 2 : 1,
                ),
                boxShadow: pinned
                    ? [
                        const BoxShadow(
                          color: Color(0x1c01422b),
                          blurRadius: 10,
                        ),
                      ]
                    : null,
              ),
              child: InkWell(
                onTap: tap,
                borderRadius: BorderRadius.circular(16),
                child: Stack(
                  children: [
                    Center(
                      child: Padding(
                        padding: const EdgeInsets.all(8),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            artistLogo(name),
                            const SizedBox(height: 4),
                            Text(
                              name,
                              textAlign: TextAlign.center,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    Positioned(
                      left: 5,
                      top: 2,
                      child: AnimatedSwitcher(
                        duration: MediaQuery.of(context).disableAnimations
                            ? Duration.zero
                            : const Duration(milliseconds: 190),
                        transitionBuilder: (child, animation) =>
                            ScaleTransition(
                              scale: animation,
                              child: FadeTransition(
                                opacity: animation,
                                child: child,
                              ),
                            ),
                        child: pinned
                            ? SvgPicture.asset(
                                'assets/ui-snowflake.svg',
                                key: const ValueKey('artist-snowflake'),
                                width: 13,
                                height: 13,
                              )
                            : const SizedBox.shrink(),
                      ),
                    ),
                    if (selected)
                      const Positioned(
                        right: 4,
                        top: 3,
                        child: Icon(
                          Icons.check_circle,
                          size: 14,
                          color: primary,
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ),
        );
  @override
  Widget build(BuildContext c) {
    final favorites = <String>{};
    for (final name in widget.data.interests) {
      final a = widget.data.artists
          .where((a) => a['english_name'] == name)
          .firstOrNull;
      if (a != null) favorites.add(a['agency']['name']);
    }
    final agencies = [
      ...favorites,
      ...['하이브', 'SM', 'JYP', 'YG'].where((a) => !favorites.contains(a)),
    ];
    final concert = widget.data.events
        .where((e) => e['id'] == event)
        .firstOrNull;
    return RefreshIndicator(
      onRefresh: load,
      child: CustomScrollView(
        controller: scroll,
        slivers: [
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(18, 14, 18, 10),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ConcertTicket(
                    artistName: concert?['artist_name'] ?? '',
                    tearToken: ticketTearToken,
                    title: concert?['name'] ?? '공연 회차 선택',
                    date: concert?['date'] ?? '공연 일정과 장소를 확인해요.',
                    venue: concert?['venue'] ?? '',
                    round: concert?['round'] ?? '선택',
                    onTap: () async {
                      final value = await showModalBottomSheet<String>(
                        context: c,
                        builder: (c) => SafeArea(
                          child: ListView(
                            shrinkWrap: true,
                            children: [
                              for (final e in concertOptions)
                                ListTile(
                                  title: Text(e['name']),
                                  subtitle: Text(
                                    '${e['date']} · ${e['round']}',
                                  ),
                                  onTap: () => Navigator.pop(c, e['id']),
                                ),
                            ],
                          ),
                        ),
                      );
                      if (value != null) {
                        event = value;
                        final picked = widget.data.events.firstWhere(
                          (e) => e['id'] == value,
                        );
                        artist = picked['artist_name'] ?? '';
                        agency =
                            widget.data.artists
                                .where((a) => a['english_name'] == artist)
                                .firstOrNull?['agency']?['name'] ??
                            '';
                        load(reset: true);
                      }
                    },
                  ),
                  const SizedBox(height: 8),
                  rail([
                    for (final a in agencies)
                      chip(a, agency == a, favorites.contains(a), () {
                        agency = agency == a ? '' : a;
                        artist = '';
                        state = '전체';
                        syncConcert();
                        load(reset: true);
                      }, isAgency: true),
                  ], height: 94),
                  artistRail(),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      const Expanded(
                        child: Padding(
                          padding: EdgeInsets.only(left: 12),
                          child: Text(
                            '나눔 목록',
                            style: TextStyle(
                              fontSize: 20,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ),
                      ),
                      if (refreshed != null)
                        Text(
                          '${refreshed!.hour.toString().padLeft(2, '0')}:${refreshed!.minute.toString().padLeft(2, '0')} 갱신',
                          style: const TextStyle(
                            fontSize: 11,
                            color: homeMutedReadable,
                          ),
                        ),
                      IconButton(
                        tooltip: '나눔 목록 전체 새로고침',
                        onPressed: busy ? null : load,
                        icon: const Icon(Icons.refresh, color: primary),
                      ),
                    ],
                  ),
                  SizedBox(
                    height: 48,
                    child: ListView(
                      scrollDirection: Axis.horizontal,
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      children: [
                        for (final f in states)
                          Padding(
                            padding: const EdgeInsets.only(right: 8, top: 4),
                            child: Transform.translate(
                              offset: Offset(0, state == f ? -2 : 0),
                              child: Semantics(
                                selected: state == f,
                                child: TextButton(
                                  style: TextButton.styleFrom(
                                    foregroundColor: state == f
                                        ? primary
                                        : homeMuted,
                                    minimumSize: const Size(0, 44),
                                    padding: const EdgeInsets.symmetric(
                                      vertical: 10,
                                      horizontal: 12,
                                    ),
                                    shape: const RoundedRectangleBorder(
                                      borderRadius: BorderRadius.vertical(
                                        top: Radius.circular(10),
                                        bottom: Radius.circular(4),
                                      ),
                                      side: BorderSide(
                                        color: Color(0xffc4d2cc),
                                      ),
                                    ),
                                    backgroundColor: state == f
                                        ? const Color(0xffdde5e0)
                                        : const Color(0xfffbfbf9),
                                  ),
                                  onPressed: () {
                                    state = f;
                                    load(reset: true);
                                  },
                                  child: Container(
                                    padding: EdgeInsets.zero,
                                    child: Text(
                                      f,
                                      style: TextStyle(
                                        fontSize: 13,
                                        fontWeight: state == f
                                            ? FontWeight.w800
                                            : FontWeight.w400,
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          if (error != null)
            SliverToBoxAdapter(child: ErrorRetry(error!, load)),
          if (busy) const SliverToBoxAdapter(child: LinearProgressIndicator()),
          SliverPadding(
            padding: const EdgeInsets.symmetric(horizontal: 18),
            sliver: SliverList.builder(
              itemCount: rows.length,
              itemBuilder: (c, i) => GiveawayCard(
                key: ValueKey(rows[i]['id']),
                row: rows[i],
                homeStyle: true,
                thumbnailTone: const [
                  homeSurface,
                  homeButter,
                  homePeach,
                ][i % 3],
                data: widget.data,
                open: () => open(rows[i]),
                wish: () async {
                  if (widget.data.uid == null) {
                    widget.data.pendingWish = rows[i]['id'];
                    widget.data.pendingDestination = 'detail:${rows[i]['id']}';
                  }
                  if (await widget.requireLogin()) {
                    try {
                      await widget.data.wish(rows[i]['id']);
                      if (mounted) setState(() {});
                    } catch (e) {
                      if (mounted) notice(context, '찜을 저장하지 못했어요.');
                    }
                  }
                },
              ),
            ),
          ),
          if (rows.isEmpty && !busy && error == null)
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  children: [
                    Image.asset('assets/nanumi-mascot.png', height: 110),
                    const Text('이 조건의 나눔이 아직 없어요.'),
                  ],
                ),
              ),
            ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  TextButton(
                    onPressed: page == 0 || busy
                        ? null
                        : () {
                            page--;
                            load();
                          },
                    child: const Text('이전'),
                  ),
                  Text('${page + 1} 페이지'),
                  TextButton(
                    onPressed: !more || busy
                        ? null
                        : () {
                            page++;
                            load();
                          },
                    child: const Text('다음'),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class SavedPage extends StatefulWidget {
  const SavedPage({
    super.key,
    required this.data,
    required this.requireLogin,
    this.own = false,
  });
  final NanumiData data;
  final Future<bool> Function() requireLogin;
  final bool own;
  @override
  State<SavedPage> createState() => _SavedPageState();
}

class _SavedPageState extends State<SavedPage> {
  String ownState = '전체';
  Timer? wishRefreshTimer;
  @override
  void dispose() {
    wishRefreshTimer?.cancel();
    widget.data.removeListener(refresh);
    super.dispose();
  }

  void refresh() {
    if (!mounted) return;
    if (!widget.own && widget.data.lastChange == 'wishes') {
      setState(() {});
      wishRefreshTimer?.cancel();
      wishRefreshTimer = Timer(const Duration(milliseconds: 450), () {
        if (mounted) setState(load);
      });
    } else {
      setState(load);
    }
  }

  late Future<List<RecordData>> result;
  @override
  void initState() {
    super.initState();
    widget.data.addListener(refresh);
    load();
  }

  void load() {
    if (widget.data.uid == null) {
      result = Future.value([]);
      return;
    }
    result = widget.own
        ? widget.data.feed(own: true, size: 500, state: ownState)
        : widget.data.wishes.isEmpty
        ? Future.value([])
        : widget.data.client
              .from('nanumi_giveaway_feed')
              .select()
              .inFilter('id', widget.data.wishes.toList())
              .then((r) => List<RecordData>.from(r));
  }

  @override
  Widget build(BuildContext c) => FutureBuilder(
    future: result,
    builder: (c, s) {
      if (s.hasError) return ErrorRetry(s.error!, () => setState(load));
      if (!s.hasData) return const Center(child: CircularProgressIndicator());
      return RefreshIndicator(
        onRefresh: () async {
          await widget.data.loadMember();
          setState(load);
          await result;
        },
        child: ListView(
          padding: const EdgeInsets.all(18),
          children: [
            Text(
              widget.own ? '내가 등록한 나눔' : '찜한 나눔',
              style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 20),
            if (widget.own)
              Wrap(
                spacing: 6,
                children: [
                  for (final state in states)
                    ChoiceChip(
                      label: Text(state),
                      selected: ownState == state,
                      onSelected: (_) => setState(() {
                        ownState = state;
                        load();
                      }),
                    ),
                ],
              ),
            for (final row in s.data!)
              GiveawayCard(
                key: ValueKey(row['id']),
                row: row,
                data: widget.data,
                open: () async {
                  await route(
                    c,
                    DetailPage(
                      data: widget.data,
                      id: row['id'],
                      requireLogin: widget.requireLogin,
                    ),
                  );
                  if (mounted) setState(load);
                },
                wish: () async {
                  try {
                    await widget.data.wish(row['id']);
                    refresh();
                  } catch (_) {
                    if (mounted) notice(context, '찜을 저장하지 못했어요.');
                  }
                },
              ),
          ],
        ),
      );
    },
  );
}

class MyPage extends StatelessWidget {
  const MyPage({
    super.key,
    required this.data,
    required this.requireLogin,
    required this.updated,
    this.create,
  });
  final NanumiData data;
  final Future<bool> Function() requireLogin;
  final VoidCallback updated;
  final Future<void> Function()? create;
  @override
  Widget build(BuildContext c) => ListView(
    padding: const EdgeInsets.all(20),
    children: [
      const Text(
        '마이',
        style: TextStyle(fontSize: 27, fontWeight: FontWeight.bold),
      ),
      Card(
        child: ListTile(
          leading: ClipOval(
            child: photo(
              data.profile?['photo_url'],
              width: 48,
              height: 48,
              fit: BoxFit.cover,
            ),
          ),
          title: Text(data.profile?['nickname'] ?? '로그인이 필요해요'),
          subtitle: Text(
            '${data.giver ? '나눔하는 팬' : '나눔 받는 팬'}\n${data.client.auth.currentUser?.email ?? ''}',
          ),
          trailing: const Icon(Icons.chevron_right),
          onTap: () async {
            if (!await requireLogin() || !c.mounted) return;
            await route(c, ProfileSettingsPage(data: data));
            updated();
          },
        ),
      ),
      for (final item in [
        ('프로필 수정', Icons.person_outline),
        ('관심 아티스트 설정', Icons.star_border),
        ('이용 역할 변경', Icons.person_outline),
        if (data.giver) ('내가 등록한 나눔', Icons.card_giftcard),
        ('계절 테마', Icons.palette_outlined),
        ('알림 설정', Icons.notifications_outlined),
        ('계정 관리', Icons.manage_accounts_outlined),
        ('문의사항', Icons.help_outline),
        ('커뮤니티 게시판', Icons.forum_outlined),
        ('로그아웃', Icons.logout),
      ])
        Card(
          child: ListTile(
            title: Text(item.$1),
            leading: Icon(item.$2),
            trailing: const Icon(Icons.chevron_right),
            onTap: () async {
              if (!await requireLogin() || !c.mounted) return;
              switch (item.$1) {
                case '프로필 수정':
                  await route(c, ProfileSettingsPage(data: data));
                  updated();
                case '계절 테마':
                  final selectedSeason = await showDialog<NanumiSeason>(
                    context: c,
                    builder: (dialogContext) => SimpleDialog(
                      title: const Text('계절 테마'),
                      children: [
                        for (final season in NanumiSeason.values)
                          SimpleDialogOption(
                            onPressed: () =>
                                Navigator.pop(dialogContext, season),
                            child: Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    const ['봄', '여름', '가을', '겨울'][season.index],
                                  ),
                                ),
                                if (NanumiSeasonSettings.current.value ==
                                    season)
                                  const Icon(Icons.check),
                              ],
                            ),
                          ),
                      ],
                    ),
                  );
                  if (selectedSeason != null) {
                    try {
                      await NanumiSeasonSettings.select(selectedSeason);
                    } catch (_) {
                      if (c.mounted) notice(c, '계절 설정을 저장하지 못했어요.');
                    }
                  }
                case '알림 설정':
                  await route(c, NotificationSettingsPage(data: data));
                case '계정 관리':
                  await route(c, AccountSettingsPage(data: data));
                case '문의사항':
                  await route(c, RequestsPage(data: data, title: '문의사항'));
                case '관심 아티스트 설정':
                  await route(c, ArtistsPage(data: data));
                  updated();
                case '이용 역할 변경':
                  final role = await showDialog<String>(
                    context: c,
                    builder: (c) => SimpleDialog(
                      title: const Text('이용 역할'),
                      children: [
                        for (final r in ['receiver', 'giver'])
                          SimpleDialogOption(
                            onPressed: () => Navigator.pop(c, r),
                            child: Text(r == 'giver' ? '나눔하는 팬' : '나눔 받는 팬'),
                          ),
                      ],
                    ),
                  );
                  if (role != null) {
                    try {
                      await data.client
                          .from('nanumi_profiles')
                          .update({'role': role})
                          .eq('id', data.uid!);
                      await data.loadMember();
                      updated();
                    } catch (_) {
                      if (c.mounted) notice(c, '역할을 저장하지 못했어요.');
                    }
                  }
                case '내가 등록한 나눔':
                  await route(
                    c,
                    Scaffold(
                      appBar: AppBar(
                        title: const Text('내 나눔'),
                        actions: [
                          if (data.giver && create != null)
                            IconButton(
                              tooltip: '나눔 등록',
                              onPressed: create,
                              icon: const Icon(Icons.add),
                            ),
                          TextButton(
                            onPressed: () => Navigator.pop(c),
                            child: const Text('나가기'),
                          ),
                        ],
                      ),
                      body: SavedPage(
                        data: data,
                        requireLogin: requireLogin,
                        own: true,
                      ),
                    ),
                  );
                case '커뮤니티 게시판':
                  await route(c, RequestsPage(data: data));
                case '로그아웃':
                  await data.client.auth.signOut();
              }
            },
          ),
        ),
    ],
  );
}
