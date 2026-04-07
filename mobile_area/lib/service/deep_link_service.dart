import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../pages/oauth_callback_page.dart';

class DeepLinkService {
  static final DeepLinkService _instance = DeepLinkService._internal();
  factory DeepLinkService() => _instance;
  DeepLinkService._internal();

  static const MethodChannel _channel = MethodChannel('area_deep_links');
  StreamSubscription<String>? _linkSubscription;

  static BuildContext? _navigationContext;

  static void setNavigationContext(BuildContext context) {
    _navigationContext = context;
  }

  void initialize() {
    _channel.setMethodCallHandler(_handleDeepLink);

    _listenToIncomingLinks();
  }

  Future<void> _handleDeepLink(MethodCall call) async {
    if (call.method == 'routeReceived') {
      final String link = call.arguments;
      await _processDeepLink(link);
    }
  }

  void _listenToIncomingLinks() {
    try {
    } catch (e) {
    }
  }

  Future<void> _processDeepLink(String link) async {

    try {
      final uri = Uri.parse(link);

      if (uri.scheme == 'area' && uri.host == 'oauth' && uri.path == '/callback') {
        await _handleOAuthCallback(uri.queryParameters);
      } else {
      }
    } catch (e) {
    }
  }

  Future<void> _handleOAuthCallback(Map<String, String> params) async {
    
    if (_navigationContext == null) {
      return;
    }

    Navigator.of(_navigationContext!).push(
      MaterialPageRoute(
        builder: (context) => OAuthCallbackPage(params: params),
      ),
    );
  }

  static Future<void> processManualDeepLink(String link) async {
    await DeepLinkService()._processDeepLink(link);
  }

  void dispose() {
    _linkSubscription?.cancel();
  }
}