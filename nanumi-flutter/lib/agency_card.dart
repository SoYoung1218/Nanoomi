import 'app_palette.dart';

import 'package:material_ui/material_ui.dart';

import 'sticker_styles.dart';

import 'package:flutter_svg/flutter_svg.dart';

/// The clover denotes a saved interest; the outline and check denote a filter.
class NanumiAgencyCard extends StatelessWidget {
  const NanumiAgencyCard({
    super.key,
    required this.name,
    required this.favorite,
    required this.selected,
    required this.logo,
    required this.onTap,
  });

  final String name;
  final bool favorite, selected;
  final Widget logo;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final reduceMotion = MediaQuery.of(context).disableAnimations;
    final duration = reduceMotion ? Duration.zero : StickerStyle.duration;
    return Padding(
      padding: const EdgeInsets.only(right: 8, top: 4, bottom: 4),
      child: Semantics(
        button: true,
        selected: selected,
        label: '$name${favorite ? ' · 관심 등록' : ''}',
        child: StickerSelection(
          selected: false,
          child: AnimatedScale(
            scale: 1,
            duration: duration,
            child: AnimatedContainer(
              key: ValueKey('agency-surface-$name'),
              duration: duration,
              width: 84,
              height: 86,
              decoration: BoxDecoration(
                color: favorite ? NanumiPalette.surface : Colors.white,
                borderRadius: BorderRadius.circular(22),
                border: Border.all(
                  color: selected
                      ? NanumiPalette.borderSelected
                      : NanumiPalette.border,
                  width: selected ? 2.5 : 1,
                ),
              ),
              child: InkWell(
                onTap: onTap,
                borderRadius: BorderRadius.circular(22),
                child: Stack(
                  children: [
                    Center(
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(8, 18, 8, 7),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              name,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 14,
                                height: 1.15,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            const SizedBox(height: 5),
                            SizedBox(
                              width: 64,
                              height: 26,
                              child: FittedBox(
                                fit: BoxFit.contain,
                                child: logo,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    Positioned(
                      top: 3,
                      left: 3,
                      child: AnimatedSwitcher(
                        duration: duration,
                        transitionBuilder: (child, animation) =>
                            ScaleTransition(
                              scale: animation,
                              child: FadeTransition(
                                opacity: animation,
                                child: child,
                              ),
                            ),
                        child: favorite
                            ? Container(
                                key: const ValueKey('agency-favorite'),
                                width: 16,
                                height: 16,
                                alignment: Alignment.center,
                                decoration: BoxDecoration(
                                  color: Colors.transparent,
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: ExcludeSemantics(
                                  child: SvgPicture.asset(
                                    'assets/ui-snowflake.svg',
                                    width: 13,
                                    height: 13,
                                  ),
                                ),
                              )
                            : const SizedBox.shrink(),
                      ),
                    ),
                    Positioned(
                      top: 3,
                      right: 3,
                      child: AnimatedSwitcher(
                        duration: duration,
                        child: selected
                            ? const Icon(
                                Icons.check_circle,
                                key: ValueKey('agency-selected'),
                                size: 15,
                                color: StickerStyle.green,
                              )
                            : const SizedBox.shrink(),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
