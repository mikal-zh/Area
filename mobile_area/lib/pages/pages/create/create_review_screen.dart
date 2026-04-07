import 'package:flutter/material.dart';
import 'package:flutter/cupertino.dart';
import 'package:mobile_area/config/app_theme.dart';
import 'package:mobile_area/pages/pages/create/create_area_models.dart';
import 'package:mobile_area/service/create_area_service.dart';
import 'package:mobile_area/widgets/app_button.dart';
import 'package:mobile_area/widgets/app_dialog.dart';
import 'package:mobile_area/widgets/app_animations.dart';

class CreateReviewScreen extends StatefulWidget {
  final SelectedTrigger trigger;
  final List<SelectedReaction> reactions;
  final VoidCallback onSuccess;

  const CreateReviewScreen({
    super.key,
    required this.trigger,
    required this.reactions,
    required this.onSuccess,
  });

  @override
  State<CreateReviewScreen> createState() => _CreateReviewScreenState();
}

class _CreateReviewScreenState extends State<CreateReviewScreen> {
  final CreateAreaService _createAreaService = CreateAreaService();
  bool _isLoading = false;

  void _createApplet() async {
    setState(() => _isLoading = true);

    try {
      await _createAreaService.createArea(
        trigger: widget.trigger,
        reactions: widget.reactions,
      );

      if (mounted) {
        widget.onSuccess();

        AppDialog.showSuccess(
          context: context,
          message: "Applet créé avec succès!",
        );

        int count = 0;
        Navigator.of(context).popUntil((route) {
          return count++ >= 10 || route.isFirst;
        });
      }
    } catch (e) {
      if (mounted) {
        AppDialog.showError(
          context: context,
          message: 'Erreur: $e',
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
      backgroundColor: context.colors.background,
      appBar: AppBar(
        title: Text(
          "Résumé",
          style: context.textStyles.headlineMedium,
        ),
        backgroundColor: context.colors.surface,
        elevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
      body: FadeInAnimation(
        child: SingleChildScrollView(
          child: Padding(
            padding: EdgeInsets.all(AppTheme.spacingL),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildProgressBar(),

                const SizedBox(height: 32),

                Text(
                  "Votre automatisation",
                  style: context.textStyles.headlineMedium,
                ),

                const SizedBox(height: 20),

                // Trigger section
                _buildFlowSection(
                  title: "SI",
                  serviceName: widget.trigger.serviceName,
                  actionName: widget.trigger.actionName,
                  iconPath: widget.trigger.iconPath,
                  color: const Color(0xFF6366F1),
                  parameters: widget.trigger.parameters,
                ),

                // Arrow
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  child: Center(
                    child: Icon(
                      CupertinoIcons.arrow_down,
                      size: 32,
                      color: Colors.grey[400],
                    ),
                  ),
                ),

                // Reactions section
                Text(
                  "ALORS (${widget.reactions.length} réaction${widget.reactions.length > 1 ? 's' : ''})",
                  style: context.textStyles.labelMedium.copyWith(
                    color: AppTheme.onSurfaceVariant,
                    letterSpacing: 0.5,
                  ),
                ),
                const SizedBox(height: 12),
                
                ...widget.reactions.asMap().entries.map((entry) {
                  final index = entry.key;
                  final reaction = entry.value;
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: _buildFlowSection(
                      title: "RÉACTION ${index + 1}",
                      serviceName: reaction.serviceName,
                      actionName: reaction.reactionName,
                      iconPath: reaction.iconPath,
                      color: const Color(0xFF10B981),
                      parameters: reaction.parameters,
                    ),
                  );
                }),

                const SizedBox(height: 32),

                Row(
                  children: [
                    Expanded(
                      child: AppButton(
                        text: 'Retour',
                        onPressed: () => Navigator.pop(context),
                        variant: AppButtonVariant.outline,
                      ),
                    ),
                    SizedBox(width: AppTheme.spacing12),
                    Expanded(
                      child: AppButton(
                        text: 'Créer',
                        onPressed: _isLoading ? null : _createApplet,
                        isLoading: _isLoading,
                        variant: AppButtonVariant.primary,
                      ),
                    ),
                  ],
                ),
              ],
            ),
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
        _buildProgressLine(true),
        _buildProgressDot(true),
        _buildProgressLine(true),
        _buildProgressDot(true),
        _buildProgressLine(true),
        _buildProgressDot(true),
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

  Widget _buildFlowSection({
    required String title,
    required String serviceName,
    required String actionName,
    required String iconPath,
    required Color color,
    Map<String, dynamic>? parameters,
  }) {
    return Container(
      decoration: BoxDecoration(
        color: AppTheme.surface,
        borderRadius: BorderRadius.circular(AppTheme.radiusM),
        border: Border.all(
          color: color.withOpacity(0.2),
          width: 2,
        ),
      ),
      padding: EdgeInsets.all(AppTheme.spacing12),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 56,
            height: 56,
            decoration: BoxDecoration(
              color: color.withOpacity(0.1),
              borderRadius: BorderRadius.circular(AppTheme.radiusM),
              border: Border.all(
                color: color.withOpacity(0.3),
                width: 2,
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
                    color: color,
                    size: 28,
                  );
                },
              ),
            ),
          ),

          SizedBox(height: AppTheme.spacing8),

          Text(
            title,
            style: context.textStyles.labelSmall.copyWith(
              color: AppTheme.onSurfaceVariant,
              letterSpacing: 0.5,
            ),
          ),

          SizedBox(height: AppTheme.spacing4),

          Text(
            serviceName,
            style: context.textStyles.titleSmall.copyWith(
              color: color,
            ),
            textAlign: TextAlign.center,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),

          SizedBox(height: AppTheme.spacing8),

          Container(
            padding: EdgeInsets.symmetric(
              horizontal: AppTheme.spacing8,
              vertical: AppTheme.spacing4,
            ),
            decoration: BoxDecoration(
              color: AppTheme.surfaceVariant,
              borderRadius: BorderRadius.circular(AppTheme.radiusS),
            ),
            child: Text(
              actionName,
              style: context.textStyles.labelSmall.copyWith(
                color: AppTheme.onSurfaceVariant,
              ),
              textAlign: TextAlign.center,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),

          if (parameters != null && parameters.isNotEmpty) ...[
            SizedBox(height: AppTheme.spacing12),
            Container(
              width: double.infinity,
              padding: EdgeInsets.all(AppTheme.spacing8),
              decoration: BoxDecoration(
                color: color.withOpacity(0.05),
                borderRadius: BorderRadius.circular(AppTheme.radiusS),
                border: Border.all(
                  color: color.withOpacity(0.1),
                  width: 1,
                ),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Paramètres:',
                    style: context.textStyles.labelSmall.copyWith(
                      fontWeight: FontWeight.bold,
                      color: AppTheme.onSurfaceVariant,
                    ),
                  ),
                  SizedBox(height: AppTheme.spacing4),
                  ...parameters.entries.map((entry) {
                    return Padding(
                      padding: const EdgeInsets.only(top: 2),
                      child: Text(
                        '${entry.key}: ${entry.value}',
                        style: context.textStyles.bodySmall.copyWith(
                          fontSize: 9,
                          color: AppTheme.onSurfaceVariant,
                        ),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                    );
                  }),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}