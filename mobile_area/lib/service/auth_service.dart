import 'package:dio/dio.dart';
import '../config/api_config.dart';
import 'http_client_factory.dart';

class AuthService {
  static final _dioClient = DioClient();

  static Future<void> initDioClient() => _dioClient.init();

  static Future<Map<String, dynamic>> login(String email, String password) async {
    final dio = _dioClient.getDio();
    try {
      final response = await dio.post('/login',
        data: {'email': email, 'password': password},
      );

      if (response.statusCode == 200 || response.statusCode == 201) {
        final data = response.data;
        return {'success': true, 'message': data['message']};
      } else {
        final data = response.data;
        return {'success': false, 'message': data['err'] ?? data['error'] ?? 'Erreur inconnue'};
      }
    } on DioException catch (e) {
      return catchError(e);
    } catch (e) {
      return {'success': false, 'message': 'Error : ${e.toString()}'};
    }
  }

  static Future<Map<String, dynamic>> register(String email, String password) async {
    final dio = _dioClient.getDio();
    try {
      final response = await dio.post('/register',
        data: {'email': email, 'password': password},
      );

      if (response.statusCode == 201) {
        final data = response.data;
        return {'success': true, 'message': data['message']};
      } else {
        final data = response.data;
        final errors = data['errors'];
        final errorMessage = errors is List ? errors[0]['message'] : data['message'] ?? 'Erreur inconnue';
        return {'success': false, 'message': errorMessage};
      }
    } on DioException catch (e) {
      return catchError(e);
    } catch (e) {
      return {'success': false, 'message': 'Error : ${e.toString()}'};
    }
  }

  static Future<bool> isLoggedIn() async {
    try {
      final authCookie = await _dioClient.getAuthCookie();
      if (authCookie == null || authCookie.isEmpty) {
        return false;
      }

      final dio = _dioClient.getDio();
      final response = await dio.get(
        '${ApiConfig.baseUrl}/logged_in',
        options: Options(
          validateStatus: (status) => status != null && status < 500,
        )
      ).timeout(const Duration(seconds: 5));

      final isValid = response.statusCode == 200;
      
      if (!isValid) {
        await _dioClient.clearCookies();
      }
      
      return isValid;
    } catch (e) {
      try {
        await _dioClient.clearCookies();
      } catch (_) {}
      return false;
    }
  }

  static Future<Map<String, dynamic>> handleOAuthCallback({
    required String accessToken,
    required String provider,
    String? userId,
    String? email,
  }) async {
    try {
      await _dioClient.setAuthCookie(accessToken);

      await Future.delayed(const Duration(milliseconds: 300));

      final bool isAuthenticated = await isLoggedIn();

      if (isAuthenticated) {
        return {
          'success': true,
          'message': 'Authentification réussie avec $provider',
          'provider': provider,
          'userId': userId,
          'email': email,
        };
      } else {
        return {
          'success': false,
          'message': 'Authentification échouée - session non établie',
        };
      }
    } catch (e) {
      return {
        'success': false,
        'message': 'Erreur lors du traitement du callback OAuth: $e',
      };
    }
  }

  static Future<void> logout() async {
    try {
      final dio = _dioClient.getDio();

      try {
        await dio.post('${ApiConfig.baseUrl}/logout').timeout(const Duration(seconds: 5));
      } catch (e) {
      }

      await _dioClient.clearCookies();
    } catch (e) {
      try {
        await _dioClient.clearCookies();
      } catch (clearError) {
      }
    }
  }

  static Map<String, dynamic> catchError(DioException e) {
    if (e.response != null && e.response!.data != null) {
      final data = e.response!.data;
      if (data is Map<String, dynamic>) {
        final errors = data['errors'];
        final errorMessage = errors is List
            ? errors[0]['message']
            : data['err'] ?? data['error'] ?? data['message'] ?? 'Erreur de requête du backend';
        return {'success': false, 'message': errorMessage};
      }
    }
    return {'success': false, 'message': 'Erreur réseau : ${e.message}'};
  }
}