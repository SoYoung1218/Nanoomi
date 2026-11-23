import 'package:material_ui/material_ui.dart';
import 'package:intl/intl.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:flutter/services.dart';

import 'dart:convert';

import 'data.dart';
import 'status_colors.dart';

const ink = Color(0xff303d35),
    primary = Color(green),
    cream = Color(0xfffff0d2),
    mint = Color(0xffa8d59b),
    paper = Color(0xfffffcf6),
    cloverSoft = Color(0xffdceecf),
    coral = Color(0xffed927c),
    sunlight = Color(0xfff4c86a);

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
  });
  final String title, date, venue, round;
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
              color: Color(0x24287347),
              blurRadius: 14,
              offset: Offset(0, 4),
            ),
          ],
        ),
        child: ClipPath(
          clipper: _TicketClipper(stubWidth),
          child: Material(
            color: primary,
            child: InkWell(
              onTap: onTap,
              child: IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      child: Stack(
                        children: [
                          const Positioned(
                            right: -12,
                            bottom: -22,
                            child: ExcludeSemantics(
                              child: Opacity(
                                opacity: .2,
                                child: Text(
                                  '🍀',
                                  style: TextStyle(fontSize: 94),
                                ),
                              ),
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.all(16),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Row(
                                  children: [
                                    Icon(
                                      Icons.confirmation_number_outlined,
                                      size: 14,
                                      color: Colors.white,
                                    ),
                                    SizedBox(width: 6),
                                    Expanded(
                                      child: Text(
                                        '선택한 공연',
                                        style: TextStyle(
                                          color: Colors.white,
                                          fontSize: 11,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 10),
                                Text(
                                  title,
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 17,
                                    height: 1.45,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  date,
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 13,
                                    height: 1.5,
                                  ),
                                ),
                                if (venue.isNotEmpty)
                                  Text(
                                    venue,
                                    style: const TextStyle(
                                      color: Color(0xffeff8e6),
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
                    Container(
                      width: stubWidth,
                      color: cream,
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
                                const ExcludeSemantics(
                                  child: Text(
                                    '🍀',
                                    style: TextStyle(fontSize: 23),
                                  ),
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  round,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  textAlign: TextAlign.center,
                                  style: const TextStyle(
                                    color: primary,
                                    fontSize: 19,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                const SizedBox(height: 8),
                                const Text(
                                  '회차 변경 ›',
                                  textAlign: TextAlign.center,
                                  style: TextStyle(
                                    color: Color(0xff506542),
                                    fontSize: 11,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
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
  const NButton(this.text, this.onPressed, {super.key, this.outlined = false});
  final String text;
  final VoidCallback? onPressed;
  final bool outlined;
  @override
  Widget build(BuildContext c) => SizedBox(
    height: 50,
    width: double.infinity,
    child: outlined
        ? OutlinedButton(onPressed: onPressed, child: Text(text))
        : FilledButton(onPressed: onPressed, child: Text(text)),
  );
}

class StatusBadge extends StatelessWidget {
  const StatusBadge(this.row, {super.key, this.fontSize = 11});
  final RecordData row;
  final double fontSize;
  @override
  Widget build(BuildContext c) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
    decoration: BoxDecoration(
      color: colorsForStatus(stateOf(row)).background,
      borderRadius: BorderRadius.circular(9),
    ),
    child: Text(
      stateOf(row),
      style: TextStyle(
        fontSize: fontSize,
        fontWeight: FontWeight.w700,
        color: colorsForStatus(stateOf(row)).foreground,
      ),
    ),
  );
}

class GiveawayCard extends StatelessWidget {
  const GiveawayCard({
    super.key,
    required this.row,
    required this.data,
    required this.open,
    required this.wish,
  });
  final RecordData row;
  final NanumiData data;
  final VoidCallback open, wish;
  @override
  Widget build(BuildContext c) => Card(
    margin: const EdgeInsets.only(bottom: 11),
    child: InkWell(
      borderRadius: BorderRadius.circular(20),
      onTap: open,
      child: ConstrainedBox(
        constraints: const BoxConstraints(minHeight: 128),
        child: Padding(
          padding: const EdgeInsets.all(11),
          child: Row(
            children: [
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
                    StatusBadge(row, fontSize: 12),
                    const SizedBox(height: 4),
                    Text(
                      row['name'],
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontWeight: FontWeight.w700,
                        fontSize: 16,
                        height: 1.35,
                      ),
                    ),
                    Text(
                      row['nickname'],
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 13,
                        height: 1.4,
                        color: Colors.grey,
                      ),
                    ),
                    Text(
                      '남은 수량 ${row['remaining']}개',
                      style: const TextStyle(
                        color: primary,
                        fontWeight: FontWeight.w700,
                        fontSize: 16,
                        height: 1.35,
                      ),
                    ),
                  ],
                ),
              ),
              Align(
                alignment: Alignment.topRight,
                child: IconButton(
                  tooltip: '찜하기',
                  onPressed: wish,
                  icon: Icon(
                    data.wishes.contains(row['id'])
                        ? Icons.favorite
                        : Icons.favorite_border,
                    color: primary,
                  ),
                ),
              ),
            ],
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
