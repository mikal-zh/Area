import 'package:flutter/material.dart';
import 'package:flutter/cupertino.dart';
import 'package:mobile_area/config/app_theme.dart';
import 'package:mobile_area/widgets/app_text_field.dart';
import 'package:mobile_area/widgets/app_card.dart';
import 'package:mobile_area/widgets/app_button.dart';
import 'package:mobile_area/widgets/app_dialog.dart';
import 'package:mobile_area/widgets/app_animations.dart';
import 'package:mobile_area/service/area_service.dart';

class CreatedApplet {
  final int id;
  final String title;
  final String serviceIfName;
  final String serviceThenName;
  final String iconIfPath;
  final String iconThenPath;
  final String ifDescription;
  final String thenDescription;
  final bool active;
  final Map<String, dynamic>? actionConfig;
  final Map<String, dynamic>? reactionConfig;

  CreatedApplet({
    required this.id,
    required this.title,
    required this.serviceIfName,
    required this.serviceThenName,
    required this.iconIfPath,
    required this.iconThenPath,
    required this.ifDescription,
    required this.thenDescription,
    this.active = true,
    this.actionConfig,
    this.reactionConfig,
  });

  factory CreatedApplet.fromUserArea(Map<String, dynamic> area) {
    final action = area['action'] as Map<String, dynamic>?;
    final actionService = action?['service'] as Map<String, dynamic>?;
    final actionServiceName = actionService?['name'] ?? 'Service';
    final actionDisplayName = action?['displayName'] ?? 'Action';

    // Get first reaction's info from new multi-reaction structure
    final reactions = area['reactions'] as List<dynamic>? ?? [];
    String reactionServiceName = 'Service';
    String reactionDisplayName = 'Reaction';

    if (reactions.isNotEmpty) {
      final firstReaction = reactions[0] as Map<String, dynamic>;
      final reaction = firstReaction['reaction'] as Map<String, dynamic>?;
      final reactionService = reaction?['service'] as Map<String, dynamic>?;
      reactionServiceName = reactionService?['name'] ?? 'Service';
      reactionDisplayName = reaction?['displayName'] ?? 'Reaction';
    }

    return CreatedApplet(
      id: area['id'] ?? 0,
      title: area['name'] ?? 'Unnamed Applet',
      serviceIfName: actionServiceName,
      serviceThenName: reactionServiceName,
      iconIfPath: 'lib/assets/logo/${actionServiceName.toLowerCase()}.png',
      iconThenPath: 'lib/assets/logo/${reactionServiceName.toLowerCase()}.png',
      ifDescription: actionDisplayName,
      thenDescription: reactionDisplayName,
      active: area['active'] ?? false,
      actionConfig: area['actionConfig'] as Map<String, dynamic>?,
      reactionConfig: area['reactionConfig'] as Map<String, dynamic>?,
    );
  }
}

class ActivityScreen extends StatefulWidget {
  const ActivityScreen({super.key});

  @override
  State<ActivityScreen> createState() => _ActivityScreenState();
}

class _ActivityScreenState extends State<ActivityScreen> {
  final TextEditingController _searchController = TextEditingController();
  List<CreatedApplet> _allApplets = [];
  List<CreatedApplet> _filteredApplets = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadUserApplets();
  }

  Future<void> _loadUserApplets() async {
    try {
      setState(() => _isLoading = true);
      
      final areas = await AreaService.getUserAreas();
      
      setState(() {
        _allApplets = areas.map((area) => CreatedApplet.fromUserArea(area)).toList();
        _filteredApplets = _allApplets;
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _allApplets = [];
        _filteredApplets = [];
        _isLoading = false;
      });
    }
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _filterApplets(String query) {
    setState(() {
      if (query.isEmpty) {
        _filteredApplets = _allApplets;
      } else {
        _filteredApplets = _allApplets
            .where((applet) =>
                applet.title.toLowerCase().contains(query.toLowerCase()))
            .toList();
      }
    });
  }

  void _deleteApplet(CreatedApplet applet) async {
    final confirm = await AppDialog.showConfirm(
      context: context,
      title: "Supprimer cet applet?",
      message: "Êtes-vous sûr de vouloir supprimer \"${applet.title}\"?",
      confirmText: "Oui",
      cancelText: "Non",
      isDanger: true,
    );

    if (confirm == true) {
      try {
        await AreaService.deleteUserArea(applet.id);
        
        // Recharger la liste depuis le serveur pour s'assurer de la synchronisation
        await _loadUserApplets();

        if (mounted) {
          AppDialog.showSuccess(
            context: context,
            message: "\"${applet.title}\" supprimé",
          );
        }
      } catch (e) {
        if (mounted) {
          AppDialog.showError(
            context: context,
            message: "Erreur lors de la suppression",
          );
        }
      }
    }
  }

  void _showAppletDetails(CreatedApplet applet) {
    showDialog(
      context: context,
      builder: (context) => _buildAppletDetailsDialog(applet),
      barrierDismissible: true,
    );
  }

  Widget _buildAppletDetailsDialog(CreatedApplet applet) {
    return Dialog(
      backgroundColor: Colors.transparent,
      insetPadding: const EdgeInsets.all(16),
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(20),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const SizedBox(width: 40),
                  Expanded(
                    child: Text(
                      applet.title,
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                        color: Colors.black87,
                      ),
                      textAlign: TextAlign.center,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  GestureDetector(
                    onTap: () => Navigator.pop(context),
                    child: Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(
                        color: Colors.grey[100],
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: const Center(
                        child: Icon(
                          CupertinoIcons.xmark,
                          color: Colors.black87,
                          size: 18,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),

            const Divider(height: 1),

            Flexible(
              child: SingleChildScrollView(
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Flexible(
                            child: _buildFlowPart(
                              label: "SI",
                              serviceName: applet.serviceIfName,
                              description: applet.ifDescription,
                              iconPath: applet.iconIfPath,
                            ),
                          ),

                          Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 8),
                            child: Icon(
                              CupertinoIcons.arrow_right,
                              color: Colors.grey[400],
                              size: 18,
                            ),
                          ),

                          Flexible(
                            child: _buildFlowPart(
                              label: "ALORS",
                              serviceName: applet.serviceThenName,
                              description: applet.thenDescription,
                              iconPath: applet.iconThenPath,
                            ),
                          ),
                        ],
                      ),

                      const SizedBox(height: 24),

                      SizedBox(
                        width: double.infinity,
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 14),
                          decoration: BoxDecoration(
                            color: Colors.red[100],
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(
                              color: Colors.red[300]!,
                              width: 1.5,
                            ),
                          ),
                          child: GestureDetector(
                            onTap: () {
                              Navigator.pop(context);
                              _deleteApplet(applet);
                            },
                            child: Center(
                              child: Text(
                                "Supprimer cet applet",
                                style: TextStyle(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w600,
                                  color: Colors.red[700],
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildFlowPart({
    required String label,
    required String serviceName,
    required String description,
    required String iconPath,
  }) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 48,
          height: 48,
          decoration: BoxDecoration(
            color: Colors.grey[100],
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: Colors.grey[300]!, width: 1),
          ),
          child: Center(
            child: Image.asset(
              iconPath,
              width: 28,
              height: 28,
              fit: BoxFit.contain,
              errorBuilder: (context, error, stackTrace) {
                return Icon(
                  Icons.apps,
                  color: Colors.grey[600],
                  size: 24,
                );
              },
            ),
          ),
        ),
        const SizedBox(height: 6),
        Text(
          label,
          style: const TextStyle(
            fontSize: 9,
            fontWeight: FontWeight.bold,
            color: Colors.grey,
          ),
        ),
        const SizedBox(height: 2),
        Flexible(
          child: Text(
            serviceName,
            style: const TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              color: Colors.black87,
            ),
            textAlign: TextAlign.center,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ),
        const SizedBox(height: 3),
        Flexible(
          child: Text(
            description,
            style: TextStyle(
              fontSize: 8,
              color: Colors.grey[600],
            ),
            textAlign: TextAlign.center,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: context.colors.backgroundSecondary,
      appBar: AppBar(
        title: Text(
          "Mes Applets",
          style: context.textStyles.headlineMedium,
        ),
        backgroundColor: context.colors.background,
        elevation: 0,
        centerTitle: false,
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Container(
            color: context.colors.border,
            height: 1,
          ),
        ),
      ),
      body: Column(
        children: [
          Container(
            color: context.colors.background,
            padding: EdgeInsets.all(AppTheme.spacing16),
            child: AppSearchField(
              controller: _searchController,
              hint: "Rechercher vos applets...",
              onChanged: _filterApplets,
              onClear: () {
                _searchController.clear();
                _filterApplets('');
              },
            ),
          ),

          Expanded(
            child: _isLoading
                ? const AppLoadingState()
                : _filteredApplets.isEmpty
                    ? AppEmptyState(
                        icon: CupertinoIcons.app_badge,
                        title: "Aucun applet créé",
                        message: "Vous n'avez pas encore créé d'applet",
                        action: AppButton(
                          text: "Créer un applet",
                          onPressed: () {
                            Navigator.pushNamed(context, '/create');
                          },
                        ),
                      )
                : SingleChildScrollView(
                    child: Padding(
                      padding: EdgeInsets.symmetric(
                        horizontal: AppTheme.spacing16,
                        vertical: AppTheme.spacing12,
                      ),
                      child: Column(
                        children: [
                          ...List.generate(_filteredApplets.length, (index) {
                            return SlideInAnimation(
                              delay: Duration(milliseconds: 30 * index),
                              child: Padding(
                                padding: EdgeInsets.only(bottom: AppTheme.spacing12),
                                child: _buildAppletCard(_filteredApplets[index]),
                              ),
                            );
                          }),
                        ],
                      ),
                    ),
                  ),
          ),
        ],
      ),
    );
  }

  Widget _buildAppletCard(CreatedApplet applet) {
    return GestureDetector(
      onTap: () => _showAppletDetails(applet),
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.06),
              blurRadius: 8,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                applet.title,
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                  color: Colors.black87,
                ),
              ),
              const SizedBox(height: 14),

              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: _buildFlowPart(
                      label: "SI",
                      serviceName: applet.serviceIfName,
                      description: applet.ifDescription,
                      iconPath: applet.iconIfPath,
                    ),
                  ),

                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 8),
                    child: Icon(
                      CupertinoIcons.arrow_right,
                      color: Colors.grey[400],
                      size: 20,
                    ),
                  ),

                  Expanded(
                    child: _buildFlowPart(
                      label: "ALORS",
                      serviceName: applet.serviceThenName,
                      description: applet.thenDescription,
                      iconPath: applet.iconThenPath,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}