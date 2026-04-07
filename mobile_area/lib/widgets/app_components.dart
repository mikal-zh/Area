import 'package:flutter/material.dart';
import 'package:mobile_area/config/app_theme.dart';

class AppChip extends StatelessWidget {
  final String label;
  final IconData? icon;
  final Color? color;
  final VoidCallback? onTap;
  final VoidCallback? onDelete;

  const AppChip({
    super.key,
    required this.label,
    this.icon,
    this.color,
    this.onTap,
    this.onDelete,
  });

  @override
  Widget build(BuildContext context) {
    if (onDelete != null) {
      return Chip(
        label: Text(label),
        avatar: icon != null ? Icon(icon, size: 16) : null,
        backgroundColor: color ?? AppTheme.surfaceVariant,
        onDeleted: onDelete,
        deleteIconColor: AppTheme.textSecondary,
      );
    }

    return GestureDetector(
      onTap: onTap,
      child: Chip(
        label: Text(label),
        avatar: icon != null ? Icon(icon, size: 16) : null,
        backgroundColor: color ?? AppTheme.surfaceVariant,
      ),
    );
  }
}

class AppBadge extends StatelessWidget {
  final String text;
  final Color? color;
  final Color? textColor;

  const AppBadge({
    super.key,
    required this.text,
    this.color,
    this.textColor,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppTheme.spacingS,
        vertical: AppTheme.spacingXS,
      ),
      decoration: BoxDecoration(
        color: color ?? AppTheme.primary,
        borderRadius: BorderRadius.circular(AppTheme.radiusS),
      ),
      child: Text(
        text,
        style: AppTheme.labelSmall.copyWith(
          color: textColor ?? AppTheme.textWhite,
        ),
      ),
    );
  }
}

class AppProgressIndicator extends StatelessWidget {
  final int currentStep;
  final int totalSteps;

  const AppProgressIndicator({
    super.key,
    required this.currentStep,
    required this.totalSteps,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      children: List.generate(
        totalSteps * 2 - 1,
        (index) {
          if (index.isEven) {
            final stepIndex = index ~/ 2;
            return _buildDot(stepIndex < currentStep);
          } else {
            final lineIndex = index ~/ 2;
            return _buildLine(lineIndex < currentStep);
          }
        },
      ),
    );
  }

  Widget _buildDot(bool isActive) {
    return Container(
      width: 12,
      height: 12,
      decoration: BoxDecoration(
        color: isActive ? AppTheme.primary : AppTheme.border,
        shape: BoxShape.circle,
      ),
    );
  }

  Widget _buildLine(bool isActive) {
    return Expanded(
      child: Container(
        height: 2,
        color: isActive ? AppTheme.primary : AppTheme.border,
      ),
    );
  }
}

class AppDivider extends StatelessWidget {
  final double? height;
  final double? thickness;
  final Color? color;

  const AppDivider({
    super.key,
    this.height,
    this.thickness,
    this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Divider(
      height: height ?? 1,
      thickness: thickness ?? 1,
      color: color ?? AppTheme.divider,
    );
  }
}

class AppSectionHeader extends StatelessWidget {
  final String title;
  final String? subtitle;
  final Widget? action;

  const AppSectionHeader({
    super.key,
    required this.title,
    this.subtitle,
    this.action,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: AppTheme.spacingM),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: AppTheme.headlineSmall),
                if (subtitle != null) ...[
                  const SizedBox(height: AppTheme.spacingXS),
                  Text(
                    subtitle!,
                    style: AppTheme.bodySmall,
                  ),
                ],
              ],
            ),
          ),
          if (action != null) action!,
        ],
      ),
    );
  }
}

class AppListTile extends StatelessWidget {
  final IconData? leading;
  final String title;
  final String? subtitle;
  final Widget? trailing;
  final VoidCallback? onTap;

  const AppListTile({
    super.key,
    this.leading,
    required this.title,
    this.subtitle,
    this.trailing,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return ListTile(
      leading: leading != null
          ? Icon(leading, color: AppTheme.textSecondary)
          : null,
      title: Text(title, style: AppTheme.titleLarge),
      subtitle: subtitle != null
          ? Text(subtitle!, style: AppTheme.bodySmall)
          : null,
      trailing: trailing ?? (onTap != null ? const Icon(Icons.chevron_right) : null),
      onTap: onTap,
    );
  }
}
