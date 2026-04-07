import 'package:flutter/material.dart';
import 'package:dio/dio.dart';
import '../../models/service.dart';
import '../../service/oauth_service.dart';
import '../../service/oauth_deep_link_handler.dart';
import '../../service/area_service.dart';
import '../../widgets/service_card.dart';

class MyServicesPage extends StatefulWidget {
  const MyServicesPage({super.key});

  @override
  State<MyServicesPage> createState() => _MyServicesPageState();
}

class _MyServicesPageState extends State<MyServicesPage> {
  final _oauthService = OAuthService();
  final _deepLinkHandler = OAuthDeepLinkHandler();

  List<Service> _allServices = [];
  final Map<String, bool> _loadingStates = {};
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _initializeServices();
  }

  Future<void> _initializeServices() async {
    setState(() => _isLoading = true);

    try {
      final services = await AreaService.getAvailableServices();
      
      final connectedOAuthProviders = await AreaService.getConnectedOAuthProviders();
      
      final oauthServices = services.where((service) {
        const nonOAuthServices = ['timer', 'mailer', 'webhook', 'weather'];
        return !nonOAuthServices.contains(service.id.toLowerCase());
      }).toList();

      final updatedServices = oauthServices.map((service) {
        return service.copyWith(
          isConnected: connectedOAuthProviders.contains(service.id.toLowerCase()),
        );
      }).toList();

      setState(() {
        _allServices = updatedServices;
        for (var service in _allServices) {
          _loadingStates[service.id] = false;
        }
        _isLoading = false;
      });

      _deepLinkHandler.startListening(_handleOAuthCallback);
      final initialLink = await _deepLinkHandler.getInitialLink();
      if (initialLink != null) {
        _handleOAuthCallback(initialLink);
      }
    } on DioException catch (e) {
      setState(() => _isLoading = false);
      
      String errorMessage = 'Erreur de chargement des services';
      
      if (e.response?.statusCode == 401) {
        errorMessage = 'Session expirée. Veuillez vous reconnecter.';
      } else if (e.response?.statusCode == 403) {
        errorMessage = 'Accès refusé';
      } else if (e.type == DioExceptionType.connectionTimeout || 
                 e.type == DioExceptionType.receiveTimeout) {
        errorMessage = 'Délai de connexion dépassé';
      } else if (e.type == DioExceptionType.connectionError) {
        errorMessage = 'Impossible de se connecter au serveur';
      } else if (e.response != null) {
        errorMessage = 'Erreur serveur (${e.response?.statusCode})';
      }
      
      _showError(errorMessage);
    } catch (e) {
      setState(() => _isLoading = false);
      _showError('Erreur inattendue: ${e.toString()}');
    }
  }

  void _handleOAuthCallback(Uri uri) {

    final provider = _deepLinkHandler.getProviderFromUri(uri);
    if (provider == null) {
      _showError('Provider non trouvé');
      return;
    }

    final params = _deepLinkHandler.parseOAuthCallback(uri);

    if (params['error'] != null) {
      _showError('Erreur: ${params['error_description'] ?? params['error']}');
      _setLoading(provider, false);
      return;
    }

    if (params['success'] == 'true') {
      _completeOAuthConnection(provider);
      return;
    }

    final accessToken = params['access_token'];
    if (accessToken != null) {
      _completeOAuthConnection(provider);
    } else {
      _showError('Aucun token reçu');
      _setLoading(provider, false);
    }
  }

  Future<void> _completeOAuthConnection(String provider) async {
    try {
      final connectedOAuthProviders = await AreaService.getConnectedOAuthProviders();

      setState(() {
        _allServices = _allServices.map((service) {
          if (service.id.toLowerCase() == provider.toLowerCase()) {
            return service.copyWith(
              isConnected: connectedOAuthProviders.contains(service.id.toLowerCase()),
            );
          }
          return service;
        }).toList();
        _loadingStates[provider] = false;
      });

      _showSuccess('${provider.toUpperCase()} connecté!');
    } catch (e) {
      _showError('Erreur de connexion: $e');
      _setLoading(provider, false);
    }
  }

  Future<void> _connectService(Service service) async {
    _setLoading(service.id, true);

    try {
      final launched = await _oauthService.launchOAuth(service.id, forService: true);

      if (!launched) {
        _showError('Impossible d\'ouvrir le navigateur');
        _setLoading(service.id, false);
      }
    } catch (e) {
      _showError('Erreur: $e');
      _setLoading(service.id, false);
    }
  }

  Future<void> _disconnectService(Service service) async {
    final confirm = await _showConfirmDialog(
      'Déconnecter ${service.name}',
      'Êtes-vous sûr de vouloir déconnecter ce service?',
    );

    if (confirm != true) return;

    _setLoading(service.id, true);

    try {
      await _oauthService.unlinkProvider(service.id);

      setState(() {
        _allServices = _allServices.map((s) {
          if (s.id == service.id) {
            return s.copyWith(isConnected: false);
          }
          return s;
        }).toList();
        _loadingStates[service.id] = false;
      });

      _showSuccess('${service.name} déconnecté');
    } catch (e) {
      _showError('Erreur de déconnexion: $e');
      _setLoading(service.id, false);
    }
  }

  void _setLoading(String serviceId, bool loading) {
    if (mounted) {
      setState(() => _loadingStates[serviceId] = loading);
    }
  }

  void _showError(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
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
        content: Text(message),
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
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
            ),
            child: const Text('Déconnecter'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final connectedServices = _allServices.where((s) => s.isConnected).toList();
    final disconnectedServices = _allServices.where((s) => !s.isConnected).toList();

    return Scaffold(
      backgroundColor: const Color(0xFFF3F4F6),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _initializeServices,
              child: CustomScrollView(
                slivers: [
                  SliverAppBar(
                    expandedHeight: 220,
                    pinned: true,
                    backgroundColor: const Color(0xFF4a42cc),
                    elevation: 0,
                    flexibleSpace: FlexibleSpaceBar(
                      centerTitle: true,
                      title: const Text(
                        'My Services',
                        style: TextStyle(
                          fontWeight: FontWeight.w900,
                          fontSize: 24,
                          color: Colors.white,
                          letterSpacing: -0.5,
                        ),
                      ),
                      background: Container(
                        decoration: const BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                            colors: [
                              Color(0xFF4a42cc),
                              Color(0xFF6159d8),
                            ],
                          ),
                          borderRadius: BorderRadius.vertical(
                            bottom: Radius.circular(30),
                          ),
                        ),
                        child: Center(
                          child: Padding(
                            padding: const EdgeInsets.only(top: 80),
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const SizedBox(height: 8),
                                Text(
                                  'Gérez vos connexions de services',
                                  style: TextStyle(
                                    fontSize: 14,
                                    color: Colors.white.withValues(alpha: 0.9),
                                    fontWeight: FontWeight.w500,
                                  ),
                                  textAlign: TextAlign.center,
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),

                  if (connectedServices.isNotEmpty) ...[
                    SliverToBoxAdapter(
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(20, 24, 20, 12),
                        child: Text(
                          'Services connectés (${connectedServices.length})',
                          style: const TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.w700,
                            color: Color(0xFF1f2937),
                          ),
                        ),
                      ),
                    ),
                    SliverPadding(
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      sliver: SliverList(
                        delegate: SliverChildBuilderDelegate(
                          (context, index) {
                            final service = connectedServices[index];
                            return ServiceCardWithAction(
                              service: service,
                              actionLabel: 'Déconnecter',
                              isLoading: _loadingStates[service.id] ?? false,
                              onServiceTap: () {
                              },
                              onActionTap: () => _disconnectService(service),
                            );
                          },
                          childCount: connectedServices.length,
                        ),
                      ),
                    ),
                  ] else ...[
                    SliverToBoxAdapter(
                      child: Padding(
                        padding: const EdgeInsets.all(32),
                        child: Column(
                          children: [
                            Icon(
                              Icons.link_off,
                              size: 64,
                              color: Colors.grey[400],
                            ),
                            const SizedBox(height: 16),
                            Text(
                              'Aucun service connecté',
                              style: TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.w600,
                                color: Colors.grey[700],
                              ),
                            ),
                            const SizedBox(height: 8),
                            Text(
                              'Connectez un service ci-dessous pour commencer',
                              style: TextStyle(
                                fontSize: 14,
                                color: Colors.grey[600],
                              ),
                              textAlign: TextAlign.center,
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],

                  if (disconnectedServices.isNotEmpty) ...[
                    SliverToBoxAdapter(
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(20, 24, 20, 12),
                        child: Text(
                          'Services disponibles (${disconnectedServices.length})',
                          style: const TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.w700,
                            color: Color(0xFF1f2937),
                          ),
                        ),
                      ),
                    ),
                    SliverPadding(
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      sliver: SliverList(
                        delegate: SliverChildBuilderDelegate(
                          (context, index) {
                            final service = disconnectedServices[index];
                            return ServiceCardWithAction(
                              service: service,
                              actionLabel: 'Connecter',
                              isLoading: _loadingStates[service.id] ?? false,
                              onServiceTap: () {
                              },
                              onActionTap: () => _connectService(service),
                            );
                          },
                          childCount: disconnectedServices.length,
                        ),
                      ),
                    ),
                  ],

                  const SliverToBoxAdapter(
                    child: SizedBox(height: 32),
                  ),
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
