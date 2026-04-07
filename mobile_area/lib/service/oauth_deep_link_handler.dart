import 'dart:async';
import 'package:app_links/app_links.dart';

class OAuthDeepLinkHandler {
  final _appLinks = AppLinks();
  StreamSubscription<Uri>? _linkSubscription;

  void startListening(Function(Uri) onLink) {
    _linkSubscription = _appLinks.uriLinkStream.listen(
      (uri) {
        onLink(uri);
      },
      onError: (err) {
      },
    );
  }

  Future<Uri?> getInitialLink() async {
    try {
      final uri = await _appLinks.getInitialLink();
      if (uri != null) {
      }
      return uri;
    } catch (e) {
      return null;
    }
  }

  Map<String, String?> parseOAuthCallback(Uri uri) {

    if (uri.scheme == 'area' && uri.host == 'oauth') {
      return {
        'success': uri.queryParameters['success'],
        'access_token': uri.queryParameters['access_token'],
        'provider': uri.queryParameters['provider'],
        'user_id': uri.queryParameters['user_id'],
        'email': uri.queryParameters['email'],
        'message': uri.queryParameters['message'],
        'error': uri.queryParameters['error'],
        'error_description': uri.queryParameters['error_description'],
      };
    }

    if (uri.fragment.isNotEmpty) {
      final params = Uri.parse('?${uri.fragment}').queryParameters;
      return {
        'access_token': params['access_token'],
        'token_type': params['token_type'],
        'expires_in': params['expires_in'],
        'scope': params['scope'],
        'error': params['error'],
        'error_description': params['error_description'],
      };
    }

    return {
      'code': uri.queryParameters['code'],
      'state': uri.queryParameters['state'],
      'error': uri.queryParameters['error'],
      'error_description': uri.queryParameters['error_description'],
    };
  }

  String? getProviderFromUri(Uri uri) {
    if (uri.scheme == 'area' && uri.queryParameters.containsKey('provider')) {
      return uri.queryParameters['provider'];
    }

    final pathSegments = uri.pathSegments;
    if (pathSegments.contains('auth') && pathSegments.length >= 2) {
      final index = pathSegments.indexOf('auth');
      if (index + 1 < pathSegments.length) {
        return pathSegments[index + 1];
      }
    }

    if (uri.queryParameters.containsKey('provider')) {
      return uri.queryParameters['provider'];
    }

    final state = uri.queryParameters['state'];
    if (state != null && state.contains('provider')) {
      try {
        if (state.contains(':')) {
          final parts = state.split(':');
          if (parts.length == 2 && parts[0] == 'provider') {
            return parts[1];
          }
        }
      } catch (e) {
      }
    }

    return null;
  }

  void dispose() {
    _linkSubscription?.cancel();
  }
}
