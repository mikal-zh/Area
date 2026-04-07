import 'package:dio/dio.dart';
import '../config/api_config.dart';
import '../utils/debug_logger.dart';
import 'http_client_factory.dart';

class ConnectionChecker {
  static final _dioClient = DioClient();
  static const String _tag = 'ConnectionChecker';

  static Future<bool> checkConnectionStatus() async {
    try {
      final dio = _dioClient.getDio();
      
      final response = await dio.get(
        '${ApiConfig.baseUrl}/logged_in',
        options: Options(
          validateStatus: (status) => status != null && status < 500,
        ),
      ).timeout(const Duration(seconds: 5));

      DebugLogger.network(_tag, 'GET', '/logged_in', statusCode: response.statusCode);
      
      if (response.statusCode == 200) {
        DebugLogger.success(_tag, 'User is logged in');
        return true;
      } else if (response.statusCode == 401) {
        DebugLogger.warning(_tag, 'User is not authenticated (401)');
        return false;
      } else {
        DebugLogger.warning(_tag, 'Unexpected status code: ${response.statusCode}');
        return false;
      }
    } catch (e) {
      DebugLogger.error(_tag, 'Error checking connection', e);
      return false;
    }
  }

  static Future<bool> isServerAvailable() async {
    try {
      final dio = _dioClient.getDio();
      final response = await dio.get(
        '${ApiConfig.baseUrl}/health',
        options: Options(
          validateStatus: (status) => status != null && status < 500,
        ),
      ).timeout(const Duration(seconds: 5));

      final available = response.statusCode == 200 || response.statusCode == 404;
      if (available) {
        DebugLogger.success(_tag, 'Server is available');
      } else {
        DebugLogger.warning(_tag, 'Server returned status: ${response.statusCode}');
      }
      return available;
    } catch (e) {
      DebugLogger.error(_tag, 'Server is not available', e);
      return false;
    }
  }

  static Future<void> safeLogout() async {
    try {
      final dio = _dioClient.getDio();

      try {
        DebugLogger.info(_tag, 'Sending logout request to server...');
        DebugLogger.debug(_tag, 'Logout URL: ${ApiConfig.baseUrl}/logout');
        
        final response = await dio.post(
          '${ApiConfig.baseUrl}/logout',
          options: Options(
            headers: {
              'Content-Type': 'application/json',
            },
            validateStatus: (status) => status != null && status < 500,
          ),
        ).timeout(const Duration(seconds: 5));
        
        DebugLogger.debug(_tag, 'Logout response status: ${response.statusCode}');
        DebugLogger.debug(_tag, 'Logout response data: ${response.data}');
        
        if (response.statusCode == 200) {
          DebugLogger.success(_tag, 'Server logout successful');
        } else {
          DebugLogger.warning(_tag, 'Server logout returned status: ${response.statusCode}');
        }
      } catch (e) {
        DebugLogger.error(_tag, 'Server logout notification failed', e);
      }

      await Future.delayed(const Duration(milliseconds: 300));

      DebugLogger.info(_tag, 'Clearing local cookies...');
      await _dioClient.clearCookies();
      DebugLogger.success(_tag, 'Local cookies cleared');
      
      await Future.delayed(const Duration(milliseconds: 300));
      
      final authCookie = await _dioClient.getAuthCookie();
      if (authCookie != null && authCookie.isNotEmpty) {
        DebugLogger.warning(_tag, 'Auth cookie still exists after clear, forcing delete');
        await _dioClient.clearCookies();
        await Future.delayed(const Duration(milliseconds: 200));
      } else {
        DebugLogger.success(_tag, 'Auth cookie successfully removed');
      }
    } catch (e) {
      DebugLogger.error(_tag, 'Error during logout', e);
      try {
        await _dioClient.clearCookies();
      } catch (_) {}
    }
  }

  static Future<Map<String, dynamic>?> getCurrentUser() async {
    try {
      final dio = _dioClient.getDio();
      final response = await dio.get(
        '${ApiConfig.baseUrl}/user/me',
        options: Options(
          validateStatus: (status) => status != null && status < 500,
        ),
      ).timeout(const Duration(seconds: 5));

      if (response.statusCode == 200) {
        DebugLogger.success(_tag, 'Current user retrieved');
        DebugLogger.debug(_tag, 'User data', response.data as Map<String, dynamic>);
        return response.data as Map<String, dynamic>;
      } else {
        DebugLogger.warning(_tag, 'Failed to get current user: ${response.statusCode}');
        return null;
      }
    } catch (e) {
      DebugLogger.error(_tag, 'Error getting current user', e);
      return null;
    }
  }
}
