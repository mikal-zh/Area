import 'dart:io';
import 'package:dio/dio.dart';
import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio_cookie_manager/dio_cookie_manager.dart';
import 'package:path_provider/path_provider.dart';
import '../config/api_config.dart';

class DioClient {
  static Dio? _dio;
  static final DioClient _instance = DioClient._internal();
  static bool _isInitialized = false;

  factory DioClient() {
    return _instance;
  }

  DioClient._internal();

  Future<void> init() async {
    if (_isInitialized) return;

    _dio = Dio(BaseOptions(
      baseUrl: ApiConfig.baseUrl,
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 10),
    ));

    final dir = await getApplicationDocumentsDirectory();
    final cookieJar = PersistCookieJar(
      ignoreExpires: true,
      storage: FileStorage('${dir.path}${Platform.pathSeparator}.cookies/'),
    );

    _dio!.interceptors.add(CookieManager(cookieJar));
    _isInitialized = true;
  }

  Dio getDio() {
    if (_dio == null) {
        throw Exception("DioClient not initialized. Call init() first in main.dart.");
    }
    return _dio!;
  }

  Future<void> clearCookies() async {
    final dio = _instance.getDio();
    final cookieManager = dio.interceptors.firstWhere(
      (interceptor) => interceptor is CookieManager,
    ) as CookieManager;
    await cookieManager.cookieJar.deleteAll();
  }

  Future<String?> getAuthCookie() async {
    try {
      final dio = _instance.getDio();
      final cookieManager = dio.interceptors.firstWhere(
        (interceptor) => interceptor is CookieManager,
      ) as CookieManager;

      final uri = Uri.parse(ApiConfig.baseUrl);
      final cookies = await cookieManager.cookieJar.loadForRequest(uri);

      final authCookie = cookies.firstWhere(
        (c) => c.name == 'access-token',
        orElse: () => Cookie('',''),
      );

      final token = authCookie.value.isNotEmpty ? authCookie.value : null;
      
      if (token != null) {
      } else {
      }
      
      return token;
    } catch (e) {
      return null;
    }
  }

  Future<void> setAuthCookie(String token) async {
    try {
      final dio = _instance.getDio();
      final cookieManager = dio.interceptors.firstWhere(
        (interceptor) => interceptor is CookieManager,
      ) as CookieManager;

      final uri = Uri.parse(ApiConfig.baseUrl);
      final cookie = Cookie('access-token', token);
      cookie.domain = uri.host;
      cookie.path = '/';
      cookie.httpOnly = true;
      cookie.maxAge = 3600;

      await cookieManager.cookieJar.saveFromResponse(uri, [cookie]);
    } catch (e) {
      throw e;
    }
  }

  Future<bool> isAuthenticated() async {
    final token = await getAuthCookie();
    return token != null && token.isNotEmpty;
  }
}
