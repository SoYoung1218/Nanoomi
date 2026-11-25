import 'app_palette.dart';

import 'dart:math' as math;

import 'package:flutter/gestures.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_svg/flutter_svg.dart';

/// Native touch scrolling plus primary-mouse dragging; the scroll gesture arena
/// cancels card taps once a drag wins.
class ArtistDragRail extends StatelessWidget {
  const ArtistDragRail({super.key, required this.children, this.height = 85});
  final List<Widget> children;
  final double height;
  @override
  Widget build(BuildContext context) => SizedBox(
    height: height,
    child: ScrollConfiguration(
      behavior: const MaterialScrollBehavior().copyWith(
        dragDevices: {
          PointerDeviceKind.touch,
          PointerDeviceKind.mouse,
          PointerDeviceKind.stylus,
          PointerDeviceKind.trackpad,
        },
      ),
      child: ListView(
        padding: EdgeInsets.zero,
        scrollDirection: Axis.horizontal,
        children: children,
      ),
    ),
  );
}

/// Animates painted content only: its size and neighbours never move.
class WorldEntrance extends StatefulWidget {
  const WorldEntrance({
    super.key,
    required this.child,
    this.signature,
    this.delay = 0,
  });
  final Widget child;
  final Object? signature;
  final int delay;
  @override
  State<WorldEntrance> createState() => _WorldEntranceState();
}

class _WorldEntranceState extends State<WorldEntrance>
    with SingleTickerProviderStateMixin {
  late final AnimationController motion = AnimationController(
    vsync: this,
    duration: Duration(milliseconds: 320 + widget.delay),
    value: widget.signature == null ? 0 : 1,
  )..forward();
  @override
  void didUpdateWidget(WorldEntrance oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.signature != oldWidget.signature &&
        !MediaQuery.of(context).disableAnimations) {
      motion.forward(from: 0);
    }
  }

  @override
  void dispose() {
    motion.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (MediaQuery.of(context).disableAnimations) return widget.child;
    return AnimatedBuilder(
      animation: motion,
      child: widget.child,
      builder: (context, child) {
        final start = widget.delay / (320 + widget.delay);
        final t = Curves.easeOut.transform(
          ((motion.value - start) / (1 - start)).clamp(0.0, 1.0),
        );
        return Opacity(
          opacity: t,
          child: Transform.translate(
            offset: Offset(0, 8 * (1 - t)),
            child: child,
          ),
        );
      },
    );
  }
}

class LivingNumi extends StatefulWidget {
  const LivingNumi({super.key});
  @override
  State<LivingNumi> createState() => _LivingNumiState();
}

class _LivingNumiState extends State<LivingNumi>
    with TickerProviderStateMixin, WidgetsBindingObserver {
  late final AnimationController float = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 3600),
  );
  late final AnimationController tap = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 500),
  );
  bool foreground = true;
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    tap.addStatusListener((status) {
      if (status == AnimationStatus.completed && mounted) setState(() {});
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    updateMotion();
  }

  void updateMotion() {
    final enabled =
        foreground &&
        TickerMode.valuesOf(context).enabled &&
        !MediaQuery.of(context).disableAnimations;
    if (enabled && !float.isAnimating) {
      float.repeat();
    } else if (!enabled) {
      float.stop();
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    foreground = state == AppLifecycleState.resumed;
    if (mounted) updateMotion();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    float.dispose();
    tap.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final reduced = MediaQuery.of(context).disableAnimations;
    return Semantics(
      button: true,
      label: '나누미 마스코트와 인사하기',
      child: GestureDetector(
        onTap: reduced ? () {} : () => tap.forward(from: 0),
        child: SizedBox(
          width: 88,
          height: 96,
          child: AnimatedBuilder(
            animation: Listenable.merge([float, tap]),
            builder: (context, _) {
              final t = tap.value;
              final bounce = tap.isAnimating ? -8 * math.sin(t * math.pi) : 0.0;
              final y = reduced
                  ? 0.0
                  : -2 + 2 * math.cos(float.value * 2 * math.pi) + bounce;
              return Stack(
                clipBehavior: Clip.none,
                children: [
                  Transform.translate(
                    offset: Offset(0, y),
                    child: Image.asset(
                      'assets/nanumi-welcome.png',
                      width: 84,
                      height: 92,
                      fit: BoxFit.contain,
                    ),
                  ),
                  for (var i = 0; i < 3; i++)
                    Positioned(
                      left: [0.0, 76.0, 78.0][i],
                      top: [17.0, 5.0, 76.0][i],
                      child: Opacity(
                        opacity: reduced
                            ? .7
                            : .35 +
                                  .5 *
                                      (1 +
                                          math.sin(
                                            float.value * 2 * math.pi + i * 2,
                                          )) /
                                      2,
                        child: Icon(
                          Icons.auto_awesome_rounded,
                          size: 12,
                          color: i == 1
                              ? const Color(0xffcbb5e7)
                              : NanumiPalette.accent,
                        ),
                      ),
                    ),
                  if (!reduced && tap.isAnimating)
                    for (var i = 0; i < 6; i++)
                      Positioned(
                        left: 38 + 30 * t * math.cos(i * math.pi / 3),
                        top: 45 + 30 * t * math.sin(i * math.pi / 3),
                        child: IgnorePointer(
                          child: Opacity(
                            opacity: (1 - t).clamp(0.0, 1.0),
                            child: SvgPicture.asset(
                              'assets/ui-clover.svg',
                              width: 13,
                              height: 13,
                            ),
                          ),
                        ),
                      ),
                ],
              );
            },
          ),
        ),
      ),
    );
  }
}
