import 'app_palette.dart';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_svg/flutter_svg.dart';

class AccountPageBackdrop extends StatelessWidget {
  const AccountPageBackdrop({super.key, required this.child});
  final Widget child;
  @override
  Widget build(BuildContext context) => ColoredBox(
    color: NanumiPalette.bg,
    child: Stack(
      children: [
        Positioned(
          left: 0,
          right: 0,
          bottom: 0,
          child: IgnorePointer(
            child: ExcludeSemantics(
              child: SvgPicture.asset(
                'assets/account-garden.svg',
                height: 90,
                fit: BoxFit.fill,
              ),
            ),
          ),
        ),
        child,
      ],
    ),
  );
}

class AccountSubmitButton extends StatelessWidget {
  const AccountSubmitButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.mail = false,
  });
  final String label;
  final VoidCallback? onPressed;
  final bool mail;
  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      borderRadius: BorderRadius.circular(22),
      gradient: const LinearGradient(
        colors: [NanumiPalette.secondary, NanumiPalette.secondary],
      ),
      boxShadow: const [
        BoxShadow(
          color: Color(0x2001422b),
          blurRadius: 14,
          offset: Offset(0, 6),
        ),
      ],
    ),
    child: FilledButton(
      onPressed: onPressed,
      style: FilledButton.styleFrom(
        backgroundColor: Colors.transparent,
        disabledBackgroundColor: const Color(0x705a8965),
        shadowColor: Colors.transparent,
        minimumSize: const Size(double.infinity, 58),
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 13),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          if (mail) ...[
            SvgPicture.asset('assets/ui-mail-spark.svg', width: 30, height: 30),
            const SizedBox(width: 10),
          ],
          Flexible(
            child: FittedBox(
              fit: BoxFit.scaleDown,
              child: Text(
                label,
                maxLines: 1,
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.w800,
                  color: Colors.white,
                ),
              ),
            ),
          ),
        ],
      ),
    ),
  );
}

class _WelcomeUnderline extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = NanumiPalette.accent
      ..style = PaintingStyle.stroke
      ..strokeWidth = 4
      ..strokeCap = StrokeCap.round;
    final curve = Path()
      ..moveTo(size.width * .12, size.height - 5)
      ..quadraticBezierTo(
        size.width * .44,
        size.height - 13,
        size.width * .78,
        size.height - 5,
      );
    canvas.drawPath(curve, paint);
  }

  @override
  bool shouldRepaint(_WelcomeUnderline oldDelegate) => false;
}

class AccountWelcomeCard extends StatelessWidget {
  const AccountWelcomeCard({super.key, this.signup = false});
  final bool signup;

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, bounds) {
      final compact = bounds.maxWidth < 300;
      final mascotWidth = (bounds.maxWidth * .30).clamp(70.0, 112.0);
      return Container(
        padding: EdgeInsets.all(compact ? 14 : 18),
        decoration: BoxDecoration(
          gradient: const LinearGradient(
            colors: [NanumiPalette.surface2, NanumiPalette.surface2],
          ),
          borderRadius: BorderRadius.circular(28),
        ),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  CustomPaint(
                    foregroundPainter: _WelcomeUnderline(),
                    child: Padding(
                      padding: const EdgeInsets.only(bottom: 15),
                      child: Text(
                        '주머니는 작아도\n나눌 마음은 한가득!',
                        style: TextStyle(
                          fontSize: (bounds.maxWidth * .066).clamp(18.0, 25.0),
                          letterSpacing: -.5,
                          height: 1.32,
                          fontWeight: FontWeight.w800,
                          color: NanumiPalette.secondary,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            ExcludeSemantics(
              child: SizedBox(
                width: mascotWidth,
                height: compact ? 108 : 130,
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    Positioned(
                      bottom: 5,
                      child: Container(
                        width: mascotWidth * .85,
                        height: 12,
                        decoration: BoxDecoration(
                          color: const Color(0x70c4e4bd),
                          borderRadius: BorderRadius.circular(30),
                        ),
                      ),
                    ),
                    Image.asset(
                      'assets/nanumi-welcome.png',
                      width: mascotWidth,
                      height: compact ? 108 : 130,
                      fit: BoxFit.contain,
                    ),
                    Positioned(
                      left: 0,
                      top: 1,
                      child: SvgPicture.asset(
                        'assets/ui-clover.svg',
                        width: 17,
                        height: 17,
                      ),
                    ),
                    const Positioned(
                      right: 0,
                      top: 7,
                      child: Text(
                        '✦',
                        style: TextStyle(
                          fontSize: 17,
                          color: NanumiPalette.accent,
                        ),
                      ),
                    ),
                    const Positioned(
                      right: 0,
                      bottom: 25,
                      child: Text(
                        '✦',
                        style: TextStyle(
                          fontSize: 13,
                          color: NanumiPalette.accent,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      );
    },
  );
}
