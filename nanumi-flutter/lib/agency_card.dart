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
          selected: selected,
          child: AnimatedScale(
            scale: selected && !reduceMotion ? 1.025 : 1,
            duration: duration,
            child: AnimatedContainer(
              key: ValueKey('agency-surface-$name'),
              duration: duration,
              width: 112,
              height: 50,
              decoration: BoxDecoration(
                color: selected
                    ? const Color(0xffe2f1dc)
                    : favorite
                    ? const Color(0xfff0f7ed)
                    : selected
                    ? const Color(0xfffffbf2)
                    : Colors.white,
                borderRadius: BorderRadius.circular(25),
                border: Border.all(
                  color: selected
                      ? StickerStyle.green
                      : const Color(0xffdce4db),
                  width: selected ? 2.5 : 1,
                ),
                boxShadow: selected
                    ? const [
                        BoxShadow(
                          color: Color(0x24287347),
                          blurRadius: 7,
                          offset: Offset(0, 3),
                        ),
                      ]
                    : null,
              ),
              child: InkWell(
                onTap: onTap,
                borderRadius: BorderRadius.circular(16),
                child: Stack(
                  children: [
                    Center(
                      child: Padding(
                        padding: const EdgeInsets.all(8),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            SizedBox(
                              width: 26,
                              height: 22,
                              child: FittedBox(
                                fit: BoxFit.contain,
                                child: logo,
                              ),
                            ),
                            const SizedBox(width: 5),
                            Flexible(
                              child: Text(
                                name,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.bold,
                                ),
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
                        child: favorite
                            ? Container(
                                key: const ValueKey('agency-favorite'),
                                width: 16,
                                height: 16,
                                alignment: Alignment.center,
                                decoration: BoxDecoration(
                                  color: const Color(0xffe0efd9),
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: ExcludeSemantics(
                                  child: SvgPicture.asset(
                                    'assets/ui-clover.svg',
                                    width: 12,
                                    height: 12,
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
