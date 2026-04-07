import 'package:flutter/material.dart';
import 'package:mobile_area/config/app_theme.dart';

enum AppButtonVariant { primary, secondary, outline, text, danger }

enum AppButtonSize { small, medium, large }

class AppButton extends StatelessWidget {
  final String text;
  final VoidCallback? onPressed;
  final AppButtonVariant variant;
  final AppButtonSize size;
  final IconData? icon;
  final bool isLoading;
  final bool isExpanded;
  final double? width;

  const AppButton({
    super.key,
    required this.text,
    this.onPressed,
    this.variant = AppButtonVariant.primary,
    this.size = AppButtonSize.medium,
    this.icon,
    this.isLoading = false,
    this.isExpanded = false,
    this.width,
  });

  @override
  Widget build(BuildContext context) {
    final isEnabled = onPressed != null && !isLoading;
    
    EdgeInsets padding;
    double fontSize;
    double iconSize;
    double minHeight;
    
    switch (size) {
      case AppButtonSize.small:
        padding = const EdgeInsets.symmetric(horizontal: AppTheme.spacingM, vertical: AppTheme.spacingS);
        fontSize = 14;
        iconSize = 16;
        minHeight = 36;
        break;
      case AppButtonSize.medium:
        padding = const EdgeInsets.symmetric(horizontal: AppTheme.spacingL, vertical: AppTheme.spacingM);
        fontSize = 16;
        iconSize = 20;
        minHeight = 48;
        break;
      case AppButtonSize.large:
        padding = const EdgeInsets.symmetric(horizontal: AppTheme.spacingXL, vertical: AppTheme.spacingL);
        fontSize = 18;
        iconSize = 24;
        minHeight = 56;
        break;
    }

    Widget buttonChild = Row(
      mainAxisSize: isExpanded ? MainAxisSize.max : MainAxisSize.min,
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        if (isLoading)
          SizedBox(
            width: iconSize,
            height: iconSize,
            child: CircularProgressIndicator(
              strokeWidth: 2,
              valueColor: AlwaysStoppedAnimation<Color>(
                _getForegroundColor(),
              ),
            ),
          )
        else if (icon != null)
          Icon(icon, size: iconSize),
        if ((icon != null || isLoading) && text.isNotEmpty) const SizedBox(width: AppTheme.spacingS),
        if (text.isNotEmpty)
          Text(
            text,
            style: AppTheme.button.copyWith(fontSize: fontSize),
          ),
      ],
    );

    return SizedBox(
      width: isExpanded ? double.infinity : width,
      height: minHeight,
      child: _buildButton(buttonChild, isEnabled, padding),
    );
  }

  Widget _buildButton(Widget child, bool isEnabled, EdgeInsets padding) {
    switch (variant) {
      case AppButtonVariant.primary:
        return ElevatedButton(
          onPressed: isEnabled ? onPressed : null,
          style: ElevatedButton.styleFrom(
            backgroundColor: AppTheme.primary,
            foregroundColor: AppTheme.textWhite,
            disabledBackgroundColor: AppTheme.primary.withOpacity(0.5),
            disabledForegroundColor: AppTheme.textWhite.withOpacity(0.7),
            padding: padding,
            elevation: 0,
            shadowColor: Colors.transparent,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(AppTheme.radiusM),
            ),
          ),
          child: child,
        );
      
      case AppButtonVariant.secondary:
        return ElevatedButton(
          onPressed: isEnabled ? onPressed : null,
          style: ElevatedButton.styleFrom(
            backgroundColor: AppTheme.secondary,
            foregroundColor: AppTheme.textWhite,
            disabledBackgroundColor: AppTheme.secondary.withOpacity(0.5),
            disabledForegroundColor: AppTheme.textWhite.withOpacity(0.7),
            padding: padding,
            elevation: 0,
            shadowColor: Colors.transparent,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(AppTheme.radiusM),
            ),
          ),
          child: child,
        );
      
      case AppButtonVariant.outline:
        return OutlinedButton(
          onPressed: isEnabled ? onPressed : null,
          style: OutlinedButton.styleFrom(
            foregroundColor: AppTheme.primary,
            disabledForegroundColor: AppTheme.textDisabled,
            padding: padding,
            side: BorderSide(
              color: isEnabled ? AppTheme.border : AppTheme.borderLight,
              width: 1.5,
            ),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(AppTheme.radiusM),
            ),
          ),
          child: child,
        );
      
      case AppButtonVariant.text:
        return TextButton(
          onPressed: isEnabled ? onPressed : null,
          style: TextButton.styleFrom(
            foregroundColor: AppTheme.primary,
            disabledForegroundColor: AppTheme.textDisabled,
            padding: padding,
          ),
          child: child,
        );
      
      case AppButtonVariant.danger:
        return ElevatedButton(
          onPressed: isEnabled ? onPressed : null,
          style: ElevatedButton.styleFrom(
            backgroundColor: AppTheme.error,
            foregroundColor: AppTheme.textWhite,
            disabledBackgroundColor: AppTheme.error.withOpacity(0.5),
            disabledForegroundColor: AppTheme.textWhite.withOpacity(0.7),
            padding: padding,
            elevation: 0,
            shadowColor: Colors.transparent,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(AppTheme.radiusM),
            ),
          ),
          child: child,
        );
    }
  }

  Color _getForegroundColor() {
    switch (variant) {
      case AppButtonVariant.primary:
      case AppButtonVariant.secondary:
      case AppButtonVariant.danger:
        return AppTheme.textWhite;
      case AppButtonVariant.outline:
      case AppButtonVariant.text:
        return AppTheme.primary;
    }
  }
}

class AppIconButton extends StatelessWidget {
  final IconData icon;
  final VoidCallback? onPressed;
  final Color? color;
  final Color? backgroundColor;
  final double size;
  final String? tooltip;

  const AppIconButton({
    super.key,
    required this.icon,
    this.onPressed,
    this.color,
    this.backgroundColor,
    this.size = AppTheme.iconSizeM,
    this.tooltip,
  });

  @override
  Widget build(BuildContext context) {
    final button = IconButton(
      icon: Icon(icon, size: size),
      onPressed: onPressed,
      color: color ?? AppTheme.textPrimary,
      style: IconButton.styleFrom(
        backgroundColor: backgroundColor,
        minimumSize: const Size(AppTheme.minTouchTarget, AppTheme.minTouchTarget),
      ),
    );

    if (tooltip != null) {
      return Tooltip(
        message: tooltip!,
        child: button,
      );
    }

    return button;
  }
}
