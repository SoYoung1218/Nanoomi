import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_svg/flutter_svg.dart';

class NanumiWishButton extends StatefulWidget {
  const NanumiWishButton({
    super.key,
    required this.saved,
    required this.onPressed,
    this.onGlow,
  });
  final bool saved;
  final FutureOr<void> Function() onPressed;
  final ValueChanged<double?>? onGlow;
  @override
  State<NanumiWishButton> createState() => _NanumiWishButtonState();
}

class _NanumiWishButtonState extends State<NanumiWishButton>
    with SingleTickerProviderStateMixin {
  late final AnimationController motion;
  bool pending = false, played = false, adding = true, reduced = false;
  @override
  void initState() {
    super.initState();
    motion = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 420),
    );
    motion.addStatusListener((status) {
      if (status == AnimationStatus.completed && mounted) {
        widget.onGlow?.call(null);
        setState(() {});
      }
    });
    motion.addListener(() {
      if (adding && !reduced && motion.isAnimating) {
        widget.onGlow?.call(motion.value);
      }
    });
  }

  void play() {
    if (played) return;
    played = true;
    adding = widget.saved;
    reduced = MediaQuery.of(context).disableAnimations;
    motion.duration = Duration(
      milliseconds: reduced
          ? 120
          : adding
          ? 420
          : 300,
    );
    motion.forward(from: 0);
  }

  @override
  void didUpdateWidget(NanumiWishButton oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (pending && oldWidget.saved != widget.saved) play();
  }

  Future<void> press() async {
    if (pending || motion.isAnimating) return;
    final before = widget.saved;
    setState(() {
      pending = true;
      played = false;
    });
    try {
      await widget.onPressed();
      await WidgetsBinding.instance.endOfFrame;
      if (mounted && widget.saved != before) play();
    } finally {
      if (mounted) setState(() => pending = false);
    }
  }

  @override
  void dispose() {
    motion.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => SizedBox.square(
    dimension: 44,
    child: AnimatedBuilder(
      animation: motion,
      builder: (context, _) {
        final t = motion.value;
        final active = motion.isAnimating;
        final scale = !active
            ? 1.0
            : reduced
            ? .98 + .02 * t
            : adding
            ? (t < .45 ? .82 + .42 * t / .45 : 1.24 - .24 * (t - .45) / .55)
            : (t < .4 ? 1 - .2 * t / .4 : .8 + .2 * (t - .4) / .6);
        return Stack(
          clipBehavior: Clip.none,
          children: [
            IconButton(
              tooltip: widget.saved ? '찜 해제' : '찜하기',
              onPressed: pending || active ? null : press,
              padding: const EdgeInsets.all(7),
              style: IconButton.styleFrom(
                backgroundColor: Colors.transparent,
                disabledBackgroundColor: Colors.transparent,
                elevation: 0,
                shape: const CircleBorder(),
              ),
              icon: Transform.scale(
                scale: scale,
                child: Opacity(
                  opacity: active && reduced ? .65 + .35 * t : 1,
                  child: Stack(
                    children: [
                      SvgPicture.asset(
                        'assets/ui-heart.svg',
                        width: 30,
                        height: 30,
                      ),
                      if (widget.saved || active && !adding)
                        Opacity(
                          opacity: active && !adding ? 1 - t : 1,
                          child: SvgPicture.asset(
                            'assets/ui-heart-saved.svg',
                            width: 30,
                            height: 30,
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ),
            if (active && !reduced && (!adding || widget.onGlow == null))
              Positioned.fill(
                key: const ValueKey('wish-particles'),
                child: IgnorePointer(
                  child: CustomPaint(painter: _WishParticles(t, adding)),
                ),
              ),
          ],
        );
      },
    ),
  );
}

/// Caches the card child while only its outline is repainted during a wish.
class WishCardFeedback extends StatefulWidget {
  const WishCardFeedback({
    super.key,
    required this.radius,
    required this.builder,
  });
  final double radius;
  final Widget Function(ValueChanged<double?> onGlow) builder;
  @override
  State<WishCardFeedback> createState() => _WishCardFeedbackState();
}

class _WishCardFeedbackState extends State<WishCardFeedback> {
  final progress = ValueNotifier<double?>(null);
  void update(double? value) {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) progress.value = value;
    });
  }

  @override
  void dispose() {
    progress.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ValueListenableBuilder<double?>(
    valueListenable: progress,
    child: widget.builder(update),
    builder: (context, value, child) {
      final intensity = value == null
          ? 0.0
          : value < .5
          ? value * 2
          : (1 - value) * 2;
      return Stack(
        children: [
          child!,
          if (value != null && value > 0 && value < 1)
            Positioned.fill(
              bottom: 11,
              child: IgnorePointer(
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(widget.radius),
                  child: CustomPaint(
                    key: const ValueKey('wish-card-particles'),
                    painter: _WishParticles(value, true, fromCard: true),
                  ),
                ),
              ),
            ),
          if (intensity > 0)
            Positioned.fill(
              bottom: 11,
              child: IgnorePointer(
                child: DecoratedBox(
                  key: const ValueKey('wish-card-glow'),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(widget.radius),
                    border: Border.all(
                      color: const Color(0xffefb4c7)
                          .withValues(alpha: intensity),
                      width: 1.5,
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: const Color(0xfff7cad8)
                            .withValues(alpha: intensity * .35),
                        blurRadius: 8,
                        spreadRadius: 1,
                      ),
                    ],
                  ),
                ),
              ),
            ),
        ],
      );
    },
  );
}

class _WishParticles extends CustomPainter {
  _WishParticles(this.progress, this.adding, {this.fromCard = false});
  final double progress;
  final bool adding;
  final bool fromCard;
  @override
  void paint(Canvas canvas, Size size) {
    const spread = [
      Offset(-9, -16),
      Offset(-25, -10),
      Offset(-42, 3),
      Offset(-37, 25),
      Offset(-18, 38),
      Offset(-3, 24),
      Offset(-46, 32),
    ];
    const fall = [Offset(-8, 15), Offset(-20, 27), Offset(-3, 34)];
    const rise = [
      Offset(-10, -62),
      Offset(8, -88),
      Offset(-6, -70),
      Offset(12, -92),
      Offset(-8, -76),
      Offset(-4, -58),
      Offset(5, -68),
    ];
    const origins = [.42, .54, .66, .79, .90, .70, .88];
    final points = adding ? (fromCard ? rise : spread) : fall;
    for (var i = 0; i < points.length; i++) {
      final paint = Paint()
        ..color =
            (i == 6 || !adding && i.isEven
                    ? const Color(0xfff4c86a)
                    : const Color(0xffe995b2))
                .withValues(
                  alpha: (progress < .15 ? progress / .15 : 1 - progress) * .85,
                );
      final origin = fromCard
          ? Offset(size.width * origins[i], size.height - 10)
          : size.center(Offset.zero);
      final delta = fromCard
          ? Offset(
              points[i].dx,
              points[i].dy * (size.height / 128).clamp(.25, 1.5),
            )
          : points[i];
      final position = origin + delta * Curves.easeOut.transform(progress);
      canvas.save();
      canvas.translate(position.dx, position.dy);
      final scale = fromCard
          ? (i == 6
                    ? 9.0
                    : i.isEven
                    ? 15.0
                    : 11.0) *
                (.9 - .15 * progress)
          : (i.isEven ? 8.0 : 6.0) * (.75 - .25 * progress);
      canvas.scale(scale / 12);
      canvas.translate(-6, -6);
      final shape = Path();
      if (i == 6 || !adding) {
        shape.moveTo(6, 0);
        shape.lineTo(7.7, 4.3);
        shape.lineTo(12, 6);
        shape.lineTo(7.7, 7.7);
        shape.lineTo(6, 12);
        shape.lineTo(4.3, 7.7);
        shape.lineTo(0, 6);
        shape.lineTo(4.3, 4.3);
        shape.close();
      } else {
        shape.moveTo(6, 10.5);
        shape.cubicTo(4.5, 9.3, 1, 6.8, 1, 3.8);
        shape.cubicTo(1, .6, 4.6, .2, 6, 2.3);
        shape.cubicTo(7.4, .2, 11, .6, 11, 3.8);
        shape.cubicTo(11, 6.8, 7.5, 9.3, 6, 10.5);
        shape.close();
      }
      canvas.drawPath(shape, paint);
      canvas.restore();
    }
  }

  @override
  bool shouldRepaint(_WishParticles oldDelegate) =>
      progress != oldDelegate.progress ||
      adding != oldDelegate.adding ||
      fromCard != oldDelegate.fromCard;
}
