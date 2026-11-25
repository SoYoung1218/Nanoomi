import 'app_palette.dart';

import 'package:material_ui/material_ui.dart';

/// Keeps the stub's layout fixed while the old round tears away and is replaced.
class TicketStubTear extends StatefulWidget {
  const TicketStubTear({
    super.key,
    required this.signature,
    required this.round,
    required this.width,
    required this.builder,
    this.tearToken = 0,
  });
  final String signature, round;
  final int tearToken;
  final double width;
  final Widget Function(String round) builder;

  @override
  State<TicketStubTear> createState() => _TicketStubTearState();
}

class _TicketStubTearState extends State<TicketStubTear>
    with SingleTickerProviderStateMixin {
  late final AnimationController motion = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1100),
    value: 1,
  );
  String? previousRound;

  @override
  void didUpdateWidget(TicketStubTear oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.tearToken == oldWidget.tearToken) {
      if (widget.signature != oldWidget.signature) motion.value = 1;
      return;
    }
    previousRound = motion.value < .76
        ? previousRound ?? oldWidget.round
        : oldWidget.round;
    if (MediaQuery.of(context).disableAnimations) {
      motion.value = 1;
    } else {
      motion.forward(from: 0);
    }
  }

  @override
  void dispose() {
    motion.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => SizedBox(
    width: widget.width,
    child: ColoredBox(
      color: NanumiPalette.homeBg,
      child: AnimatedBuilder(
        animation: motion,
        builder: (context, _) {
          final t = MediaQuery.of(context).disableAnimations
              ? 1.0
              : motion.value;
          final outgoing = t < .76;
          final p = outgoing ? t / .76 : (t - .76) / .24;
          final opacity = outgoing
              ? (1 - ((p - .65) / .35).clamp(0, 1)).toDouble()
              : p;
          return Transform.translate(
            key: const ValueKey('ticket-stub-motion'),
            offset: outgoing
                ? Offset(30 * p * p, 24 * p * p)
                : Offset(10 * (1 - p), 0),
            child: Transform.rotate(
              angle: outgoing ? .3 * p : 0,
              alignment: Alignment.topLeft,
              child: Opacity(
                opacity: opacity.clamp(0, 1),
                child: ClipPath(
                  clipper: outgoing ? const _TornStubEdge() : null,
                  child: widget.builder(
                    outgoing ? previousRound ?? widget.round : widget.round,
                  ),
                ),
              ),
            ),
          );
        },
      ),
    ),
  );
}

class _TornStubEdge extends CustomClipper<Path> {
  const _TornStubEdge();
  @override
  Path getClip(Size size) {
    final path = Path()
      ..moveTo(0, 0)
      ..lineTo(size.width, 0)
      ..lineTo(size.width, size.height)
      ..lineTo(0, size.height);
    for (double y = size.height - 6; y > 0; y -= 12) {
      path.lineTo(5, y);
      path.lineTo(0, (y - 6).clamp(0, size.height));
    }
    return path..close();
  }

  @override
  bool shouldReclip(_TornStubEdge oldClipper) => false;
}
