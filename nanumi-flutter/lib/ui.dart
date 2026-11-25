import 'app_palette.dart';
import 'world_widgets.dart';
import 'ticket_tear.dart';
import 'ticket_snow.dart';

import 'package:material_ui/material_ui.dart';
import 'package:intl/intl.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:flutter/services.dart';

import 'dart:convert';
import 'dart:async';

import 'data.dart';
import 'status_colors.dart';
import 'sticker_styles.dart';
import 'wish_button.dart';
import 'giveaway_envelope.dart';

const ink = NanumiPalette.secondary,
    primary = NanumiPalette.secondary,
    cream = NanumiPalette.bg,
    mint = NanumiPalette.surface2,
    paper = NanumiPalette.bg,
    cloverSoft = NanumiPalette.surface2,
    coral = NanumiPalette.accent,
    sunlight = NanumiPalette.accent,
    homeSurface = NanumiPalette.surface,
    homeHeader = NanumiPalette.surface2,
    homeButter = NanumiPalette.surface,
    homeLavender = NanumiPalette.ticketStub,
    homePeach = NanumiPalette.surface2,
    homeInk = NanumiPalette.secondary,
    homeMuted = NanumiPalette.muted,
    homeMutedReadable = NanumiPalette.muted;

// Home badge surfaces are independent of the shared map-marker palette.
const homeBadgePalette = <String, (Color, Color)>{
  '진행 중': (homePeach, Color(0xff874c3e)),
  '자리 비움': (homeButter, Color(0xff6b542d)),
  '예정': (Color(0xffe8f3e3), NanumiPalette.secondary),
  '종료': (Color(0xffeff0f2), Color(0xff565d66)),
};

// Brand illustrations belong in welcoming, completion and empty states.
class NumiScene extends StatelessWidget {
  const NumiScene({
    super.key,
    this.size = 160,
    this.showGift = true,
    this.showBackdrop = true,
  });
  final double size;
  final bool showGift;
  final bool showBackdrop;
  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: SizedBox(
      width: size,
      height: size * 1.1,
      child: Stack(
        alignment: Alignment.center,
        children: [
          if (showBackdrop)
            Positioned.fill(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(size / 2),
                  gradient: const RadialGradient(
                    colors: [mint, Color(0x00a8d59b)],
                  ),
                ),
              ),
            ),
          Positioned(
            top: size * .08,
            left: 0,
            child: Icon(Icons.auto_awesome, size: size * .16, color: coral),
          ),
          Image.asset(
            'assets/nanumi-welcome.png',
            width: size * .90,
            height: size,
            fit: BoxFit.contain,
          ),
          if (showGift)
            Positioned(
              right: 0,
              bottom: size * .03,
              child: Container(
                padding: const EdgeInsets.all(9),
                decoration: BoxDecoration(
                  color: cream,
                  borderRadius: BorderRadius.circular(15),
                  border: Border.all(color: sunlight),
                ),
                child: const Icon(
                  Icons.card_giftcard,
                  size: 24,
                  color: primary,
                ),
              ),
            ),
        ],
      ),
    ),
  );
}

class ConcertTicket extends StatelessWidget {
  const ConcertTicket({
    super.key,
    required this.title,
    required this.date,
    required this.venue,
    required this.round,
    required this.onTap,
    this.artistName = '',
    this.tearToken = 0,
  });
  final int tearToken;
  final String title, date, venue, round;
  final String artistName;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, bounds) {
      final stubWidth = bounds.maxWidth < 330 ? 76.0 : 88.0;
      return DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(20),
          boxShadow: const [
            BoxShadow(
              color: Color(0x2401422b),
              blurRadius: 14,
              offset: Offset(0, 4),
            ),
          ],
        ),
        child: ClipPath(
          clipper: _TicketClipper(stubWidth),
          child: Material(
            color: NanumiPalette.ticket,
            child: InkWell(
              onTap: onTap,
              child: IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      child: Stack(
                        children: [
                          const Positioned.fill(child: TicketSnow()),
                          Positioned(
                            right: 6,
                            bottom: 0,
                            child: IgnorePointer(
                              child: ExcludeSemantics(
                                child: SvgPicture.asset(
                                  'assets/ticket-village.svg',
                                  width: 78,
                                  height: 36,
                                ),
                              ),
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.fromLTRB(16, 16, 16, 38),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Row(
                                  children: [
                                    Icon(
                                      Icons.confirmation_number_outlined,
                                      size: 14,
                                      color: NanumiPalette.onSecondary,
                                    ),
                                    SizedBox(width: 6),
                                    Expanded(
                                      child: Text(
                                        '선택한 공연',
                                        style: TextStyle(
                                          color: NanumiPalette.onSecondary,
                                          fontSize: 11,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 10),
                                WorldEntrance(
                                  signature: '$title|$date|$venue|$round',
                                  child: Text(
                                    title,
                                    style: const TextStyle(
                                      color: NanumiPalette.onSecondary,
                                      fontSize: 17,
                                      height: 1.45,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ),
                                const SizedBox(height: 8),
                                WorldEntrance(
                                  signature: '$title|$date|$venue|$round',
                                  child: Text(
                                    date,
                                    maxLines: 2,
                                    style: const TextStyle(
                                      color: NanumiPalette.onSecondary,
                                      fontSize: 13,
                                      height: 1.5,
                                    ),
                                  ),
                                ),
                                if (venue.isNotEmpty)
                                  Text(
                                    venue,
                                    maxLines: 2,
                                    style: const TextStyle(
                                      color: NanumiPalette.onSecondary,
                                      fontSize: 12,
                                      height: 1.5,
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    TicketStubTear(
                      tearToken: tearToken,
                      width: stubWidth,
                      signature: '$title|$date|$venue|$round',
                      round: round,
                      builder: (stubRound) => Container(
                        width: stubWidth,
                        color: homeLavender,
                        child: Stack(
                          children: [
                            const Positioned(
                              left: 0,
                              top: 8,
                              bottom: 8,
                              width: 2,
                              child: CustomPaint(painter: _TicketDashes()),
                            ),
                            Padding(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 6,
                                vertical: 16,
                              ),
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  if (artistName.isNotEmpty) ...[
                                    Text(
                                      artistName,
                                      textAlign: TextAlign.center,
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                        fontSize: 15,
                                        fontWeight: FontWeight.w800,
                                        color: NanumiPalette.onAccent,
                                      ),
                                    ),
                                    const SizedBox(height: 8),
                                  ],
                                  WorldEntrance(
                                    signature: '$title|$date|$venue|$round',
                                    child: Text(
                                      stubRound,
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis,
                                      textAlign: TextAlign.center,
                                      style: const TextStyle(
                                        color: NanumiPalette.onAccent,
                                        fontSize: 19,
                                        fontWeight: FontWeight.w800,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(height: 8),
                                  const Text(
                                    '회차 변경 ›',
                                    textAlign: TextAlign.center,
                                    style: TextStyle(
                                      color: NanumiPalette.onAccent,
                                      fontSize: 11,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      );
    },
  );
}

class _TicketClipper extends CustomClipper<Path> {
  const _TicketClipper(this.stubWidth);
  final double stubWidth;
  @override
  Path getClip(Size size) {
    final ticket = Path()
      ..addRRect(
        RRect.fromRectAndRadius(Offset.zero & size, const Radius.circular(20)),
      );
    final seam = size.width - stubWidth;
    final cuts = Path()
      ..addOval(Rect.fromCircle(center: Offset(seam, 0), radius: 7))
      ..addOval(Rect.fromCircle(center: Offset(seam, size.height), radius: 7));
    return Path.combine(PathOperation.difference, ticket, cuts);
  }

  @override
  bool shouldReclip(_TicketClipper oldClipper) =>
      oldClipper.stubWidth != stubWidth;
}

class _TicketDashes extends CustomPainter {
  const _TicketDashes();
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = const Color(0xffcfbd8d)
      ..strokeWidth = 1.5;
    for (double y = 0; y < size.height; y += 8) {
      canvas.drawLine(
        Offset(1, y),
        Offset(1, (y + 4).clamp(0, size.height)),
        paint,
      );
    }
  }

  @override
  bool shouldRepaint(_TicketDashes oldDelegate) => false;
}

Map<String, dynamic> officialLogos = {};
Future<void> loadLogos() async {
  officialLogos = jsonDecode(
    await rootBundle.loadString('assets/logo-map.json'),
  );
}

Widget artistLogo(String name) {
  final item = officialLogos[name];
  if (item == null) return const SizedBox.shrink();
  final filter = item['white'] == true
      ? const ColorFilter.mode(ink, BlendMode.srcIn)
      : null;
  if ('${item['file']}'.endsWith('.svg')) {
    return SvgPicture.asset(
      'assets/${item['file']}',
      width: 52,
      height: 25,
      fit: BoxFit.contain,
      colorFilter: filter,
      errorBuilder: (_, _, _) => const SizedBox.shrink(),
    );
  }
  return Image.asset(
    'assets/${item['file']}',
    width: 52,
    height: 25,
    fit: BoxFit.contain,
    color: filter == null ? null : ink,
    colorBlendMode: BlendMode.srcIn,
    errorBuilder: (_, _, _) => const SizedBox.shrink(),
  );
}

Widget socialLogo(String name) => name == 'Apple'
    ? const Icon(Icons.apple, color: Colors.black, size: 28)
    : name == 'Google'
    ? Image.asset('assets/login-google.png', width: 27, height: 27)
    : SvgPicture.asset(
        'assets/login-${name == '카카오톡' ? 'kakao' : 'threads'}.svg',
        width: 28,
        height: 28,
      );
String when(String? v) => v == null
    ? ''
    : DateFormat('MM.dd HH:mm', 'ko').format(DateTime.parse(v).toLocal());
String quantityWhen(String? value) => value == null
    ? ''
    : DateFormat(
        'MM.dd HH:mm:ss',
        'ko',
      ).format(DateTime.parse(value).toLocal());
void notice(BuildContext c, Object m) => ScaffoldMessenger.of(c).showSnackBar(
  SnackBar(
    content: Text(
      m is StateError
          ? m.message
          : m is String
          ? m
          : '요청을 처리하지 못했어요. 연결을 확인하고 다시 시도해 주세요.',
    ),
  ),
);
Future<T?> route<T>(BuildContext c, Widget p) =>
    Navigator.of(c).push<T>(MaterialPageRoute(builder: (_) => p));
void exitToMy(BuildContext context) =>
    Navigator.of(context).popUntil((route) => route.isFirst);
Widget photo(
  String? url, {
  double? width,
  double? height,
  BoxFit fit = BoxFit.contain,
}) => url == null || url.isEmpty
    ? SizedBox(
        width: width,
        height: height,
        child: const Icon(Icons.card_giftcard, color: primary),
      )
    : !url.startsWith('http') && !url.startsWith('data:')
    ? Image.asset(
        'assets/$url',
        width: width,
        height: height,
        fit: fit,
        errorBuilder: (_, _, _) => SizedBox(
          width: width,
          height: height,
          child: const Icon(Icons.card_giftcard, color: primary),
        ),
      )
    : Image.network(
        url,
        width: width,
        height: height,
        fit: fit,
        errorBuilder: (_, _, _) => SizedBox(
          width: width,
          height: height,
          child: const Icon(Icons.broken_image_outlined),
        ),
      );

class NButton extends StatelessWidget {
  const NButton(
    this.text,
    this.onPressed, {
    super.key,
    this.outlined = false,
    this.sticker = false,
  });
  final String text;
  final VoidCallback? onPressed;
  final bool outlined;
  final bool sticker;
  @override
  Widget build(BuildContext c) {
    final button = outlined
        ? OutlinedButton(onPressed: onPressed, child: Text(text))
        : FilledButton(
            onPressed: onPressed,
            style: sticker
                ? FilledButton.styleFrom(
                    elevation: 1,
                    shadowColor: const Color(0x2401422b),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(20),
                    ),
                  )
                : null,
            child: Text(text),
          );
    return SizedBox(
      height: 50,
      width: double.infinity,
      child: sticker
          ? StickerPress(enabled: onPressed != null, child: button)
          : button,
    );
  }
}

class StatusBadge extends StatelessWidget {
  const StatusBadge(
    this.row, {
    super.key,
    this.fontSize = 11,
    this.homeStyle = false,
  });
  final RecordData row;
  final double fontSize;
  final bool homeStyle;
  @override
  Widget build(BuildContext c) {
    final state = stateOf(row), standard = colorsForStatus(state);
    if (homeStyle) {
      return Text(
        state,
        style: TextStyle(
          fontSize: 14,
          fontWeight: FontWeight.w800,
          color: state == '진행 중'
              ? const Color(0xffb85f62)
              : standard.foreground,
          height: 1.4,
        ),
      );
    }
    final palette = homeStyle ? homeBadgePalette[state] : null;
    final background = palette?.$1 ?? standard.background;
    final foreground = palette?.$2 ?? standard.foreground;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(homeStyle ? 999 : 9),
        border: homeStyle
            ? Border.all(color: foreground.withValues(alpha: .24))
            : null,
      ),
      child: Text(
        stateOf(row),
        style: TextStyle(
          fontSize: fontSize,
          fontWeight: FontWeight.w700,
          color: foreground,
        ),
      ),
    );
  }
}

class GiveawayCard extends StatelessWidget {
  const GiveawayCard({
    super.key,
    required this.row,
    required this.data,
    required this.open,
    required this.wish,
    this.homeStyle = false,
    this.thumbnailTone,
  });
  final RecordData row;
  final NanumiData data;
  final VoidCallback open;
  final FutureOr<void> Function() wish;
  final bool homeStyle;
  final Color? thumbnailTone;
  @override
  Widget build(BuildContext c) => WishCardFeedback(
    radius: homeStyle ? 0 : 20,
    builder: (onGlow) => Card(
      color: homeStyle ? NanumiPalette.bg : null,
      surfaceTintColor: homeStyle ? Colors.transparent : null,
      elevation: homeStyle ? 0 : null,
      shape: homeStyle
          ? RoundedRectangleBorder(borderRadius: BorderRadius.zero)
          : null,
      shadowColor: homeStyle ? Colors.transparent : null,
      clipBehavior: Clip.antiAlias,
      margin: homeStyle ? EdgeInsets.zero : const EdgeInsets.only(bottom: 11),
      child: InkWell(
        borderRadius: BorderRadius.circular(homeStyle ? 0 : 20),
        onTap: open,
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 128),
          child: Padding(
            padding: homeStyle
                ? const EdgeInsets.symmetric(horizontal: 12, vertical: 14)
                : const EdgeInsets.all(11),
            child: Row(
              children: [
                if (homeStyle)
                  ListenableBuilder(
                    listenable: data,
                    builder: (context, _) => GiveawayEnvelope(
                      saved: data.wishes.contains(row['id']),
                      photo: photo(row['photo'], width: 70, height: 72),
                    ),
                  )
                else
                  ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: photo(row['photo'], width: 80, height: 80),
                  ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Padding(
                        padding: EdgeInsets.symmetric(
                          horizontal: homeStyle ? 8 : 0,
                        ),
                        child: StatusBadge(
                          row,
                          fontSize: 12,
                          homeStyle: homeStyle,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Padding(
                        padding: EdgeInsets.symmetric(
                          horizontal: homeStyle ? 8 : 0,
                        ),
                        child: Text(
                          row['name'],
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontWeight: FontWeight.w700,
                            fontSize: 16,
                            height: 1.35,
                            color: homeStyle ? homeInk : null,
                          ),
                        ),
                      ),
                      Container(
                        margin: EdgeInsets.only(top: homeStyle ? 3 : 0),
                        padding: EdgeInsets.symmetric(
                          horizontal: homeStyle ? 8 : 0,
                        ),
                        child: Text.rich(
                          TextSpan(
                            children: [
                              TextSpan(
                                text: '남은 수량 ',
                                style: TextStyle(
                                  color: homeStyle
                                      ? NanumiPalette.muted
                                      : primary,
                                  fontWeight: homeStyle
                                      ? FontWeight.w400
                                      : FontWeight.w700,
                                ),
                              ),
                              TextSpan(
                                text: '${row['remaining']}개',
                                style: TextStyle(
                                  color: homeStyle
                                      ? NanumiPalette.secondary
                                      : primary,
                                  fontWeight: homeStyle
                                      ? FontWeight.w800
                                      : FontWeight.w700,
                                ),
                              ),
                            ],
                          ),
                          style: TextStyle(
                            color: primary,
                            fontWeight: FontWeight.w700,
                            fontSize: homeStyle ? 14 : 16,
                            height: 1.35,
                          ),
                        ),
                      ),
                      const SizedBox(height: 3),
                      Padding(
                        padding: EdgeInsets.symmetric(
                          horizontal: homeStyle ? 8 : 0,
                        ),
                        child: Text(
                          row['nickname'],
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 13,
                            height: 1.4,
                            color: homeStyle ? homeMutedReadable : Colors.grey,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                Align(
                  alignment: Alignment.topRight,
                  child: NanumiWishButton(
                    key: ValueKey('wish-${row['id']}'),
                    saved: data.wishes.contains(row['id']),
                    onPressed: wish,
                    onGlow: onGlow,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}

class ErrorRetry extends StatelessWidget {
  const ErrorRetry(this.error, this.retry, {super.key});
  final Object error;
  final VoidCallback retry;
  @override
  Widget build(BuildContext c) => Center(
    child: Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Text('정보를 불러오지 못했어요.'),
          TextButton(onPressed: retry, child: const Text('다시 시도')),
        ],
      ),
    ),
  );
}
