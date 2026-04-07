class DebugLogger {
  static const String _prefix = '[AREA-DEBUG]';

  static void info(String tag, String message) {
  }

  static void success(String tag, String message) {
  }

  static void error(String tag, String message, [Object? error, StackTrace? stackTrace]) {
    if (error != null) {
    }
    if (stackTrace != null) {
    }
  }

  static void warning(String tag, String message) {
  }

  static void debug(String tag, String message, [Map<String, dynamic>? data]) {
    if (data != null) {
      data.forEach((key, value) {
      });
    }
  }

  static void network(String tag, String method, String endpoint, {int? statusCode, Object? response}) {
    if (statusCode != null) {
    }
    if (response != null) {
    }
  }

  static void separator() {
  }

  static void section(String title) {
    separator();
    separator();
  }
}

