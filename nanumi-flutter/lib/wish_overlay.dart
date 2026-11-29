import 'dart:math' as math;

import 'package:shared_preferences/shared_preferences.dart';

import 'package:material_ui/material_ui.dart';

enum NanumiSeason { spring, summer, autumn, winter }

/// Shared preference drives the detail effect without changing status colours.
abstract final class NanumiSeasonSettings {
  static final current = ValueNotifier<NanumiSeason>(NanumiSeason.winter);
  static Future<void> load() async {
    final prefs = await SharedPreferences.getInstance();
    final name = prefs.getString('nanumi-season');
    current.value =
        NanumiSeason.values
            .where((season) => season.name == name)
            .firstOrNull ??
        NanumiSeason.winter;
  }

  static Future<void> select(NanumiSeason season) async {
    final prefs = await SharedPreferences.getInstance();
    final saved = await prefs.setString('nanumi-season', season.name);
    if (!saved) throw StateError('계절 설정을 저장하지 못했어요.');
    current.value = season;
  }
}

/// Seasonal decoration only. Giveaway status colours do not belong here.
@immutable
class NanumiSeasonTheme extends ThemeExtension<NanumiSeasonTheme> {
  const NanumiSeasonTheme({required this.season});
  final NanumiSeason season;
  static NanumiSeason of(BuildContext context) =>
      Theme.of(context).extension<NanumiSeasonTheme>()?.season ??
      NanumiSeason.winter;
  @override
  NanumiSeasonTheme copyWith({NanumiSeason? season}) =>
      NanumiSeasonTheme(season: season ?? this.season);
  @override
  NanumiSeasonTheme lerp(covariant NanumiSeasonTheme? other, double t) =>
      t < .5 ? this : other ?? this;
}

/// Paints a short, non-interactive burst in root-overlay coordinates.
class WishOverlayPainter extends CustomPainter {
  WishOverlayPainter({
    required this.motion,
    required this.origin,
    required this.season,
    required this.adding,
  }) : super(repaint: motion);
  final Animation<double> motion;
  final Offset origin;
  final NanumiSeason season;
  final bool adding;
  @override
  void paint(Canvas canvas, Size size) {
    final t = motion.value;
    final count = !adding
        ? 3
        : switch (season) {
            NanumiSeason.spring => 3,
            NanumiSeason.summer => 2,
            NanumiSeason.autumn => 1,
            NanumiSeason.winter => 5,
          };
    final color = switch (season) {
      NanumiSeason.spring => const Color(0xffe7a6b5),
      NanumiSeason.summer => const Color(0xff70b6c9),
      NanumiSeason.autumn => const Color(0xffc9a227),
      NanumiSeason.winter => const Color(0xffa3161a),
    };
    canvas.save();
    canvas.clipRect(Offset.zero & size);
    for (var i = 0; i < count; i++) {
      final p = ((t - i * .06) / (1 - i * .06)).clamp(0.0, 1.0);
      if (p == 0 || p == 1) continue;
      final direction = count == 1 ? -.5 : -1.0 + 2 * i / (count - 1);
      final x =
          direction *
          (adding ? math.min(size.width * .28, 130.0) : 24) *
          Curves.easeOut.transform(p);
      final y = adding
          ? -math.sin(p * math.pi * .8) * (48 + i * 10) + p * p * 24
          : p * 30;
      final alpha = (math.sin(p * math.pi) * (adding ? .85 : .5)).clamp(
        0.0,
        1.0,
      );
      final paint = Paint()..color = color.withValues(alpha: alpha);
      canvas.save();
      // App-bar buttons need the burst below them to remain visible.
      final visibleY = adding && origin.dy < 100 ? -y : y;
      canvas.translate(origin.dx + x, origin.dy + visibleY);
      canvas.rotate(direction * p * .8);
      canvas.scale(adding ? 1.0 : .5);
      final path = Path();
      if (!adding) {
        canvas.drawCircle(Offset.zero, 2.5 * (1 - p), paint);
      } else if (season == NanumiSeason.summer) {
        path.moveTo(0, -8);
        path.cubicTo(-2, -3, -6, 1, -6, 4);
        path.cubicTo(-6, 12, 6, 12, 6, 4);
        path.cubicTo(6, 1, 2, -3, 0, -8);
        canvas.drawPath(path, paint);
      } else if (season == NanumiSeason.spring ||
          season == NanumiSeason.autumn) {
        path.moveTo(-6, 7);
        path.cubicTo(-12, -6, 0, -12, 8, -7);
        path.cubicTo(12, 5, 2, 12, -6, 7);
        canvas.drawPath(path, paint);
        if (season == NanumiSeason.autumn) {
          canvas.drawLine(
            const Offset(-5, 6),
            const Offset(5, -5),
            Paint()
              ..color = const Color(0xff7a4a24).withValues(alpha: alpha)
              ..strokeWidth = 1,
          );
        }
      } else {
        path.moveTo(0, 8);
        path.cubicTo(-18, -3, -6, -13, 0, -5);
        path.cubicTo(6, -13, 18, -3, 0, 8);
        canvas.drawPath(path, paint);
      }
      canvas.restore();
    }
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant WishOverlayPainter old) =>
      old.origin != origin ||
      old.season != season ||
      old.adding != adding ||
      old.motion != motion;
}
