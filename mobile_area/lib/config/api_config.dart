import 'dart:io';
import 'package:dio/dio.dart';

class ApiConfig {
  static const String localUrl = 'http://10.68.248.28:8080';
  static const String ngrokUrl = 'https://darcie-antral-caiden.ngrok-free.dev';
  static String get baseUrl => ngrokUrl;

  static Future<bool> isServerAvailable() async {
    try {
      print('🔍 Testing server at: $baseUrl/services');
      
      final dio = Dio(BaseOptions(
        connectTimeout: const Duration(seconds: 15),
        receiveTimeout: const Duration(seconds: 15),
        validateStatus: (status) => true, // Accept all status codes
      ));
      
      final response = await dio.get('$baseUrl/services');
      
      print('✅ Server responded with status: ${response.statusCode}');
      print('📦 Response data length: ${response.data?.toString().length ?? 0}');
      
      return response.statusCode != null && response.statusCode! < 500;
    } on DioException catch (e) {
      print('❌ DioException: ${e.type} - ${e.message}');
      if (e.response != null) {
        print('   Response status: ${e.response?.statusCode}');
      }
      return false;
    } on SocketException catch (e) {
      print('❌ SocketException: $e');
      return false;
    } catch (e) {
      print('❌ Unexpected error: $e');
      return false;
    }
  }
}