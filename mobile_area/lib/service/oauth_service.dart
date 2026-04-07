import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../config/api_config.dart';
import 'http_client_factory.dart';
import 'package:dio/dio.dart';

class OAuthService {
  static final _dioClient = DioClient();

  static const List<String> availableProviders = [
    'google',
    'github',
    'discord',
    'twitch',
    'calendly',
    'dropbox',
    'figma',
    'linkedin',
    'slack',
    'spotify',
    'strava',
    'unsplash',
  ];

  static Map<String, Map<String, dynamic>> getProviderInfo() {
    return {
      'google': {
        'name': 'Google',
        'color': Color(0xFFDB4437),
        'logo': 'lib/assets/logo/google.png',
        'description': 'Connect with Google',
      },
      'github': {
        'name': 'GitHub',
        'color': Color(0xFF24292E),
        'logo': 'lib/assets/logo/github.png',
        'description': 'Connect with GitHub',
      },
      'discord': {
        'name': 'Discord',
        'color': Color(0xFF5865F2),
        'logo': 'lib/assets/logo/discord.png',
        'description': 'Connect with Discord',
      },
      'twitch': {
        'name': 'Twitch',
        'color': Color(0xFF9146FF),
        'logo': 'lib/assets/logo/twitch.png',
        'description': 'Connect with Twitch',
      },
      'calendly': {
        'name': 'Calendly',
        'color': Color(0xFF006BFF),
        'logo': 'lib/assets/logo/calendly.png',
        'description': 'Connect with Calendly',
      },
      'dropbox': {
        'name': 'Dropbox',
        'color': Color(0xFF0061FF),
        'logo': 'lib/assets/logo/dropbox.png',
        'description': 'Connect with Dropbox',
      },
      'figma': {
        'name': 'Figma',
        'color': Color(0xFFF24E1E),
        'logo': 'lib/assets/logo/figma.png',
        'description': 'Connect with Figma',
      },
      'linkedin': {
        'name': 'LinkedIn',
        'color': Color(0xFF0077B5),
        'logo': 'lib/assets/logo/linkedin.png',
        'description': 'Connect with LinkedIn',
      },
      'slack': {
        'name': 'Slack',
        'color': Color(0xFF4A154B),
        'logo': 'lib/assets/logo/slack.png',
        'description': 'Connect with Slack',
      },
      'spotify': {
        'name': 'Spotify',
        'color': Color(0xFF1DB954),
        'logo': 'lib/assets/logo/spotify.png',
        'description': 'Connect with Spotify',
      },
      'strava': {
        'name': 'Strava',
        'color': Color(0xFFFC4C02),
        'logo': 'lib/assets/logo/strava.png',
        'description': 'Connect with Strava',
      },
      'unsplash': {
        'name': 'Unsplash',
        'color': Color(0xFF000000),
        'logo': 'lib/assets/logo/unsplash.png',
        'description': 'Connect with Unsplash',
      },
    };
  }

  Future<bool> launchOAuth(
    String provider, {
    bool forService = false,
    String authCallback = 'area://oauth/callback',
  }) async {
    try {
      final path = forService ? '/$provider/auth/service' : '/$provider/auth';
      final uri = Uri.parse('${ApiConfig.baseUrl}$path').replace(
        queryParameters: {'AuthCallback': authCallback},
      );

      final launched = await launchUrl(
        uri,
        mode: LaunchMode.externalApplication,
      );

      return launched;
    } catch (e) {
      return false;
    }
  }

  Future<Map<String, dynamic>> authenticateWithMobileOAuth({
    required String provider,
    required String accessToken,
    required Map<String, dynamic> userData,
    String? refreshToken,
    int? expiresIn,
    String? scope,
  }) async {
    try {
      final dio = _dioClient.getDio();
      final response = await dio.post(
        '${ApiConfig.baseUrl}/mobile/oauth/login',
        data: {
          'provider': provider,
          'accessToken': accessToken,
          'refreshToken': refreshToken,
          'expiresIn': expiresIn ?? 3600,
          'tokenType': 'Bearer',
          'scope': scope,
          'userData': userData,
        },
        options: Options(
          headers: {'Content-Type': 'application/json'},
        ),
      ).timeout(const Duration(seconds: 15));

      if (response.statusCode == 200 || response.statusCode == 201) {
        return response.data as Map<String, dynamic>;
      } else {
        throw Exception('Authentication failed: ${response.statusCode} - ${response.data}');
      }
    } catch (e) {
      throw Exception('Error authenticating with $provider: $e');
    }
  }

  Future<bool> exchangeTokenForCookie(String accessToken) async {
    try {
      final dio = _dioClient.getDio();
      final response = await dio.post(
        '${ApiConfig.baseUrl}/mobile/set-cookie',
        data: {'accessToken': accessToken},
        options: Options(
          headers: {'Content-Type': 'application/json'},
        ),
      ).timeout(const Duration(seconds: 10));

      return response.statusCode == 200;
    } catch (e) {
      return false;
    }
  }

  Future<Map<String, dynamic>> getUserInfo(String provider, String accessToken) async {
    String apiUrl;
    
    switch (provider.toLowerCase()) {
      case 'google':
        apiUrl = 'https://www.googleapis.com/oauth2/v2/userinfo';
        break;
      case 'github':
        apiUrl = 'https://api.github.com/user';
        break;
      case 'discord':
        apiUrl = 'https://discord.com/api/users/@me';
        break;
      case 'twitch':
        apiUrl = 'https://api.twitch.tv/helix/users';
        break;
      case 'spotify':
        apiUrl = 'https://api.spotify.com/v1/me';
        break;
      case 'linkedin':
        apiUrl = 'https://api.linkedin.com/v2/userinfo';
        break;
      case 'strava':
        apiUrl = 'https://www.strava.com/api/v3/athlete';
        break;
      case 'unsplash':
        apiUrl = 'https://api.unsplash.com/me';
        break;
      case 'calendly':
        apiUrl = 'https://api.calendly.com/users/me';
        break;
      default:
        throw Exception('Unsupported provider: $provider');
    }

    try {
      final dio = _dioClient.getDio();
      final headers = {
        'Authorization': 'Bearer $accessToken',
        'Content-Type': 'application/json',
      };

      if (provider.toLowerCase() == 'twitch') {
      }

      final response = await dio.get(
        apiUrl,
        options: Options(headers: headers),
      ).timeout(const Duration(seconds: 10));

      if (response.statusCode == 200) {
        final data = response.data;
        return _normalizeUserData(provider, data);
      } else {
        throw Exception('Failed to get user info: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Error getting user info from $provider: $e');
    }
  }

  Map<String, dynamic> _normalizeUserData(String provider, dynamic rawData) {
    switch (provider.toLowerCase()) {
      case 'google':
        return {
          'id': rawData['id'] ?? rawData['sub'],
          'email': rawData['email'],
          'username': rawData['name'] ?? rawData['email']?.split('@')[0],
          'avatar': rawData['picture'],
        };

      case 'github':
        return {
          'id': rawData['id'].toString(),
          'email': rawData['email'],
          'username': rawData['login'],
          'avatar': rawData['avatar_url'],
        };

      case 'discord':
        return {
          'id': rawData['id'],
          'email': rawData['email'],
          'username': rawData['username'],
          'avatar': rawData['avatar'] != null
              ? 'https://cdn.discordapp.com/avatars/${rawData['id']}/${rawData['avatar']}.png'
              : null,
        };

      case 'twitch':
        final user = rawData['data']?[0] ?? rawData;
        return {
          'id': user['id'],
          'email': user['email'],
          'username': user['login'] ?? user['display_name'],
          'avatar': user['profile_image_url'],
        };

      case 'spotify':
        return {
          'id': rawData['id'],
          'email': rawData['email'],
          'username': rawData['display_name'] ?? rawData['id'],
          'avatar': rawData['images']?[0]?['url'],
        };

      case 'linkedin':
        return {
          'id': rawData['sub'],
          'email': rawData['email'],
          'username': rawData['name'] ?? rawData['given_name'],
          'avatar': rawData['picture'],
        };

      case 'strava':
        return {
          'id': rawData['id'].toString(),
          'email': rawData['email'],
          'username': '${rawData['firstname']} ${rawData['lastname']}',
          'avatar': rawData['profile'],
        };

      case 'unsplash':
        return {
          'id': rawData['id'],
          'email': rawData['email'],
          'username': rawData['username'],
          'avatar': rawData['profile_image']?['large'],
        };

      case 'calendly':
        final resource = rawData['resource'] ?? rawData;
        return {
          'id': resource['uri']?.split('/').last ?? resource['id'],
          'email': resource['email'],
          'username': resource['name'],
          'avatar': resource['avatar_url'],
        };

      default:
        return {
          'id': rawData['id']?.toString() ?? '',
          'email': rawData['email'],
          'username': rawData['username'] ?? rawData['name'],
          'avatar': rawData['avatar'] ?? rawData['picture'],
        };
    }
  }

  Future<bool> isProviderLinked(String provider) async {
    try {
      final dio = _dioClient.getDio();
      final response = await dio.get('/user/me').timeout(const Duration(seconds: 10));

      if (response.statusCode != 200 || response.data is! Map<String, dynamic>) {
        return false;
      }

      final data = response.data as Map<String, dynamic>;
      final normalizedProvider = provider.toLowerCase();

      final oauth = (data['oauth'] as List<dynamic>? ?? []);
      final service = (data['service'] as List<dynamic>? ?? []);

      final hasOauth = oauth.any((entry) {
        if (entry is! Map<String, dynamic>) return false;
        final name = (entry['name'] ?? '').toString().toLowerCase();
        return name == normalizedProvider;
      });

      final hasService = service.any((entry) {
        if (entry is! Map<String, dynamic>) return false;
        final name = (entry['provider'] ?? '').toString().toLowerCase();
        return name == normalizedProvider;
      });

      return hasOauth || hasService;
    } catch (e) {
      return false;
    }
  }

  Future<void> unlinkProvider(String provider) async {
    try {
      final dio = _dioClient.getDio();
      final response = await dio.delete(
        '${ApiConfig.baseUrl}/auth/$provider/unlink',
        options: Options(
          headers: {'Content-Type': 'application/json'},
        ),
      ).timeout(const Duration(seconds: 10));

      if (response.statusCode != 200 && response.statusCode != 204) {
        throw Exception('Failed to unlink $provider: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Error unlinking $provider: $e');
    }
  }
}
