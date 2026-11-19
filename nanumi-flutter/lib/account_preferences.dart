Map<String, bool> notificationPreferences(dynamic raw) {
  final value = raw is Map ? raw : const {};
  return {
    'enabled': value['enabled'] == true,
    'start': value['start'] != false,
    'wishes': value['wishes'] != false,
    'notices': value['notices'] != false,
    'changes': value['changes'] != false,
    'ended': value['ended'] != false,
  };
}
