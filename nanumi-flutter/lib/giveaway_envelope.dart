import 'app_palette.dart';

import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

/// The shallow pocket leaves most of the original goods photo visible.
class GiveawayEnvelope extends StatefulWidget {
  const GiveawayEnvelope({super.key, required this.photo, required this.saved});
  final Widget photo;
  final bool saved;

  @override
  State<GiveawayEnvelope> createState() => _GiveawayEnvelopeState();
}

class _GiveawayEnvelopeState extends State<GiveawayEnvelope>
    with SingleTickerProviderStateMixin {
  late final AnimationController motion = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 800),
    value: 1,
  );

  @override
  void didUpdateWidget(GiveawayEnvelope oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.saved &&
        !oldWidget.saved &&
        !MediaQuery.of(context).disableAnimations) {
      motion.forward(from: 0);
    } else if (!widget.saved) {
      motion.value = 1;
    }
  }

  @override
  void dispose() {
    motion.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => SizedBox(
    width: 78,
    height: 86,
    child: Stack(
      clipBehavior: Clip.none,
      children: [
        Positioned(
          left: 0,
          right: 0,
          bottom: 0,
          height: 60,
          child: DecoratedBox(
            decoration: BoxDecoration(
              color: NanumiPalette.surface,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: NanumiPalette.border),
            ),
          ),
        ),
        Positioned(
          left: 4,
          right: 4,
          top: 5,
          height: 72,
          child: AnimatedBuilder(
            animation: motion,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(10),
              child: ColoredBox(color: Colors.white, child: widget.photo),
            ),
            builder: (context, child) => Transform.translate(
              key: const ValueKey('envelope-photo-lift'),
              offset: Offset(
                0,
                MediaQuery.of(context).disableAnimations
                    ? 0
                    : -8 * math.sin(math.pi * motion.value),
              ),
              child: child,
            ),
          ),
        ),
        const Positioned(
          left: 0,
          right: 0,
          bottom: 0,
          height: 22,
          child: IgnorePointer(child: CustomPaint(painter: _EnvelopePocket())),
        ),
      ],
    ),
  );
}

class _EnvelopePocket extends CustomPainter {
  const _EnvelopePocket();

  @override
  void paint(Canvas canvas, Size size) {
    final rect = RRect.fromRectAndCorners(
      Offset.zero & size,
      topLeft: const Radius.circular(3),
      topRight: const Radius.circular(3),
      bottomLeft: const Radius.circular(10),
      bottomRight: const Radius.circular(10),
    );
    canvas.drawRRect(rect, Paint()..color = NanumiPalette.surface2);
    canvas.drawRRect(
      rect.deflate(.5),
      Paint()
        ..color = NanumiPalette.border
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1,
    );
    final fold = Path()
      ..moveTo(1, 3)
      ..lineTo(size.width / 2, 13)
      ..lineTo(size.width - 1, 3);
    canvas.drawPath(
      fold,
      Paint()
        ..color = NanumiPalette.border
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1,
    );
  }

  @override
  bool shouldRepaint(_EnvelopePocket oldDelegate) => false;
}
