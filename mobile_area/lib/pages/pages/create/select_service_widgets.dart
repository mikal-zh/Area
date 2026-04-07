import 'package:flutter/material.dart';
import 'package:flutter/cupertino.dart';
import 'package:mobile_area/config/app_theme.dart';
import 'package:mobile_area/pages/pages/create/create_area_models.dart';
import 'package:mobile_area/service/area_service.dart';
import 'package:mobile_area/models/api_models.dart';
import 'package:mobile_area/widgets/parameter_form.dart';
import 'package:mobile_area/service/oauth_service.dart';
import 'package:mobile_area/widgets/app_card.dart';
import 'package:mobile_area/widgets/app_button.dart';
import 'package:mobile_area/widgets/app_animations.dart';
import 'package:mobile_area/widgets/app_dialog.dart';

class ServiceData {
  final String id;
  final int numericId;
  final String name;
  final String logoPath;
  final Color color;

  ServiceData({
    required this.id,
    required this.numericId,
    required this.name,
    required this.logoPath,
    required this.color,
  });
}

class SelectServiceScreen extends StatefulWidget {
  final bool isForTrigger;
  final Function(ServiceData) onServiceSelected;

  const SelectServiceScreen({
    super.key,
    required this.isForTrigger,
    required this.onServiceSelected,
  });

  @override
  State<SelectServiceScreen> createState() => _SelectServiceScreenState();
}

class _SelectServiceScreenState extends State<SelectServiceScreen> {
  late Future<List<ServiceWithDetails>> _servicesFuture;

  @override
  void initState() {
    super.initState();
    _servicesFuture = AreaService.getAllServicesWithDetails();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: context.colors.background,
      appBar: AppBar(
        title: Text(
          widget.isForTrigger ? "Choisir le déclencheur" : "Choisir l'action",
          style: context.textStyles.headlineMedium,
        ),
        backgroundColor: context.colors.surface,
        elevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
      body: FutureBuilder<List<ServiceWithDetails>>(
        future: _servicesFuture,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const AppLoadingState();
          }

          if (snapshot.hasError) {
            return _buildErrorView(snapshot.error);
          }

          final services = snapshot.data ?? [];

          if (services.isEmpty) {
            return _buildEmptyView();
          }

          return _buildServicesList(services);
        },
      ),
    );
  }

  Widget _buildErrorView(Object? error) {
    return AppErrorState(
      title: 'Erreur lors du chargement des services',
      message: error.toString(),
      onRetry: () {
        setState(() {
          _servicesFuture = AreaService.getAllServicesWithDetails();
        });
      },
    );
  }

  Widget _buildEmptyView() {
    return const AppEmptyState(
      icon: Icons.inbox_outlined,
      title: 'Aucun service disponible',
    );
  }

  Widget _buildServicesList(List<ServiceWithDetails> services) {
    return ListView.builder(
      padding: EdgeInsets.all(AppTheme.spacingM),
      itemCount: services.length,
      itemBuilder: (context, index) {
        final service = services[index];
        final hasActions = service.actions.isNotEmpty;
        final hasReactions = service.reactions.isNotEmpty;

        if (widget.isForTrigger && !hasActions) return const SizedBox.shrink();
        if (!widget.isForTrigger && !hasReactions) return const SizedBox.shrink();

        final logoPath = 'lib/assets/logo/${service.name.toLowerCase()}.png';
        final color = service.getColor();

        return SlideInAnimation(
          delay: Duration(milliseconds: 30 * index),
          child: Padding(
            padding: EdgeInsets.only(bottom: AppTheme.spacing12),
            child: _buildServiceCard(service, logoPath, color),
          ),
        );
      },
    );
  }

  Widget _buildServiceCard(
      ServiceWithDetails service, String logoPath, Color color) {
    return PressAnimation(
      onTap: () => widget.onServiceSelected(
        ServiceData(
          id: service.id.toString(),
          numericId: service.id,
          name: service.name,
          logoPath: logoPath,
          color: color,
        ),
      ),
      child: Container(
        padding: EdgeInsets.all(AppTheme.spacingM),
        decoration: BoxDecoration(
          color: context.colors.surface,
          borderRadius: BorderRadius.circular(AppTheme.radiusM),
          boxShadow: [AppTheme.shadowSM],
        ),
        child: Row(
          children: [
            Container(
              width: 56,
              height: 56,
              decoration: BoxDecoration(
                color: color.withOpacity(0.1),
                borderRadius: BorderRadius.circular(AppTheme.radiusM),
              ),
              child: Center(
                child: Image.asset(
                  logoPath,
                  width: 32,
                  height: 32,
                  fit: BoxFit.contain,
                  errorBuilder: (context, error, stackTrace) {
                    return Icon(Icons.apps, color: AppTheme.onSurface, size: 28);
                  },
                ),
              ),
            ),
            SizedBox(width: AppTheme.spacingM),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    service.name,
                    style: context.textStyles.titleMedium,
                  ),
                  SizedBox(height: AppTheme.spacing4),
                  Text(
                    widget.isForTrigger
                        ? '${service.actions.length} action(s)'
                        : '${service.reactions.length} réaction(s)',
                    style: context.textStyles.bodySmall,
                  ),
                ],
              ),
            ),
            Icon(CupertinoIcons.arrow_right, color: AppTheme.onSurfaceVariant, size: 16),
          ],
        ),
      ),
    );
  }
}

class SelectActionScreen extends StatefulWidget {
  final int serviceId;
  final String serviceName;
  final String logoPath;
  final Color color;
  final bool isForTrigger;
  final Function(dynamic) onActionSelected;

  const SelectActionScreen({
    super.key,
    required this.serviceId,
    required this.serviceName,
    required this.logoPath,
    required this.color,
    required this.isForTrigger,
    required this.onActionSelected,
  });

  @override
  State<SelectActionScreen> createState() => _SelectActionScreenState();
}

class _SelectActionScreenState extends State<SelectActionScreen> {
  late Future<List<dynamic>> _itemsFuture;
  bool _isConnected = true;
  bool _isCheckingConnection = true;
  bool _isConnecting = false;
  List<String> _connectedProviders = [];

  @override
  void initState() {
    super.initState();
    _checkConnectionAndLoadItems();
  }

  Future<void> _checkConnectionAndLoadItems() async {
    setState(() => _isCheckingConnection = true);

    try {
      final providers = await AreaService.getConnectedOAuthProviders();
      final needsOAuth = _serviceNeedsOAuth(widget.serviceName);
      final isConnected = !needsOAuth || providers.contains(widget.serviceName.toLowerCase());

      setState(() {
        _connectedProviders = providers;
        _isConnected = isConnected;
        _isCheckingConnection = false;
      });

      _itemsFuture = _loadItems();
    } catch (e) {
      setState(() {
        _isCheckingConnection = false;
        _isConnected = false;
      });
      _itemsFuture = Future.value([]);
    }
  }

  bool _serviceNeedsOAuth(String serviceName) {
    const nonOAuthServices = ['timer', 'mailer', 'webhook', 'logger', 'database', 'notification', 'sms', 'weather'];
    return !nonOAuthServices.contains(serviceName.toLowerCase());
  }

  Future<List<dynamic>> _loadItems() async {
    if (widget.isForTrigger) {
      return await AreaService.getServiceActions(widget.serviceId);
    } else {
      return await AreaService.getServiceReactions(widget.serviceId);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: context.colors.background,
      appBar: AppBar(
        title: Text(
          widget.serviceName,
          style: context.textStyles.headlineMedium,
        ),
        backgroundColor: context.colors.surface,
        elevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
      body: _isCheckingConnection
          ? const AppLoadingState()
          : Column(
              children: [
                if (!_isConnected) _buildConnectionBanner(),
                Expanded(
                  child: FutureBuilder<List<dynamic>>(
                    future: _itemsFuture,
                    builder: (context, snapshot) {
                      if (snapshot.connectionState == ConnectionState.waiting) {
                        return const AppLoadingState();
                      }

                      if (snapshot.hasError) {
                        return _buildErrorView(snapshot.error);
                      }

                      final items = snapshot.data ?? [];

                      if (items.isEmpty) {
                        return _buildEmptyView();
                      }

                      return _buildItemsList(items);
                    },
                  ),
                ),
              ],
            ),
    );
  }

  Widget _buildConnectionBanner() {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(AppTheme.spacingM),
      decoration: BoxDecoration(
        color: AppTheme.warning.withOpacity(0.1),
        border: Border(
          bottom: BorderSide(color: AppTheme.warning, width: 1),
        ),
      ),
      child: Column(
        children: [
          Row(
            children: [
              Icon(Icons.warning_amber_rounded, color: AppTheme.warning, size: 24),
              SizedBox(width: AppTheme.spacing12),
              Expanded(
                child: Text(
                  'Connexion requise',
                  style: context.textStyles.titleMedium.copyWith(
                    color: AppTheme.warning,
                  ),
                ),
              ),
            ],
          ),
          SizedBox(height: AppTheme.spacing8),
          Text(
            'Vous devez vous connecter à ${widget.serviceName} pour utiliser ce service.',
            style: context.textStyles.bodyMedium,
          ),
          SizedBox(height: AppTheme.spacing12),
          SizedBox(
            width: double.infinity,
            child: AppButton(
              text: _isConnecting ? 'Connexion...' : 'Se connecter à ${widget.serviceName}',
              onPressed: _isConnecting ? null : _handleOAuthConnection,
              icon: _isConnecting ? null : Icons.link,
              isLoading: _isConnecting,
              variant: AppButtonVariant.primary,
              isExpanded: true,
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _handleOAuthConnection() async {
    setState(() => _isConnecting = true);

    try {
      final oauthService = OAuthService();
      final providerName = widget.serviceName.toLowerCase();

      final launched = await oauthService.launchOAuth(providerName, forService: true);

      if (!launched) {
        throw Exception('Impossible de lancer l\'authentification');
      }

      await Future.delayed(const Duration(seconds: 2));

      if (mounted) {
        await _checkConnectionAndLoadItems();

        if (_isConnected) {
          AppDialog.showSuccess(
            context: context,
            message: 'Connecté avec succès à ${widget.serviceName}',
          );
        }
      }
    } catch (e) {
      if (mounted) {
        AppDialog.showError(
          context: context,
          message: 'Erreur de connexion: $e',
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isConnecting = false);
      }
    }
  }

  Widget _buildErrorView(Object? error) {
    return AppErrorState(
      title: 'Erreur lors du chargement',
      message: error.toString(),
      onRetry: () {
        setState(() {
          _itemsFuture = _loadItems();
        });
      },
    );
  }

  Widget _buildEmptyView() {
    return AppEmptyState(
      icon: Icons.inbox_outlined,
      title: widget.isForTrigger
          ? 'Aucune action disponible'
          : 'Aucune réaction disponible',
    );
  }

  Widget _buildItemsList(List<dynamic> items) {
    return ListView.builder(
      padding: EdgeInsets.all(AppTheme.spacingM),
      itemCount: items.length,
      itemBuilder: (context, index) {
        return SlideInAnimation(
          delay: Duration(milliseconds: 30 * index),
          child: _buildItemCard(items[index]),
        );
      },
    );
  }

  Widget _buildItemCard(dynamic item) {
    final String displayName;
    final String description;

    if (widget.isForTrigger) {
      final action = item as ActionModel;
      displayName = action.displayName;
      description = action.description;
    } else {
      final reaction = item as ReactionModel;
      displayName = reaction.displayName;
      description = reaction.description;
    }

    return Padding(
      padding: EdgeInsets.only(bottom: AppTheme.spacing12),
      child: Opacity(
        opacity: _isConnected ? 1.0 : 0.5,
        child: PressAnimation(
          onTap: _isConnected ? () => _handleItemTap(item) : () {},
          child: Container(
            padding: EdgeInsets.all(AppTheme.spacingM),
            decoration: BoxDecoration(
              color: _isConnected ? AppTheme.surface : AppTheme.surfaceVariant,
              borderRadius: BorderRadius.circular(AppTheme.radiusM),
              border: Border.all(
                color: _isConnected ? widget.color.withOpacity(0.2) : AppTheme.outline,
                width: 1,
              ),
              boxShadow: _isConnected ? [AppTheme.shadowSM] : [],
            ),
            child: Row(
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: _isConnected ? widget.color.withOpacity(0.1) : AppTheme.surfaceVariant,
                    borderRadius: BorderRadius.circular(AppTheme.radiusS),
                  ),
                  child: Center(
                    child: Image.asset(
                      widget.logoPath,
                      width: 28,
                      height: 28,
                      fit: BoxFit.contain,
                      errorBuilder: (context, error, stackTrace) {
                        return Icon(
                          Icons.apps,
                          color: _isConnected ? widget.color : AppTheme.onSurfaceVariant,
                          size: 24,
                        );
                      },
                    ),
                  ),
                ),
                SizedBox(width: AppTheme.spacingM),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        displayName,
                        style: context.textStyles.titleSmall.copyWith(
                          color: _isConnected ? AppTheme.onSurface : AppTheme.onSurfaceVariant,
                        ),
                      ),
                      SizedBox(height: AppTheme.spacing4),
                      Text(
                        description,
                        style: context.textStyles.bodySmall.copyWith(
                          color: _isConnected ? AppTheme.onSurfaceVariant : AppTheme.onSurfaceVariant.withOpacity(0.7),
                        ),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ),
                ),
                Icon(
                  _isConnected ? CupertinoIcons.arrow_right : Icons.lock_outline,
                  color: AppTheme.onSurfaceVariant,
                  size: 20,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  void _handleItemTap(dynamic item) {
    if (widget.isForTrigger) {
      final action = item as ActionModel;
      _showParameterDialog(
        context: context,
        title: action.displayName,
        description: action.description,
        parameters: action.parameters,
        onConfirm: (parameterValues) {
          widget.onActionSelected(
            SelectedTrigger(
              serviceId: widget.serviceId.toString(),
              serviceName: widget.serviceName,
              actionDatabaseId: action.id,
              actionId: action.name,
              actionName: action.displayName,
              iconPath: 'icon',
              parameters: parameterValues,
              parameterDefinitions: action.parameters,
            ),
          );
        },
      );
    } else {
      final reaction = item as ReactionModel;
      _showParameterDialog(
        context: context,
        title: reaction.displayName,
        description: reaction.description,
        parameters: reaction.parameters,
        onConfirm: (parameterValues) {
          widget.onActionSelected(
            SelectedReaction(
              serviceId: widget.serviceId.toString(),
              serviceName: widget.serviceName,
              reactionDatabaseId: reaction.id,
              reactionId: reaction.name,
              reactionName: reaction.displayName,
              iconPath: 'icon',
              parameters: parameterValues,
              parameterDefinitions: reaction.parameters,
            ),
          );
        },
      );
    }
  }

  void _showParameterDialog({
    required BuildContext context,
    required String title,
    required String description,
    required List<ParameterModel> parameters,
    required Function(Map<String, dynamic>) onConfirm,
  }) {
    if (parameters.isEmpty) {
      onConfirm({});
      return;
    }

    final formKey = GlobalKey<FormState>();
    Map<String, dynamic> parameterValues = {};

    showDialog(
      context: context,
      builder: (BuildContext dialogContext) {
        return AlertDialog(
          title: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: context.textStyles.titleLarge,
              ),
              SizedBox(height: AppTheme.spacing8),
              Text(
                description,
                style: context.textStyles.bodyMedium.copyWith(
                  color: AppTheme.onSurfaceVariant,
                ),
              ),
            ],
          ),
          content: SingleChildScrollView(
            child: Form(
              key: formKey,
              child: ParameterForm(
                parameters: parameters,
                initialValues: const {},
                onParametersChanged: (values) {
                  parameterValues = values;
                },
              ),
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(),
              child: const Text('Annuler'),
            ),
            ElevatedButton(
              onPressed: () {
                if (formKey.currentState?.validate() ?? false) {
                  Navigator.of(dialogContext).pop();
                  onConfirm(parameterValues);
                }
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.blue,
                foregroundColor: Colors.white,
              ),
              child: const Text('Confirmer'),
            ),
          ],
        );
      },
    );
  }
}
