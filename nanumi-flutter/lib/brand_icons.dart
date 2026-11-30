import 'wish_overlay.dart';
import 'app_palette.dart';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_svg/flutter_svg.dart';

class NanumiIcon extends StatefulWidget {
  const NanumiIcon({
    super.key,
    required this.name,
    this.selected = false,
    this.size = 24,
  });
  final String name;
  final bool selected;
  final double size;
  @override
  State<NanumiIcon> createState() => _NanumiIconState();
}

class _NanumiIconState extends State<NanumiIcon>
    with SingleTickerProviderStateMixin {
  late final AnimationController controller;
  late final Animation<double> pop;
  @override
  void initState() {
    super.initState();
    controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 260),
    );
    pop = TweenSequence<double>([
      TweenSequenceItem(
        tween: Tween(
          begin: .88,
          end: 1.12,
        ).chain(CurveTween(curve: Curves.easeOut)),
        weight: 55,
      ),
      TweenSequenceItem(
        tween: Tween(
          begin: 1.12,
          end: 1.0,
        ).chain(CurveTween(curve: Curves.easeOut)),
        weight: 45,
      ),
    ]).animate(controller);
    if (['home', 'map', 'heart', 'my'].contains(widget.name) &&
        widget.selected) {
      controller.forward();
    }
  }

  @override
  void didUpdateWidget(NanumiIcon oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (['home', 'map', 'heart', 'my'].contains(widget.name) &&
        widget.selected &&
        !oldWidget.selected) {
      controller.forward(from: 0);
    }
  }

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final spring =
        NanumiSeasonTheme.of(context) == NanumiSeason.spring &&
        ['map', 'heart'].contains(widget.name);
    final variant =
        widget.selected && (['home', 'heart'].contains(widget.name) || spring)
        ? '-active'
        : '';
    final image = ExcludeSemantics(
      child: SvgPicture.asset(
        'assets/ui-${spring ? 'spring-' : ''}${widget.name}$variant.svg',
        width: widget.size,
        height: widget.size,
      ),
    );
    if (!['home', 'map', 'heart', 'my'].contains(widget.name) ||
        !widget.selected ||
        MediaQuery.of(context).disableAnimations) {
      return image;
    }
    return ScaleTransition(scale: pop, child: image);
  }
}

class NanumiWriteButton extends StatefulWidget {
  const NanumiWriteButton({super.key, required this.onPressed});
  final VoidCallback onPressed;
  @override
  State<NanumiWriteButton> createState() => _NanumiWriteButtonState();
}

class _NanumiWriteButtonState extends State<NanumiWriteButton> {
  bool hovered = false, pressed = false;
  @override
  Widget build(BuildContext context) {
    final reduced = MediaQuery.of(context).disableAnimations;
    return SizedBox.square(
      dimension: 48,
      child: Center(
        child: MouseRegion(
          cursor: SystemMouseCursors.click,
          onEnter: (_) => setState(() => hovered = true),
          onExit: (_) => setState(() {
            hovered = false;
            pressed = false;
          }),
          child: Listener(
            onPointerDown: (_) => setState(() => pressed = true),
            onPointerUp: (_) => setState(() => pressed = false),
            onPointerCancel: (_) => setState(() => pressed = false),
            child: AnimatedScale(
              scale: reduced
                  ? 1
                  : pressed
                  ? .94
                  : hovered
                  ? 1.05
                  : 1,
              duration: Duration(milliseconds: reduced ? 0 : 150),
              child: IconButton(
                tooltip: '나눔글 작성',
                onPressed: widget.onPressed,
                style: IconButton.styleFrom(
                  backgroundColor: NanumiPalette.secondary,
                  fixedSize: const Size.square(44),
                  padding: const EdgeInsets.all(10),
                  shape: const CircleBorder(),
                ),
                icon: TweenAnimationBuilder<double>(
                  tween: Tween(end: pressed ? -.12 : 0),
                  duration: Duration(milliseconds: reduced ? 0 : 180),
                  builder: (context, angle, child) =>
                      Transform.rotate(angle: angle, child: child),
                  child: const NanumiIcon(name: 'write'),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
