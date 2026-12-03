import 'app_palette.dart';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_svg/flutter_svg.dart';

abstract final class StickerStyle {
  static const cardRadius = 24.0, smallRadius = 22.0, inputRadius = 18.0;
  static const duration = Duration(milliseconds: 190);
  static const green = NanumiPalette.secondary,
      selected = NanumiPalette.surface2,
      border = NanumiPalette.border,
      ink = NanumiPalette.secondary,
      muted = NanumiPalette.muted;
  static const shadow = BoxShadow(
    color: Color(0x1001422b),
    blurRadius: 10,
    offset: Offset(0, 3),
  );
}

class StickerSelection extends StatefulWidget {
  const StickerSelection({
    super.key,
    required this.selected,
    required this.child,
  });
  final bool selected;
  final Widget child;
  @override
  State<StickerSelection> createState() => _StickerSelectionState();
}

class _StickerSelectionState extends State<StickerSelection>
    with SingleTickerProviderStateMixin {
  late final AnimationController controller;
  late final Animation<double> scale;
  @override
  void initState() {
    super.initState();
    controller = AnimationController(
      vsync: this,
      duration: StickerStyle.duration,
      value: 1,
    );
    scale = TweenSequence<double>([
      TweenSequenceItem(tween: Tween(begin: .97, end: 1.025), weight: 55),
      TweenSequenceItem(tween: Tween(begin: 1.025, end: 1.0), weight: 45),
    ]).animate(CurvedAnimation(parent: controller, curve: Curves.easeOut));
  }

  @override
  void didUpdateWidget(StickerSelection oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.selected && !oldWidget.selected) controller.forward(from: 0);
    if (!widget.selected && oldWidget.selected) controller.value = 1;
  }

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => MediaQuery.of(context).disableAnimations
      ? widget.child
      : ScaleTransition(scale: scale, child: widget.child);
}

class StickerPress extends StatefulWidget {
  const StickerPress({super.key, required this.child, this.enabled = true});
  final Widget child;
  final bool enabled;
  @override
  State<StickerPress> createState() => _StickerPressState();
}

class _StickerPressState extends State<StickerPress> {
  bool pressed = false;
  @override
  Widget build(BuildContext context) => Listener(
    onPointerDown: (_) {
      if (widget.enabled) setState(() => pressed = true);
    },
    onPointerUp: (_) => setState(() => pressed = false),
    onPointerCancel: (_) => setState(() => pressed = false),
    child: AnimatedScale(
      scale: pressed && !MediaQuery.of(context).disableAnimations ? .98 : 1,
      duration: MediaQuery.of(context).disableAnimations
          ? Duration.zero
          : StickerStyle.duration,
      child: widget.child,
    ),
  );
}

class ArtistStickerCard extends StatelessWidget {
  const ArtistStickerCard({
    super.key,
    required this.agency,
    required this.name,
    required this.caption,
    required this.selected,
    required this.onTap,
  });
  final String agency, name, caption;
  final bool selected;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => StickerSelection(
    selected: selected,
    child: Semantics(
      button: true,
      selected: selected,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(StickerStyle.smallRadius),
          child: AnimatedContainer(
            duration: MediaQuery.of(context).disableAnimations
                ? Duration.zero
                : StickerStyle.duration,
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: selected ? StickerStyle.selected : Colors.white,
              borderRadius: BorderRadius.circular(StickerStyle.smallRadius),
              border: Border.all(
                color: selected
                    ? NanumiPalette.borderSelected
                    : StickerStyle.border,
                width: selected ? 2 : 1,
              ),
              boxShadow: const [StickerStyle.shadow],
            ),
            child: Stack(
              clipBehavior: Clip.none,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Padding(
                      padding: const EdgeInsets.only(right: 22),
                      child: Text(
                        agency,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 10,
                          color: StickerStyle.muted,
                          height: 1.2,
                        ),
                      ),
                    ),
                    Expanded(
                      child: Center(
                        child: FittedBox(
                          fit: BoxFit.scaleDown,
                          child: Text(
                            name,
                            maxLines: 1,
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 18,
                              color: StickerStyle.ink,
                            ),
                          ),
                        ),
                      ),
                    ),
                    Text(
                      caption,
                      maxLines: 1,
                      textAlign: TextAlign.center,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 10,
                        color: StickerStyle.muted,
                        height: 1.2,
                      ),
                    ),
                  ],
                ),
                if (selected)
                  Positioned(
                    right: -3,
                    top: -3,
                    child: ExcludeSemantics(
                      child: Container(width: 22, height: 22,
 decoration: const BoxDecoration(color: NanumiPalette.borderSelected, shape: BoxShape.circle),
 child: const Icon(Icons.check_rounded, size: 16, color: Colors.white)),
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
