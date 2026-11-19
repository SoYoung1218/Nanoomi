import 'data.dart';

Map<String,List<RecordData>> giveawayDayGroups(List<RecordData> rows) {
  DateTime? start(RecordData row) => DateTime.tryParse('${row['starts_at']}')?.toUtc();
  final sorted=[...rows]..sort((a,b) {
    final x=start(a),y=start(b);
    if(x==null&&y!=null)return 1;
    if(x!=null&&y==null)return -1;
    final order = x == null ? 0 : x.compareTo(y!);
    return order != 0 ? order : (a['id'] as int).compareTo(b['id'] as int);
  });
  final groups=<String,List<RecordData>>{};
  for(final row in sorted) {
    final time=start(row)?.add(const Duration(hours:9));
    final key=time==null?'날짜 미정':'${time.year}.${time.month.toString().padLeft(2,'0')}.${time.day.toString().padLeft(2,'0')}';
    (groups[key]??=[]).add(row);
  }
  return groups;
}
