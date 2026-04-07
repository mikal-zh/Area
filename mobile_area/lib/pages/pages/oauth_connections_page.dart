import 'package:flutter/material.dart';
import '../../service/oauth_service.dart';
import '../../service/oauth_deep_link_handler.dart';
import '../../service/auth_service.dart';
import '../../widgets/oauth_button.dart';

class OAuthConnectionsPage extends StatefulWidget {
  const OAuthConnectionsPage({super.key});

  @override
  State<OAuthConnectionsPage> createState() => _OAuthConnectionsPageState();
}

class _OAuthConnectionsPageState extends State<OAuthConnectionsPage> {
  final _oauthService = OAuthService();
  final _deepLinkHandler = OAuthDeepLinkHandler();

  final Map<String, bool> _loadingStates = {};
  final Map<String, bool> _connectedStates = {};
  bool _isInitializing = true;

  @override
  void initState() {
    super.initState();
    _initializeOAuth();
  }

  Future<void> _initializeOAuth() async {
    setState(() => _isInitializing = true);

    for (var provider in OAuthService.availableProviders) {
      _loadingStates[provider] = false;
      _connectedStates[provider] = false;
    }

    await _checkConnectedProviders();

    _deepLinkHandler.startListening(_handleOAuthCallback);
    final initialLink = await _deepLinkHandler.getInitialLink();
    if (initialLink != null) {
      _handleOAuthCallback(initialLink);
    }

    setState(() => _isInitializing = false);
  }

  Future<void> _checkConnectedProviders() async {
    for (var provider in OAuthService.availableProviders) {
      try {
        final isLinked = await _oauthService.isProviderLinked(provider);
        if (mounted) {
          setState(() => _connectedStates[provider] = isLinked);
        }
      } catch (e) {
      }
    }
  }

  void _handleOAuthCallback(Uri uri) {

    final provider = _deepLinkHandler.getProviderFromUri(uri);
    if (provider == null) {
      _showError('Provider non trouvé dans le callback');
      return;
    }

    final params = _deepLinkHandler.parseOAuthCallback(uri);

    if (params['error'] != null) {
      _showError('Erreur OAuth: ${params['error_description'] ?? params['error']}');
      _setLoading(provider, false);
      return;
    }

    if (params['success'] == 'true') {
      _completeOAuthFlow(provider);
      return;
    }

    final accessToken = params['access_token'];
    final code = params['code'];

    if (accessToken != null) {
      _completeOAuthFlow(provider);
    } else if (code != null) {
      _exchangeCodeAndComplete(provider, code);
    } else {
      _showError('Aucun token reçu');
      _setLoading(provider, false);
    }
  }

  Future<void> _exchangeCodeAndComplete(String provider, String code) async {
    _showError('Code flow non implémenté - utilisez implicit flow');
    _setLoading(provider, false);
  }

  Future<void> _completeOAuthFlow(String provider) async {
    try {
      final isLinked = await _oauthService.isProviderLinked(provider);

      if (mounted) {
        setState(() {
          _connectedStates[provider] = isLinked;
          _loadingStates[provider] = false;
        });

        if (isLinked) {
          _showSuccess('${provider.toUpperCase()} connecté avec succès!');
        } else {
          _showError('Connexion OAuth terminée mais service non détecté. Réessayez.');
        }
        
        final isLoggedIn = await AuthService.isLoggedIn();
        if (isLoggedIn) {
          if (mounted) {
            Navigator.of(context).pop(true);
          }
        }
      }
    } catch (e) {
      _showError('Erreur de connexion: $e');
      _setLoading(provider, false);
    }
  }

  Future<void> _connectProvider(String provider) async {
    _setLoading(provider, true);

    try {
      final launched = await _oauthService.launchOAuth(provider, forService: true);
      
      if (!launched) {
        _showError('Impossible d\'ouvrir le navigateur');
        _setLoading(provider, false);
      }
    } catch (e) {
      _showError('Erreur: $e');
      _setLoading(provider, false);
    }
  }

  Future<void> _disconnectProvider(String provider) async {
    final confirm = await _showConfirmDialog(
      'Déconnecter ${provider.toUpperCase()}',
      'Êtes-vous sûr de vouloir déconnecter ce service?',
    );

    if (confirm != true) return;

    _setLoading(provider, true);

    try {
      await _oauthService.unlinkProvider(provider);
      
      if (mounted) {
        setState(() {
          _connectedStates[provider] = false;
          _loadingStates[provider] = false;
        });
        _showSuccess('${provider.toUpperCase()} déconnecté');
      }
    } catch (e) {
      _showError('Erreur de déconnexion: $e');
      _setLoading(provider, false);
    }
  }

  void _setLoading(String provider, bool loading) {
    if (mounted) {
      setState(() => _loadingStates[provider] = loading);
    }
  }

  void _showError(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Row(
          children: [
            const Icon(Icons.error_outline, color: Colors.white),
            const SizedBox(width: 12),
            Expanded(child: Text(message)),
          ],
        ),
        backgroundColor: Colors.red[700],
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
      ),
    );
  }

  void _showSuccess(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Row(
          children: [
            const Icon(Icons.check_circle_outline, color: Colors.white),
            const SizedBox(width: 12),
            Expanded(child: Text(message)),
          ],
        ),
        backgroundColor: Colors.green[700],
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
      ),
    );
  }

  Future<bool?> _showConfirmDialog(String title, String message) {
    return showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(title),
        content: Text(message),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Annuler'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(context, true),
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.red,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(8),
              ),
            ),
            child: const Text('Déconnecter'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.grey[50],
      appBar: AppBar(
        title: const Text(
          'Services connectés',
          style: TextStyle(fontWeight: FontWeight.w600),
        ),
        backgroundColor: Colors.white,
        foregroundColor: Colors.black,
        elevation: 0,
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Container(
            color: Colors.grey[200],
            height: 1,
          ),
        ),
      ),
      body: _isInitializing
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _checkConnectedProviders,
              child: ListView(
                padding: const EdgeInsets.symmetric(vertical: 16),
                children: [
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                    child: Text(
                      'Connectez vos services pour créer des applets',
                      style: TextStyle(
                        fontSize: 15,
                        color: Colors.grey[700],
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),

                  ...OAuthService.availableProviders.map((provider) {
                    final info = OAuthService.getProviderInfo()[provider]!;
                    final isConnected = _connectedStates[provider] ?? false;
                    final isLoading = _loadingStates[provider] ?? false;

                    return OAuthButton(
                      providerName: info['name'],
                      logoPath: info['logo'],
                      brandColor: info['color'],
                      isConnected: isConnected,
                      isLoading: isLoading,
                      onTap: () {
                        if (isConnected) {
                          _disconnectProvider(provider);
                        } else {
                          _connectProvider(provider);
                        }
                      },
                    );
                  }).toList(),
                ],
              ),
            ),
    );
  }

  @override
  void dispose() {
    _deepLinkHandler.dispose();
    super.dispose();
  }
}
