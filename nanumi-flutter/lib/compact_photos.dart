import 'app_palette.dart';

import 'package:material_ui/material_ui.dart';

import 'ui.dart';

/// One selected image, followed by wrapping photo buttons. The page owns scrolling.
class CompactPhotoGallery extends StatefulWidget {
  const CompactPhotoGallery({
    super.key,
    required this.urls,
    required this.label,
  });
  final List<String> urls;
  final String label;
  @override
  State<CompactPhotoGallery> createState() => _CompactPhotoGalleryState();
}

class _CompactPhotoGalleryState extends State<CompactPhotoGallery> {
  int selected = 0;
  @override
  Widget build(BuildContext context) {
    if (widget.urls.isEmpty) return const SizedBox.shrink();
    final index = selected.clamp(0, widget.urls.length - 1);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(18),
          child: ColoredBox(
            color: NanumiPalette.surface,
            child: InkWell(
              onTap: () => showDialog(
                context: context,
                builder: (context) => Dialog(
                  child: InteractiveViewer(
                    minScale: 1,
                    maxScale: 5,
                    child: photo(widget.urls[index]),
                  ),
                ),
              ),
              child: Semantics(
                label: '${widget.label} 사진 ${index + 1} 확대',
                button: true,
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxHeight: 250),
                  child: SizedBox(
                    width: double.infinity,
                    child: photo(widget.urls[index]),
                  ),
                ),
              ),
            ),
          ),
        ),
        if (widget.urls.length > 1) ...[
          const SizedBox(height: 8),
          Wrap(
            spacing: 7,
            runSpacing: 7,
            children: [
              for (var i = 0; i < widget.urls.length; i++)
                Semantics(
                  button: true,
                  selected: i == index,
                  label: '사진 ${i + 1} 선택',
                  child: InkWell(
                    onTap: () => setState(() => selected = i),
                    borderRadius: BorderRadius.circular(11),
                    child: Container(
                      key: ValueKey('photo-choice-$i'),
                      width: 52,
                      height: 52,
                      padding: const EdgeInsets.all(2),
                      decoration: BoxDecoration(
                        color: NanumiPalette.surface,
                        borderRadius: BorderRadius.circular(11),
                        border: Border.all(
                          color: i == index ? primary : const Color(0xffd9e5d6),
                          width: i == index ? 2 : 1,
                        ),
                      ),
                      child: ExcludeSemantics(
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(8),
                          child: photo(widget.urls[i]),
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ],
      ],
    );
  }
}

/// A non-scrolling grid that keeps photo delete and long-press reorder actions.
class CompactPhotoGrid extends StatelessWidget {
  const CompactPhotoGrid({
    super.key,
    required this.images,
    required this.onRemove,
    required this.onReorder,
    this.disabled = false,
  });
  final List<Widget> images;
  final ValueChanged<int> onRemove;
  final void Function(int from, int to) onReorder;
  final bool disabled;
  @override
  Widget build(BuildContext context) => GridView.builder(
    shrinkWrap: true,
    primary: false,
    physics: const NeverScrollableScrollPhysics(),
    padding: EdgeInsets.zero,
    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
      crossAxisCount: 3,
      crossAxisSpacing: 8,
      mainAxisSpacing: 8,
    ),
    itemCount: images.length,
    itemBuilder: (context, i) => DragTarget<int>(
      onWillAcceptWithDetails: (details) => !disabled && details.data != i,
      onAcceptWithDetails: (details) => onReorder(details.data, i),
      builder: (context, candidates, rejected) {
        Widget tile({bool actions = true}) => ClipRRect(
          borderRadius: BorderRadius.circular(14),
          child: DecoratedBox(
            decoration: BoxDecoration(
              color: NanumiPalette.surface,
              border: Border.all(
                color: candidates.isNotEmpty
                    ? primary
                    : const Color(0xffd9e5d6),
                width: candidates.isNotEmpty ? 2 : 1,
              ),
              borderRadius: BorderRadius.circular(14),
            ),
            child: Stack(
              fit: StackFit.expand,
              children: [
                Padding(padding: const EdgeInsets.all(2), child: images[i]),
                Positioned(
                  top: 4,
                  left: 4,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 5,
                      vertical: 2,
                    ),
                    decoration: BoxDecoration(
                      color: primary,
                      borderRadius: BorderRadius.circular(9),
                    ),
                    child: Text(
                      i == 0 ? '대표 사진' : '${i + 1}',
                      style: const TextStyle(fontSize: 10, color: Colors.white),
                    ),
                  ),
                ),
                if (actions)
                  Positioned(
                    bottom: 0,
                    right: 0,
                    child: IconButton(
                      tooltip: '${i + 1}번 사진 삭제',
                      onPressed: disabled ? null : () => onRemove(i),
                      style: IconButton.styleFrom(
                        backgroundColor: const Color(0xe6ffffff),
                        minimumSize: const Size(44, 44),
                      ),
                      icon: const Icon(Icons.close_rounded, size: 18),
                    ),
                  ),
              ],
            ),
          ),
        );
        return LongPressDraggable<int>(
          data: i,
          maxSimultaneousDrags: disabled ? 0 : 1,
          feedback: Material(
            color: Colors.transparent,
            child: SizedBox.square(dimension: 94, child: tile(actions: false)),
          ),
          childWhenDragging: Opacity(opacity: .4, child: tile()),
          child: Semantics(label: '${i + 1}번 사진. 길게 눌러 순서 변경', child: tile()),
        );
      },
    ),
  );
}
