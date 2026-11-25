import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

class TicketSnow extends StatefulWidget {
  const TicketSnow({super.key});
  @override
  State<TicketSnow> createState() => _TicketSnowState();
}

class _TicketSnowState extends State<TicketSnow>
    with SingleTickerProviderStateMixin {
  late final AnimationController motion = AnimationController(
    vsync: this,
    duration: const Duration(seconds: 9),
  );
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.of(context).disableAnimations || !TickerMode.of(context)) {
      motion.stop();
    } else if (!motion.isAnimating) {
      motion.repeat();
    }
  }

  @override
  void dispose() {
    motion.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => IgnorePointer(
    child: ExcludeSemantics(
      child: ClipRect(child: CustomPaint(painter: _SnowPainter(motion))),
    ),
  );
}

class _SnowPainter extends CustomPainter {
  _SnowPainter(this.motion) : super(repaint: motion);
  final Animation<double> motion;
  @override
  void paint(Canvas canvas, Size size) {
    const xs = [.05, .14, .24, .33, .43, .52, .62, .71, .81, .90, .97];
    for (var i = 0; i < xs.length; i++) {
      final t = (motion.value + i * .091) % 1;
      final x = size.width * xs[i] + math.sin(t * math.pi * 2 + i) * 3;
      canvas.drawCircle(
        Offset(x, t * (size.height + 12) - 6),
        i.isEven ? 2.0 : 2.5,
        Paint()..color = const Color(0xfffbfbf9).withValues(alpha: .8),
      );
    }
  }

  @override
  bool shouldRepaint(_SnowPainter oldDelegate) => oldDelegate.motion != motion;
}
