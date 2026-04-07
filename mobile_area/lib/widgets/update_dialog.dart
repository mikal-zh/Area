import 'package:flutter/material.dart';
import 'package:mobile_area/config/app_theme.dart';
import 'package:mobile_area/service/app_update_service.dart';

/// Dialog pour proposer une mise à jour de l'application
class UpdateDialog extends StatefulWidget {
  final UpdateInfo updateInfo;
  
  const UpdateDialog({
    super.key,
    required this.updateInfo,
  });
  
  @override
  State<UpdateDialog> createState() => _UpdateDialogState();
}

class _UpdateDialogState extends State<UpdateDialog> {
  bool _isDownloading = false;
  double _downloadProgress = 0.0;
  
  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppTheme.radiusM),
      ),
      title: Row(
        children: [
          Icon(
            Icons.system_update,
            color: AppTheme.primaryDark,
          ),
          SizedBox(width: AppTheme.spacingS),
          Text(
            'Mise à jour disponible',
            style: AppTheme.headlineMedium.copyWith(fontSize: 20),
          ),
        ],
      ),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Info version
          Container(
            padding: EdgeInsets.all(AppTheme.spacingM),
            decoration: BoxDecoration(
              color: AppTheme.backgroundDark.withOpacity(0.05),
              borderRadius: BorderRadius.circular(AppTheme.radiusS),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Version actuelle',
                      style: AppTheme.bodySmall,
                    ),
                    Text(
                      widget.updateInfo.currentVersion,
                      style: AppTheme.titleMedium,
                    ),
                  ],
                ),
                SizedBox(height: AppTheme.spacingS),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Nouvelle version',
                      style: AppTheme.bodySmall,
                    ),
                    Container(
                      padding: EdgeInsets.symmetric(
                        horizontal: AppTheme.spacingS,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: AppTheme.success,
                        borderRadius: BorderRadius.circular(AppTheme.radiusS),
                      ),
                      child: Text(
                        widget.updateInfo.version,
                        style: AppTheme.titleMedium.copyWith(
                          color: AppTheme.textWhite,
                          fontSize: 12,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          
          SizedBox(height: AppTheme.spacingM),
          
          // Changelog
          if (widget.updateInfo.changelog != null) ...[
            Text(
              'Nouveautés :',
              style: AppTheme.titleMedium,
            ),
            SizedBox(height: AppTheme.spacingS),
            Text(
              widget.updateInfo.changelog!,
              style: AppTheme.bodySmall,
            ),
            SizedBox(height: AppTheme.spacingM),
          ],
          
          // Barre de progression
          if (_isDownloading) ...[
            SizedBox(height: AppTheme.spacingM),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Téléchargement... ${(_downloadProgress * 100).toStringAsFixed(0)}%',
                  style: AppTheme.bodySmall,
                ),
                SizedBox(height: AppTheme.spacingS),
                LinearProgressIndicator(
                  value: _downloadProgress,
                  backgroundColor: AppTheme.border,
                  valueColor: AlwaysStoppedAnimation<Color>(AppTheme.primaryDark),
                ),
              ],
            ),
          ],
        ],
      ),
      actions: [
        if (!_isDownloading) ...[
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: Text(
              'Plus tard',
              style: AppTheme.button.copyWith(
                color: AppTheme.textSecondary,
                fontSize: 14,
              ),
            ),
          ),
          ElevatedButton(
            onPressed: _downloadAndInstall,
            style: ElevatedButton.styleFrom(
              backgroundColor: AppTheme.secondary,
              foregroundColor: AppTheme.textWhite,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(AppTheme.radiusS),
              ),
            ),
            child: Text(
              'Mettre à jour',
              style: AppTheme.button.copyWith(fontSize: 14),
            ),
          ),
        ] else ...[
          Center(
            child: Text(
              'Installation en cours...',
              style: AppTheme.bodySmall,
            ),
          ),
        ],
      ],
    );
  }
  
  Future<void> _downloadAndInstall() async {
    setState(() {
      _isDownloading = true;
      _downloadProgress = 0.0;
    });
    
    final success = await AppUpdateService.downloadAndInstall(
      widget.updateInfo.downloadUrl,
      onProgress: (progress) {
        setState(() {
          _downloadProgress = progress;
        });
      },
    );
    
    if (mounted) {
      if (success) {
        // L'installation va démarrer, on peut fermer la dialog
        Navigator.of(context).pop(true);
      } else {
        // Erreur
        setState(() {
          _isDownloading = false;
        });
        
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Erreur lors du téléchargement'),
            backgroundColor: AppTheme.error,
          ),
        );
      }
    }
  }
}

/// Fonction helper pour afficher la dialog de mise à jour
Future<bool?> showUpdateAvailableDialog(
  BuildContext context,
  UpdateInfo updateInfo,
) {
  return showDialog<bool>(
    context: context,
    barrierDismissible: false,
    builder: (context) => UpdateDialog(updateInfo: updateInfo),
  );
}
