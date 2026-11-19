import 'package:material_ui/material_ui.dart';

class GiveawayStatusColors {
  const GiveawayStatusColors(this.marker, this.background, this.foreground);
  final Color marker, background, foreground;
}

// Only giveaway status indicators use these tokens; brand green stays separate.
const giveawayStatusColors = <String, GiveawayStatusColors>{
  '진행 중': GiveawayStatusColors(
    Color(0xffd97878),
    Color(0xfffbecec),
    Color(0xff883d3d),
  ),
  '자리 비움': GiveawayStatusColors(
    Color(0xffd9a06c),
    Color(0xfffcf0e5),
    Color(0xff805022),
  ),
  '예정': GiveawayStatusColors(
    Color(0xff7faf91),
    Color(0xffecf5ef),
    Color(0xff365f46),
  ),
  '종료': GiveawayStatusColors(
    Color(0xffa9adb3),
    Color(0xffeff0f2),
    Color(0xff565d66),
  ),
};

GiveawayStatusColors colorsForStatus(String status) =>
    giveawayStatusColors[status] ??
    const GiveawayStatusColors(
      Color(0xffbfc5cc),
      Color(0xffebedef),
      Color(0xff495057),
    );
