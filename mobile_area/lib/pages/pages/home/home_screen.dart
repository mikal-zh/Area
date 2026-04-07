import 'package:flutter/material.dart';
import 'package:flutter/cupertino.dart';
import 'package:mobile_area/config/app_theme.dart';
import 'package:mobile_area/widgets/app_card.dart';
import 'package:mobile_area/widgets/app_button.dart';
import 'package:mobile_area/widgets/app_animations.dart';
import 'package:mobile_area/service/area_service.dart';
import 'applet_details_screen.dart';

class Applet {
  final int? id;
  final String title;
  final String description;
  final String iconIfPath;
  final String iconThenPath;
  final String serviceIfName;
  final String serviceThenName;
  final String? ifDescription;
  final String? thenDescription;
  final bool? active;
  final Map<String, dynamic>? actionConfig;
  final Map<String, dynamic>? reactionConfig;

  Applet({
    this.id,
    required this.title,
    required this.description,
    required this.iconIfPath,
    required this.iconThenPath,
    required this.serviceIfName,
    required this.serviceThenName,
    this.ifDescription,
    this.thenDescription,
    this.active,
    this.actionConfig,
    this.reactionConfig,
  });

  factory Applet.fromUserArea(Map<String, dynamic> area) {
    final name = area['name'] ?? 'Unnamed Area';
    final description = area['description'] ?? 'No description';
    final actionConfig = area['actionConfig'] as Map<String, dynamic>? ?? {};

    final action = area['action'] as Map<String, dynamic>?;
    final actionService = action?['service'] as Map<String, dynamic>?;
    final actionServiceName = actionService?['name'] ?? 'Service';
    final actionDisplayName = action?['displayName'] ?? 'Action';

    // Get first reaction's info from new multi-reaction structure
    final reactions = area['reactions'] as List<dynamic>? ?? [];
    String reactionServiceName = 'Service';
    String reactionDisplayName = 'Reaction';
    Map<String, dynamic> reactionConfig = {};

    if (reactions.isNotEmpty) {
      final firstReaction = reactions[0] as Map<String, dynamic>;
      final reaction = firstReaction['reaction'] as Map<String, dynamic>?;
      final reactionService = reaction?['service'] as Map<String, dynamic>?;
      reactionServiceName = reactionService?['name'] ?? 'Service';
      reactionDisplayName = reaction?['displayName'] ?? 'Reaction';
      reactionConfig = firstReaction['reactionConfig'] as Map<String, dynamic>? ?? {};
    }

    final actionIconPath = 'lib/assets/logo/${actionServiceName.toLowerCase()}.png';
    final reactionIconPath = 'lib/assets/logo/${reactionServiceName.toLowerCase()}.png';

    return Applet(
      id: area['id'],
      title: name,
      description: description,
      iconIfPath: actionIconPath,
      iconThenPath: reactionIconPath,
      serviceIfName: actionServiceName,
      serviceThenName: reactionServiceName,
      ifDescription: actionDisplayName,
      thenDescription: reactionDisplayName,
      active: area['active'] ?? false,
      actionConfig: actionConfig,
      reactionConfig: reactionConfig,
    );
  }
}

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  List<Applet> _userApplets = [];
  List<Applet> _recommendedApplets = [];
  bool _isLoadingUserApplets = true;
  bool _isLoadingRecommended = true;

  @override
  void initState() {
    super.initState();
    _loadUserApplets();
    _loadRecommendedApplets();
  }

  Future<void> _loadUserApplets() async {
    try {
      setState(() => _isLoadingUserApplets = true);
      
      final areas = await AreaService.getUserAreas();
      
      setState(() {
        _userApplets = areas.map((area) => Applet.fromUserArea(area)).toList();
        _isLoadingUserApplets = false;
      });
    } catch (e) {
      setState(() => _isLoadingUserApplets = false);
    }
  }

  Future<void> _loadRecommendedApplets() async {
    try {
      setState(() => _isLoadingRecommended = true);
      
      final areas = await AreaService.getAllAreas();
      
      setState(() {
        _recommendedApplets = areas.take(4).map((area) => Applet(
          title: area.title,
          description: area.description,
          iconIfPath: 'lib/assets/logo/${area.action.serviceName.toLowerCase()}.png',
          iconThenPath: 'lib/assets/logo/${area.reaction.serviceName.toLowerCase()}.png',
          serviceIfName: area.action.serviceName,
          serviceThenName: area.reaction.serviceName,
          ifDescription: area.action.displayName,
          thenDescription: area.reaction.displayName,
        )).toList();
        _isLoadingRecommended = false;
      });
    } catch (e) {
      setState(() => _isLoadingRecommended = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: context.colors.backgroundSecondary,
      appBar: AppBar(
        title: Text(
          "Accueil",
          style: context.textStyles.displaySmall.copyWith(
            fontSize: 28,
          ),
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
      body: RefreshIndicator(
        onRefresh: _loadUserApplets,
        color: context.colors.primary,
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SizedBox(height: AppTheme.spacing16),
              
              if (_userApplets.isNotEmpty) ...[
                Padding(
                  padding: EdgeInsets.symmetric(horizontal: AppTheme.spacing20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Container(
                            width: 4,
                            height: 24,
                            decoration: BoxDecoration(
                              color: context.colors.primary,
                              borderRadius: BorderRadius.circular(2),
                            ),
                          ),
                          SizedBox(width: AppTheme.spacing12),
                          Text(
                            "Mes Applets",
                            style: context.textStyles.headlineMedium,
                          ),
                        ],
                      ),
                      SizedBox(height: AppTheme.spacing8),
                      Padding(
                        padding: EdgeInsets.only(left: AppTheme.spacing16),
                        child: Text(
                          "Vos automatisations actives",
                          style: context.textStyles.bodyMedium.copyWith(
                            color: context.colors.textSecondary,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                SizedBox(height: AppTheme.spacing16),

                ...List.generate(_userApplets.length, (index) {
                  return SlideInAnimation(
                    delay: Duration(milliseconds: 50 * index),
                    child: Padding(
                      padding: EdgeInsets.symmetric(
                        horizontal: AppTheme.spacing16,
                        vertical: AppTheme.spacing8,
                      ),
                      child: _buildAppletCard(context, _userApplets[index]),
                    ),
                  );
                }),

                SizedBox(height: AppTheme.spacing32),
              ],

              if (_isLoadingUserApplets)
                Padding(
                  padding: EdgeInsets.all(AppTheme.spacing32),
                  child: const AppLoadingState(),
                ),

              Padding(
                padding: EdgeInsets.symmetric(horizontal: AppTheme.spacing20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          width: 4,
                          height: 24,
                          decoration: BoxDecoration(
                            color: context.colors.textSecondary,
                            borderRadius: BorderRadius.circular(2),
                          ),
                        ),
                        SizedBox(width: AppTheme.spacing12),
                        Text(
                          "Applets Recommandés",
                          style: context.textStyles.headlineMedium,
                        ),
                      ],
                    ),
                    SizedBox(height: AppTheme.spacing8),
                    Padding(
                      padding: EdgeInsets.only(left: AppTheme.spacing16),
                      child: Text(
                        "Découvrez les automatisations populaires",
                        style: context.textStyles.bodyMedium.copyWith(
                          color: context.colors.textSecondary,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              SizedBox(height: AppTheme.spacing16),

              if (_isLoadingRecommended)
                Padding(
                  padding: EdgeInsets.all(AppTheme.spacing32),
                  child: const AppLoadingState(),
                )
              else if (_recommendedApplets.isEmpty)
                Padding(
                  padding: EdgeInsets.all(AppTheme.spacing32),
                  child: Center(
                    child: Text(
                      "Aucun applet recommandé disponible",
                      style: context.textStyles.bodyMedium.copyWith(
                        color: context.colors.textSecondary,
                      ),
                    ),
                  ),
                )
              else
                ...List.generate(_recommendedApplets.length, (index) {
                  return SlideInAnimation(
                    delay: Duration(milliseconds: 50 * index),
                    child: Padding(
                      padding: EdgeInsets.symmetric(
                        horizontal: AppTheme.spacing16,
                        vertical: AppTheme.spacing8,
                      ),
                      child: _buildAppletCard(context, _recommendedApplets[index]),
                    ),
                  );
                }),

              SizedBox(height: AppTheme.spacing32),

              Padding(
                padding: EdgeInsets.symmetric(horizontal: AppTheme.spacing16),
                child: AppGradientCard(
                  gradient: AppTheme.gradientPrimary,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        "Créer votre propre Applet",
                        style: context.textStyles.headlineSmall.copyWith(
                          color: context.colors.background,
                        ),
                      ),
                      SizedBox(height: AppTheme.spacing12),
                      Text(
                        "Combinez vos services préférés pour créer des automatisations personnalisées",
                        style: context.textStyles.bodyMedium.copyWith(
                          color: context.colors.background,
                        ),
                      ),
                      SizedBox(height: AppTheme.spacing20),
                      SizedBox(
                        width: double.infinity,
                        child: AppButton(
                          text: "Créer un Applet",
                          onPressed: () {
                            Navigator.pushNamed(context, '/create');
                          },
                          variant: AppButtonVariant.secondary,
                        ),
                      ),
                    ],
                  ),
                ),
              ),

              SizedBox(height: AppTheme.spacing64 + 16),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildAppletCard(BuildContext context, Applet applet) {
    return PressAnimation(
      onTap: () {
        showDialog(
          context: context,
          builder: (context) => AppletDetailsScreen(applet: applet),
          barrierDismissible: true,
        );
      },
      child: AppCard(
        padding: EdgeInsets.all(AppTheme.spacing20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              applet.title,
              style: context.textStyles.titleLarge.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
            SizedBox(height: AppTheme.spacing16),

            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: _buildFlowPart(
                    context: context,
                    label: "SI",
                    serviceName: applet.serviceIfName,
                    description: applet.ifDescription ?? '',
                    iconPath: applet.iconIfPath,
                  ),
                ),

                Padding(
                  padding: EdgeInsets.symmetric(horizontal: AppTheme.spacing12),
                  child: Container(
                    padding: EdgeInsets.all(AppTheme.spacing8),
                    decoration: BoxDecoration(
                      color: context.colors.backgroundSecondary,
                      borderRadius: BorderRadius.circular(AppTheme.radiusM),
                    ),
                    child: Icon(
                      CupertinoIcons.arrow_right,
                      color: context.colors.textSecondary,
                      size: 18,
                    ),
                  ),
                ),

                Expanded(
                  child: _buildFlowPart(
                    context: context,
                    label: "ALORS",
                    serviceName: applet.serviceThenName,
                    description: applet.thenDescription ?? '',
                    iconPath: applet.iconThenPath,
                  ),
                ),
              ],
            ),

            SizedBox(height: AppTheme.spacing16),
            
            Container(
              padding: EdgeInsets.symmetric(
                horizontal: AppTheme.spacing12,
                vertical: AppTheme.spacing8,
              ),
              decoration: BoxDecoration(
                color: context.colors.backgroundSecondary,
                borderRadius: BorderRadius.circular(AppTheme.radiusM),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    "Voir les détails",
                    style: context.textStyles.labelMedium.copyWith(
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  SizedBox(width: AppTheme.spacing4),
                  Icon(
                    CupertinoIcons.arrow_right,
                    size: 14,
                    color: context.colors.primary,
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildFlowPart({
    required BuildContext context,
    required String label,
    required String serviceName,
    required String description,
    required String iconPath,
  }) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 56,
          height: 56,
          decoration: BoxDecoration(
            color: context.colors.backgroundSecondary,
            borderRadius: BorderRadius.circular(AppTheme.radiusM),
            border: Border.all(
              color: context.colors.border,
              width: 1,
            ),
          ),
          child: Center(
            child: Image.asset(
              iconPath,
              width: 32,
              height: 32,
              fit: BoxFit.contain,
              errorBuilder: (context, error, stackTrace) {
                return Icon(
                  Icons.apps,
                  color: context.colors.textSecondary,
                  size: 28,
                );
              },
            ),
          ),
        ),
        SizedBox(height: AppTheme.spacing8),
        Text(
          label,
          style: context.textStyles.labelSmall.copyWith(
            fontWeight: FontWeight.bold,
            color: context.colors.textSecondary,
          ),
        ),
        SizedBox(height: AppTheme.spacing4),
        Flexible(
          child: Text(
            serviceName,
            style: context.textStyles.labelMedium.copyWith(
              fontWeight: FontWeight.w600,
            ),
            textAlign: TextAlign.center,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ),
        SizedBox(height: AppTheme.spacing4),
        Flexible(
          child: Text(
            description,
            style: context.textStyles.labelSmall.copyWith(
              color: context.colors.textSecondary,
            ),
            textAlign: TextAlign.center,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ),
      ],
    );
  }
}