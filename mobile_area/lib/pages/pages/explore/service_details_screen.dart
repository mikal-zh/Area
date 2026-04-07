import 'package:flutter/material.dart';
import 'package:flutter/cupertino.dart';
import 'package:mobile_area/config/app_theme.dart';
import 'package:mobile_area/service/oauth_service.dart';
import 'package:mobile_area/service/area_service.dart';
import 'package:mobile_area/models/api_models.dart';
import 'package:mobile_area/widgets/parameter_form.dart';

class ServiceDetailsScreen extends StatefulWidget {
  final String serviceName;
  final Color serviceColor;
  final bool isConnected;
  final VoidCallback? onConnectionChanged;

  const ServiceDetailsScreen({
    super.key,
    required this.serviceName,
    required this.serviceColor,
    this.isConnected = false,
    this.onConnectionChanged,
  });

  @override
  State<ServiceDetailsScreen> createState() => _ServiceDetailsScreenState();
}

class _ServiceDetailsScreenState extends State<ServiceDetailsScreen>
    with SingleTickerProviderStateMixin {
  late bool _isConnected;
  bool _isLoading = false;
  bool _isLoadingData = true;
  late TabController _tabController;
  List<ActionModel> _actions = [];
  List<ReactionModel> _reactions = [];
  String? _errorMessage;

  String get _logoPath => 'lib/assets/logo/${widget.serviceName.toLowerCase()}.png';

  @override
  void initState() {
    super.initState();
    _isConnected = widget.isConnected;
    _tabController = TabController(length: 2, vsync: this);
    _loadServiceData();
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  Future<void> _loadServiceData() async {
    setState(() {
      _isLoadingData = true;
      _errorMessage = null;
    });

    try {
      final services = await AreaService.getAllServicesWithDetails();
      final service = services.firstWhere(
        (s) => s.name.toLowerCase() == widget.serviceName.toLowerCase(),
        orElse: () => throw Exception('Service non trouvé'),
      );

      setState(() {
        _actions = service.actions;
        _reactions = service.reactions;
        _isLoadingData = false;
      });
    } catch (e) {
      setState(() {
        _errorMessage = 'Impossible de charger les données du service';
        _isLoadingData = false;
      });
    }
  }

  void _handleOAuthConnection() async {
    if (_isConnected) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Vous êtes déjà connecté à ${widget.serviceName}'),
          backgroundColor: Colors.green,
          duration: const Duration(seconds: 2),
        ),
      );
      return;
    }

    setState(() => _isLoading = true);

    try {
      final oauthService = OAuthService();
      final providerName = widget.serviceName.toLowerCase();

      final launched = await oauthService.launchOAuth(providerName, forService: true);

      if (!launched) {
        throw Exception('Impossible de lancer l\'authentification');
      }

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Authentification lancée pour ${widget.serviceName}'),
            backgroundColor: AppTheme.primary,
            duration: const Duration(seconds: 2),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Erreur de connexion: $e'),
            backgroundColor: Colors.red,
            duration: const Duration(seconds: 3),
          ),
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.background,
      appBar: AppBar(
        title: Text(
          widget.serviceName,
          style: const TextStyle(
            color: Colors.black87,
            fontWeight: FontWeight.w600,
            fontSize: 24,
          ),
        ),
        backgroundColor: Colors.white,
        elevation: 0.5,
        centerTitle: false,
        leading: GestureDetector(
          onTap: () => Navigator.pop(context),
          child: Center(
            child: Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: Colors.grey[100],
                borderRadius: BorderRadius.circular(8),
              ),
              child: const Icon(
                CupertinoIcons.back,
                color: Colors.black87,
                size: 20,
              ),
            ),
          ),
        ),
      ),
      body: Column(
        children: [
          Container(
            color: Colors.white,
            padding: const EdgeInsets.all(16),
            child: _buildOAuthButton(),
          ),

          Container(
            color: Colors.white,
            child: TabBar(
              controller: _tabController,
              labelColor: AppTheme.primary,
              unselectedLabelColor: Colors.grey[600],
              indicatorColor: AppTheme.primary,
              indicatorWeight: 3,
              labelStyle: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
              ),
              unselectedLabelStyle: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w500,
              ),
              tabs: [
                Tab(text: "Actions (${_actions.length})"),
                Tab(text: "Réactions (${_reactions.length})"),
              ],
            ),
          ),

          Expanded(
            child: _buildContent(),
          ),
        ],
      ),
    );
  }

  Widget _buildContent() {
    if (_isLoadingData) {
      return const Center(
        child: CircularProgressIndicator(),
      );
    }

    if (_errorMessage != null) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.error_outline, color: Colors.red, size: 48),
            const SizedBox(height: 16),
            Text(
              _errorMessage!,
              style: TextStyle(
                fontSize: 16,
                color: Colors.grey[700],
                fontWeight: FontWeight.w500,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 16),
            ElevatedButton.icon(
              onPressed: _loadServiceData,
              icon: const Icon(Icons.refresh),
              label: const Text('Réessayer'),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppTheme.primary,
                foregroundColor: Colors.white,
              ),
            ),
          ],
        ),
      );
    }

    return TabBarView(
      controller: _tabController,
      children: [
        _buildActionsList(),
        _buildReactionsList(),
      ],
    );
  }

  Widget _buildActionsList() {
    if (_actions.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              CupertinoIcons.bolt,
              size: 48,
              color: Colors.grey[400],
            ),
            const SizedBox(height: 16),
            Text(
              "Aucune action disponible",
              style: TextStyle(
                fontSize: 16,
                color: Colors.grey[600],
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _actions.length,
      itemBuilder: (context, index) {
        final action = _actions[index];
        return _buildActionReactionCard(
          title: action.displayName,
          description: action.description,
          scope: action.scope,
          parameters: action.parameters,
          isAction: true,
        );
      },
    );
  }

  Widget _buildReactionsList() {
    if (_reactions.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              CupertinoIcons.arrow_turn_down_right,
              size: 48,
              color: Colors.grey[400],
            ),
            const SizedBox(height: 16),
            Text(
              "Aucune réaction disponible",
              style: TextStyle(
                fontSize: 16,
                color: Colors.grey[600],
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _reactions.length,
      itemBuilder: (context, index) {
        final reaction = _reactions[index];
        return _buildActionReactionCard(
          title: reaction.displayName,
          description: reaction.description,
          scope: reaction.scope,
          parameters: reaction.parameters,
          isAction: false,
        );
      },
    );
  }

  Widget _buildActionReactionCard({
    required String title,
    required String description,
    required List<String> scope,
    required List<ParameterModel> parameters,
    required bool isAction,
  }) {
    const nonOAuthServices = ['timer', 'mailer', 'webhook', 'weather'];
    final needsOAuth = !nonOAuthServices.contains(widget.serviceName.toLowerCase());

    return GestureDetector(
      onTap: () {
        if (needsOAuth && !_isConnected) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text('Veuillez d\'abord vous connecter à ${widget.serviceName}'),
              backgroundColor: Colors.orange,
              duration: const Duration(seconds: 2),
            ),
          );
          return;
        }

        if (parameters.isNotEmpty) {
          _showParameterDialog(
            title: title,
            description: description,
            parameters: parameters,
            isAction: isAction,
          );
        } else {
          _navigateToCreate(
            title: title,
            description: description,
            parameters: parameters,
            scope: scope,
            isAction: isAction,
            parameterValues: {},
          );
        }
      },
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: Colors.grey[200]!,
            width: 1,
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.06),
              blurRadius: 8,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: isAction
                          ? Colors.blue[50]
                          : Colors.orange[50],
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      isAction ? 'ACTION' : 'RÉACTION',
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                        color: isAction ? Colors.blue[700] : Colors.orange[700],
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      title,
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                        color: Colors.black87,
                      ),
                    ),
                  ),
                  Icon(
                    CupertinoIcons.arrow_right,
                    size: 18,
                    color: Colors.grey[400],
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                description,
                style: TextStyle(
                  fontSize: 14,
                  color: Colors.grey[700],
                  height: 1.4,
                ),
              ),
              if (_isConnected) ...[
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  decoration: BoxDecoration(
                    color: AppTheme.primary.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        CupertinoIcons.hand_point_right,
                        size: 14,
                        color: AppTheme.primary,
                      ),
                      const SizedBox(width: 6),
                      Text(
                        'Appuyez pour créer un Applet',
                        style: TextStyle(
                          fontSize: 11,
                          color: AppTheme.primary,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              if (parameters.isNotEmpty) ...[
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: Colors.grey[50],
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: Colors.grey[200]!),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(
                            CupertinoIcons.settings,
                            size: 14,
                            color: Colors.grey[600],
                          ),
                          const SizedBox(width: 6),
                          Text(
                            'Paramètres requis:',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: Colors.grey[700],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      ...parameters.map((param) {
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 4),
                          child: Row(
                            children: [
                              Text(
                                '• ${param.name}',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: Colors.grey[800],
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                              const SizedBox(width: 4),
                              Text(
                                '(${param.type})',
                                style: TextStyle(
                                  fontSize: 11,
                                  color: Colors.grey[600],
                                  fontStyle: FontStyle.italic,
                                ),
                              ),
                              if (param.required)
                                Container(
                                  margin: const EdgeInsets.only(left: 6),
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 6,
                                    vertical: 2,
                                  ),
                                  decoration: BoxDecoration(
                                    color: Colors.red[50],
                                    borderRadius: BorderRadius.circular(4),
                                  ),
                                  child: Text(
                                    'requis',
                                    style: TextStyle(
                                      fontSize: 9,
                                      color: Colors.red[700],
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ),
                            ],
                          ),
                        );
                      }).toList(),
                    ],
                  ),
                ),
              ],
              if (scope.isNotEmpty) ...[
                const SizedBox(height: 8),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: scope.map((s) {
                    return Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: widget.serviceColor.withOpacity(0.1),
                        borderRadius: BorderRadius.circular(6),
                        border: Border.all(
                          color: widget.serviceColor.withOpacity(0.3),
                        ),
                      ),
                      child: Text(
                        s,
                        style: TextStyle(
                          fontSize: 11,
                          color: widget.serviceColor,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    );
                  }).toList(),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildOAuthButton() {
    const nonOAuthServices = ['timer', 'mailer', 'webhook', 'weather'];
    final needsOAuth = !nonOAuthServices.contains(widget.serviceName.toLowerCase());

    if (!needsOAuth) {
      return const SizedBox.shrink();
    }

    return Container(
      decoration: BoxDecoration(
        color: _isConnected
            ? Colors.green[50]
            : widget.serviceColor.withOpacity(0.05),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: _isConnected
              ? Colors.green
              : widget.serviceColor.withOpacity(0.3),
          width: 2,
        ),
      ),
      padding: const EdgeInsets.all(16),
      child: Row(
        children: [
          Container(
            width: 56,
            height: 56,
            decoration: BoxDecoration(
              color: _isConnected
                  ? Colors.green.withOpacity(0.1)
                  : widget.serviceColor.withOpacity(0.1),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Center(
              child: Image.asset(
                _logoPath,
                width: 32,
                height: 32,
                fit: BoxFit.contain,
                errorBuilder: (context, error, stackTrace) {
                  return Icon(
                    Icons.apps,
                    color: _isConnected ? Colors.green : widget.serviceColor,
                    size: 28,
                  );
                },
              ),
            ),
          ),

          const SizedBox(width: 16),

          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  _isConnected ? "Connecté" : "Se connecter à ${widget.serviceName}",
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                    color: _isConnected ? Colors.green : Colors.black87,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  _isConnected
                      ? "Vous pouvez maintenant utiliser les applets"
                      : "Connectez-vous pour accéder aux applets",
                  style: TextStyle(
                    fontSize: 12,
                    color: Colors.grey[600],
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(width: 12),

          if (_isLoading)
            SizedBox(
              width: 24,
              height: 24,
              child: CircularProgressIndicator(
                strokeWidth: 2,
                valueColor: AlwaysStoppedAnimation<Color>(widget.serviceColor),
              ),
            )
          else if (_isConnected)
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: Colors.green.withOpacity(0.1),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Icon(
                CupertinoIcons.check_mark,
                color: Colors.green,
                size: 16,
              ),
            )
          else
            GestureDetector(
              onTap: _handleOAuthConnection,
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 8,
                ),
                decoration: BoxDecoration(
                  color: widget.serviceColor,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: const Text(
                  "Connecter",
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                    color: Colors.white,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  void _showParameterDialog({
    required String title,
    required String description,
    required List<ParameterModel> parameters,
    required bool isAction,
  }) {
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
                style: const TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                description,
                style: TextStyle(
                  fontSize: 14,
                  color: Colors.grey[600],
                  fontWeight: FontWeight.normal,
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
                  _navigateToCreate(
                    title: title,
                    description: description,
                    parameters: parameters,
                    scope: [],
                    isAction: isAction,
                    parameterValues: parameterValues,
                  );
                }
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.blue,
                foregroundColor: Colors.white,
              ),
              child: const Text('Continuer'),
            ),
          ],
        );
      },
    );
  }

  void _navigateToCreate({
    required String title,
    required String description,
    required List<ParameterModel> parameters,
    required List<String> scope,
    required bool isAction,
    required Map<String, dynamic> parameterValues,
  }) {
    Navigator.pushNamed(
      context,
      '/create',
      arguments: {
        'preselected': isAction ? 'action' : 'reaction',
        'service': widget.serviceName,
        'name': title,
        'description': description,
        'parameters': parameters,
        'scope': scope,
        'parameterValues': parameterValues,
      },
    );
  }
}