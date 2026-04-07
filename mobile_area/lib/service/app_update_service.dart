import 'dart:io';
import 'package:dio/dio.dart';
import 'package:path_provider/path_provider.dart';
import 'package:open_filex/open_filex.dart';
import 'package:permission_handler/permission_handler.dart';
import '../config/api_config.dart';

/// Service de mise à jour automatique de l'application
/// Permet de télécharger et installer une nouvelle version sans passer par le store
class AppUpdateService {
  // Version codée en dur - à mettre à jour manuellement dans pubspec.yaml
  static const String currentVersion = '1.0.6';
  static const int currentBuildNumber = 7;
  
  /// Vérifie si une mise à jour est disponible
  /// Retourne true si une nouvelle version existe sur le serveur
  static Future<UpdateInfo?> checkForUpdate() async {
    try {
      print('🔍 Checking for app updates...');
      print('📱 Current version: $currentVersion (build $currentBuildNumber)');
      
      // Appeler l'API pour obtenir la dernière version disponible
      final dio = Dio(BaseOptions(
        connectTimeout: const Duration(seconds: 10),
        receiveTimeout: const Duration(seconds: 10),
      ));
      
      final response = await dio.get('${ApiConfig.baseUrl}/app-version');
      
      if (response.statusCode == 200) {
        final data = response.data;
        final latestVersion = data['version'] as String;
        final latestBuildNumber = data['buildNumber'] as int;
        final downloadUrl = data['downloadUrl'] as String;
        final changelog = data['changelog'] as String?;
        
        print('🌐 Latest version: $latestVersion (build $latestBuildNumber)');
        
        // Comparer les numéros de build
        if (latestBuildNumber > currentBuildNumber) {
          print('✅ Update available!');
          return UpdateInfo(
            version: latestVersion,
            buildNumber: latestBuildNumber,
            downloadUrl: downloadUrl,
            changelog: changelog,
            currentVersion: currentVersion,
            currentBuildNumber: currentBuildNumber,
          );
        } else {
          print('✅ App is up to date');
          return null;
        }
      }
      
      return null;
    } catch (e) {
      print('❌ Error checking for updates: $e');
      return null;
    }
  }
  
  /// Télécharge et installe la nouvelle version
  static Future<bool> downloadAndInstall(
    String downloadUrl, {
    Function(double)? onProgress,
  }) async {
    try {
      // Vérifier la permission d'installation
      if (Platform.isAndroid) {
        final permission = await Permission.requestInstallPackages.request();
        if (!permission.isGranted) {
          print('❌ Install permission denied');
          return false;
        }
      }
      
      print('📥 Downloading update from: $downloadUrl');
      
      // Obtenir le dossier de téléchargement
      final directory = await getExternalStorageDirectory();
      if (directory == null) {
        print('❌ Could not get download directory');
        return false;
      }
      
      final filePath = '${directory.path}/area_update.apk';
      
      // Supprimer l'ancien fichier s'il existe
      final file = File(filePath);
      if (await file.exists()) {
        await file.delete();
      }
      
      // Télécharger le fichier
      final dio = Dio();
      await dio.download(
        downloadUrl,
        filePath,
        onReceiveProgress: (received, total) {
          if (total != -1) {
            final progress = received / total;
            print('📥 Download progress: ${(progress * 100).toStringAsFixed(0)}%');
            onProgress?.call(progress);
          }
        },
      );
      
      print('✅ Download complete: $filePath');
      
      // Installer l'APK
      if (Platform.isAndroid) {
        final result = await OpenFilex.open(filePath);
        print('📦 Install result: ${result.message}');
        return result.type == ResultType.done;
      }
      
      return false;
    } catch (e) {
      print('❌ Error downloading/installing update: $e');
      return false;
    }
  }
  
  /// Affiche un dialog de mise à jour
  static Future<bool> showUpdateDialog({
    required UpdateInfo updateInfo,
    required Function() onUpdate,
    required Function() onSkip,
  }) async {
    // Cette méthode sera appelée depuis l'UI
    // Elle retourne true si l'utilisateur veut mettre à jour
    return false; // Placeholder
  }
}

/// Informations sur une mise à jour disponible
class UpdateInfo {
  final String version;
  final int buildNumber;
  final String downloadUrl;
  final String? changelog;
  final String currentVersion;
  final int currentBuildNumber;
  
  UpdateInfo({
    required this.version,
    required this.buildNumber,
    required this.downloadUrl,
    this.changelog,
    required this.currentVersion,
    required this.currentBuildNumber,
  });
  
  bool get isUpdateAvailable => buildNumber > currentBuildNumber;
  
  String get updateMessage {
    final changes = changelog ?? 'Nouvelle version disponible';
    return 'Version $version disponible (actuellement $currentVersion)\n\n$changes';
  }
}
