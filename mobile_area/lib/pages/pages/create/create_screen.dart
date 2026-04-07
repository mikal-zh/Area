import 'package:flutter/material.dart';
import 'package:flutter/cupertino.dart';
import 'package:mobile_area/config/app_theme.dart';
import 'package:mobile_area/pages/pages/create/create_area_models.dart';
import 'package:mobile_area/pages/pages/create/select_service_widgets.dart';
import 'package:mobile_area/service/area_service.dart';
import 'package:mobile_area/widgets/parameter_edit_dialog.dart';
import 'package:mobile_area/models/api_models.dart';
import 'package:mobile_area/widgets/app_button.dart';
import 'package:mobile_area/widgets/app_card.dart';
import 'package:mobile_area/widgets/app_dialog.dart';
import 'package:mobile_area/widgets/app_animations.dart';
import 'create_review_screen.dart';

class CreateScreen extends StatefulWidget {
  final Map<String, dynamic>? preselectedData;

  const CreateScreen({super.key, this.preselectedData});

  @override
  State<CreateScreen> createState() => _CreateScreenState();
}

class _CreateScreenState extends State<CreateScreen> {
  SelectedTrigger? trigger;
  List<SelectedReaction> reactions = [];

  @override
  void initState() {
    super.initState();
    _handlePreselectedData();
  }

  void _handlePreselectedData() {
    if (widget.preselectedData == null) return;

    final type = widget.preselectedData!['preselected'] as String?;
    final serviceName = widget.preselectedData!['service'] as String?;
    final actionName = widget.preselectedData!['name'] as String?;
    final description = widget.preselectedData!['description'] as String?;
    final parameters = widget.preselectedData!['parameters'] as List?;
    final parameterValues =
        widget.preselectedData!['parameterValues'] as Map<String, dynamic>?;

    if (type == 'action' && serviceName != null && actionName != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _preloadAction(serviceName, actionName, description ?? '',
            parameters ?? [], parameterValues ?? {});
      });
    } else if (type == 'reaction' &&
        serviceName != null &&
        actionName != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _preloadReaction(serviceName, actionName, description ?? '',
            parameters ?? [], parameterValues ?? {});
      });
    }
  }

  Future<void> _preloadAction(
      String serviceName,
      String actionName,
      String description,
      List parameters,
      Map<String, dynamic> parameterValues) async {
    try {
      final services = await AreaService.getAllServicesWithDetails();
      final service = services.firstWhere(
        (s) => s.name.toLowerCase() == serviceName.toLowerCase(),
        orElse: () => throw Exception('Service not found'),
      );

      final action = service.actions.firstWhere(
        (a) => a.name == actionName,
        orElse: () => throw Exception('Action not found in service'),
      );

      final parameterModels = parameters.map<ParameterModel>((p) {
        if (p is ParameterModel) return p;
        return ParameterModel.fromJson(p as Map<String, dynamic>);
      }).toList();

      final selectedTrigger = SelectedTrigger(
        serviceId: service.id.toString(),
        serviceName: service.name,
        actionDatabaseId: action.id,
        actionId: actionName,
        actionName: actionName,
        iconPath: 'lib/assets/logo/${serviceName.toLowerCase()}.png',
        parameters: parameterValues,
        parameterDefinitions: parameterModels,
      );

      setState(() {
        trigger = selectedTrigger;
      });

      if (mounted) {
        AppDialog.showSuccess(
          context: context,
          message: 'Action "$actionName" de $serviceName pré-sélectionnée',
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Erreur lors du chargement: $e'),
            backgroundColor: Colors.red,
            duration: const Duration(seconds: 2),
          ),
        );
      }
    }
  }

  Future<void> _preloadReaction(
      String serviceName,
      String reactionName,
      String description,
      List parameters,
      Map<String, dynamic> parameterValues) async {
    try {
      final services = await AreaService.getAllServicesWithDetails();
      final service = services.firstWhere(
        (s) => s.name.toLowerCase() == serviceName.toLowerCase(),
        orElse: () => throw Exception('Service not found'),
      );

      final reactionModel = service.reactions.firstWhere(
        (r) => r.name == reactionName,
        orElse: () => throw Exception('Reaction not found in service'),
      );

      final parameterModels = parameters.map((p) {
        if (p is ParameterModel) return p;
        return ParameterModel.fromJson(p as Map<String, dynamic>);
      }).toList();

      final selectedReaction = SelectedReaction(
        serviceId: service.id.toString(),
        serviceName: service.name,
        reactionDatabaseId: reactionModel.id,
        reactionId: reactionName,
        reactionName: reactionName,
        iconPath: 'lib/assets/logo/${serviceName.toLowerCase()}.png',
        parameters: parameterValues,
        parameterDefinitions: parameterModels,
      );

      setState(() {
        reactions = [selectedReaction];
      });

      if (mounted) {
        AppDialog.showInfo(
          context: context,
          message: 'Réaction "$reactionName" de $serviceName pré-sélectionnée',
        );
      }
    } catch (e) {
      if (mounted) {
        AppDialog.showError(
          context: context,
          message: 'Erreur lors du chargement: $e',
        );
      }
    }
  }

  void _selectTrigger(SelectedTrigger selected) {
    setState(() => trigger = selected);
  }

  void _selectReaction(SelectedReaction selected) {
    setState(() => reactions = [...reactions, selected]);
  }

  void _resetTrigger() {
    setState(() => trigger = null);
  }

  void _removeReaction(int index) {
    setState(() {
      reactions = List.from(reactions)..removeAt(index);
    });
  }

  void _editTriggerParameters() {
    if (trigger == null) return;

    showDialog(
      context: context,
      builder: (context) => ParameterEditDialog(
        title: trigger!.actionName,
        description: 'Modifier les paramètres de l\'action',
        parameters: trigger!.parameterDefinitions,
        currentValues: trigger!.parameters,
        onSave: (newValues) {
          setState(() {
            trigger = SelectedTrigger(
              serviceId: trigger!.serviceId,
              serviceName: trigger!.serviceName,
              actionDatabaseId: trigger!.actionDatabaseId,
              actionId: trigger!.actionId,
              actionName: trigger!.actionName,
              iconPath: trigger!.iconPath,
              parameters: newValues,
              parameterDefinitions: trigger!.parameterDefinitions,
            );
          });

          AppDialog.showSuccess(
            context: context,
            message: 'Paramètres mis à jour',
          );
        },
      ),
    );
  }

  void _editReactionParameters(int index) {
    if (index >= reactions.length) return;
    final reaction = reactions[index];

    showDialog(
      context: context,
      builder: (context) => ParameterEditDialog(
        title: reaction.reactionName,
        description: 'Modifier les paramètres de la réaction',
        parameters: reaction.parameterDefinitions,
        currentValues: reaction.parameters,
        onSave: (newValues) {
          setState(() {
            reactions = List.from(reactions);
            reactions[index] = SelectedReaction(
              serviceId: reaction.serviceId,
              serviceName: reaction.serviceName,
              reactionDatabaseId: reaction.reactionDatabaseId,
              reactionId: reaction.reactionId,
              reactionName: reaction.reactionName,
              iconPath: reaction.iconPath,
              parameters: newValues,
              parameterDefinitions: reaction.parameterDefinitions,
            );
          });

          AppDialog.showSuccess(
            context: context,
            message: 'Paramètres mis à jour',
          );
        },
      ),
    );
  }

  void _resetAll() {
    setState(() {
      trigger = null;
      reactions = [];
    });
  }

  void _goToReview() {
    if (trigger != null && reactions.isNotEmpty) {
      Navigator.of(context).push(
        MaterialPageRoute(
          builder: (context) => CreateReviewScreen(
            trigger: trigger!,
            reactions: reactions,
            onSuccess: _resetAll,
          ),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: context.colors.background,
      appBar: AppBar(
        title: Text(
          "Créer un Applet",
          style: context.textStyles.headlineLarge,
        ),
        backgroundColor: context.colors.surface,
        elevation: 0,
        surfaceTintColor: Colors.transparent,
        centerTitle: false,
        automaticallyImplyLeading: false,
        leading: PressAnimation(
          onTap: () => Navigator.pop(context),
          child: Center(
            child: Container(
              margin: const EdgeInsets.only(left: 12),
              decoration: BoxDecoration(
                color: AppTheme.surfaceVariant,
                borderRadius: BorderRadius.circular(AppTheme.radiusM),
              ),
              child: Icon(
                CupertinoIcons.back,
                color: AppTheme.onSurface,
              ),
            ),
          ),
        ),
      ),
      body: SingleChildScrollView(
        child: Padding(
          padding: const EdgeInsets.all(24.0),
          child: Column(
            children: [
              _buildProgressBar(),
              const SizedBox(height: 32),
              _buildFlowButton(
                context: context,
                color: const Color(0xFF6366F1),
                label: "Si Ceci...",
                description: "Sélectionnez un déclencheur",
                icon: Icons.add,
                isSelected: trigger != null,
                selectedLabel: trigger?.serviceName,
                selectedAction: trigger?.actionName,
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (context) => SelectServiceScreen(
                        isForTrigger: true,
                        onServiceSelected: (service) {
                          Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (context) => SelectActionScreen(
                                serviceId: service.numericId,
                                serviceName: service.name,
                                logoPath: service.logoPath,
                                color: service.color,
                                isForTrigger: true,
                                onActionSelected: (selected) {
                                  _selectTrigger(selected);
                                  Navigator.of(context).pop();
                                  Navigator.of(context).pop();
                                },
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                  );
                },
                onReset: _resetTrigger,
                onEdit:
                    trigger != null && trigger!.parameterDefinitions.isNotEmpty
                        ? _editTriggerParameters
                        : null,
              ),
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 20.0),
                child: Text(
                  "ALORS CELA",
                  style: TextStyle(
                    fontSize: 24,
                    fontWeight: FontWeight.w900,
                    color: Colors.grey[400],
                  ),
                ),
              ),
              // Display existing reactions
              ...reactions.asMap().entries.map((entry) {
                final index = entry.key;
                final reaction = entry.value;
                return Padding(
                  padding: const EdgeInsets.only(bottom: 16.0),
                  child: _buildReactionCard(
                    context: context,
                    reaction: reaction,
                    index: index,
                    onRemove: () => _removeReaction(index),
                    onEdit: reaction.parameterDefinitions.isNotEmpty
                        ? () => _editReactionParameters(index)
                        : null,
                  ),
                );
              }),
              // Add reaction button
              _buildAddReactionButton(
                context: context,
                isDisabled: trigger == null,
                onTap: trigger == null
                    ? () {
                        AppDialog.showInfo(
                          context: context,
                          message: "Veuillez d'abord sélectionner un déclencheur (Si Ceci)",
                        );
                      }
                    : () {
                        Navigator.of(context).push(
                          MaterialPageRoute(
                            builder: (context) => SelectServiceScreen(
                              isForTrigger: false,
                              onServiceSelected: (service) {
                                Navigator.of(context).push(
                                  MaterialPageRoute(
                                    builder: (context) => SelectActionScreen(
                                      serviceId: service.numericId,
                                      serviceName: service.name,
                                      logoPath: service.logoPath,
                                      color: service.color,
                                      isForTrigger: false,
                                      onActionSelected: (selected) {
                                        _selectReaction(
                                            selected as SelectedReaction);
                                        Navigator.of(context).pop();
                                        Navigator.of(context).pop();
                                      },
                                    ),
                                  ),
                                );
                              },
                            ),
                          ),
                        );
                      },
              ),
              const SizedBox(height: 32),
              FadeInAnimation(
                delay: Duration(milliseconds: 400),
                child: AppButton(
                  text: 'Continuer',
                  onPressed: trigger != null && reactions.isNotEmpty ? _goToReview : null,
                  variant: AppButtonVariant.primary,
                  size: AppButtonSize.large,
                  isExpanded: true,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildProgressBar() {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        _buildProgressDot(true),
        _buildProgressLine(trigger != null),
        _buildProgressDot(trigger != null),
        _buildProgressLine(trigger != null && reactions.isNotEmpty),
        _buildProgressDot(trigger != null && reactions.isNotEmpty),
        _buildProgressLine(false),
        _buildProgressDot(false),
      ],
    );
  }

  Widget _buildProgressDot(bool isActive) {
    return AnimatedContainer(
      duration: AppAnimations.fast,
      width: 12,
      height: 12,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: isActive ? AppTheme.primary : AppTheme.surfaceVariant,
      ),
    );
  }

  Widget _buildProgressLine(bool isActive) {
    return AnimatedContainer(
      duration: AppAnimations.fast,
      width: 30,
      height: 2,
      color: isActive ? AppTheme.primary : AppTheme.surfaceVariant,
      margin: const EdgeInsets.symmetric(horizontal: 8),
    );
  }

  Widget _buildFlowButton({
    required BuildContext context,
    required Color color,
    required String label,
    required String description,
    required IconData icon,
    required bool isSelected,
    String? selectedLabel,
    String? selectedAction,
    required VoidCallback onTap,
    required VoidCallback onReset,
    VoidCallback? onEdit,
    bool isDisabled = false,
  }) {
    return PressAnimation(
      onTap: isDisabled ? () {} : onTap,
      child: Container(
        padding: EdgeInsets.all(AppTheme.spacingL),
        decoration: BoxDecoration(
          color: isDisabled ? AppTheme.surfaceVariant : AppTheme.surface,
          borderRadius: BorderRadius.circular(AppTheme.radiusL),
          boxShadow: isDisabled ? [] : [AppTheme.shadowMD],
          border: Border.all(
            color: isDisabled ? AppTheme.outline : color,
            width: 2,
          ),
        ),
        child: isSelected
            ? Row(
                children: [
                  Container(
                    width: 56,
                    height: 56,
                    decoration: BoxDecoration(
                      color: color.withOpacity(0.1),
                      borderRadius: BorderRadius.circular(AppTheme.radiusM),
                    ),
                    child: Center(
                      child: Icon(
                        CupertinoIcons.checkmark_circle_fill,
                        color: color,
                        size: 32,
                      ),
                    ),
                  ),
                  SizedBox(width: AppTheme.spacingM),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          selectedLabel ?? label,
                          style: context.textStyles.titleMedium.copyWith(color: color),
                        ),
                        SizedBox(height: AppTheme.spacing4),
                        Text(
                          selectedAction ?? description,
                          style: context.textStyles.bodySmall,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                  if (onEdit != null) ...[
                    PressAnimation(
                      onTap: onEdit,
                      child: Container(
                        padding: EdgeInsets.all(AppTheme.spacing8),
                        decoration: BoxDecoration(
                          color: color.withOpacity(0.1),
                          borderRadius: BorderRadius.circular(AppTheme.radiusS),
                        ),
                        child: Icon(
                          CupertinoIcons.pencil,
                          color: color,
                          size: 20,
                        ),
                      ),
                    ),
                    SizedBox(width: AppTheme.spacing8),
                  ],
                  PressAnimation(
                    onTap: onReset,
                    child: Icon(
                      CupertinoIcons.xmark_circle,
                      color: AppTheme.onSurfaceVariant,
                      size: 24,
                    ),
                  ),
                ],
              )
            : Row(
                children: [
                  CircleAvatar(
                    radius: 28,
                    backgroundColor: isDisabled ? AppTheme.onSurfaceVariant : color,
                    child: Icon(
                      icon,
                      color: Colors.white,
                      size: 32,
                    ),
                  ),
                  SizedBox(width: AppTheme.spacingM),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          label,
                          style: context.textStyles.titleLarge.copyWith(
                            color: isDisabled ? AppTheme.onSurfaceVariant : color,
                          ),
                        ),
                        SizedBox(height: AppTheme.spacing4),
                        Text(
                          description,
                          style: context.textStyles.bodyMedium.copyWith(
                            color: isDisabled ? AppTheme.onSurfaceVariant : null,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
      ),
    );
  }

  Widget _buildReactionCard({
    required BuildContext context,
    required SelectedReaction reaction,
    required int index,
    required VoidCallback onRemove,
    VoidCallback? onEdit,
  }) {
    const color = Color(0xFF10B981);
    
    return Container(
      padding: EdgeInsets.all(AppTheme.spacingL),
      decoration: BoxDecoration(
        color: AppTheme.surface,
        borderRadius: BorderRadius.circular(AppTheme.radiusL),
        boxShadow: [AppTheme.shadowMD],
        border: Border.all(
          color: color,
          width: 2,
        ),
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
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    CupertinoIcons.checkmark_circle_fill,
                    color: color,
                    size: 24,
                  ),
                  Text(
                    '${index + 1}',
                    style: TextStyle(
                      color: color,
                      fontWeight: FontWeight.bold,
                      fontSize: 12,
                    ),
                  ),
                ],
              ),
            ),
          ),
          SizedBox(width: AppTheme.spacingM),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  reaction.serviceName,
                  style: context.textStyles.titleMedium.copyWith(color: color),
                ),
                SizedBox(height: AppTheme.spacing4),
                Text(
                  reaction.reactionName,
                  style: context.textStyles.bodySmall,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
          if (onEdit != null) ...[
            PressAnimation(
              onTap: onEdit,
              child: Container(
                padding: EdgeInsets.all(AppTheme.spacing8),
                decoration: BoxDecoration(
                  color: color.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(AppTheme.radiusS),
                ),
                child: Icon(
                  CupertinoIcons.pencil,
                  color: color,
                  size: 20,
                ),
              ),
            ),
            SizedBox(width: AppTheme.spacing8),
          ],
          PressAnimation(
            onTap: onRemove,
            child: Container(
              padding: EdgeInsets.all(AppTheme.spacing8),
              decoration: BoxDecoration(
                color: Colors.red.withOpacity(0.1),
                borderRadius: BorderRadius.circular(AppTheme.radiusS),
              ),
              child: Icon(
                CupertinoIcons.trash,
                color: Colors.red,
                size: 20,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAddReactionButton({
    required BuildContext context,
    required bool isDisabled,
    required VoidCallback onTap,
  }) {
    const color = Color(0xFF10B981);
    
    return PressAnimation(
      onTap: onTap,
      child: Container(
        padding: EdgeInsets.all(AppTheme.spacingL),
        decoration: BoxDecoration(
          color: isDisabled ? AppTheme.surfaceVariant : AppTheme.surface,
          borderRadius: BorderRadius.circular(AppTheme.radiusL),
          boxShadow: isDisabled ? [] : [AppTheme.shadowMD],
          border: Border.all(
            color: isDisabled ? AppTheme.outline : color,
            width: 2,
            style: BorderStyle.solid,
          ),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              CupertinoIcons.plus_circle_fill,
              color: isDisabled ? AppTheme.onSurfaceVariant : color,
              size: 28,
            ),
            SizedBox(width: AppTheme.spacingM),
            Text(
              reactions.isEmpty ? 'Ajouter une réaction' : 'Ajouter une autre réaction',
              style: context.textStyles.titleMedium.copyWith(
                color: isDisabled ? AppTheme.onSurfaceVariant : color,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
