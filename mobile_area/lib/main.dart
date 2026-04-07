import 'package:flutter/material.dart';
import 'package:mobile_area/config/api_config.dart';
import 'package:mobile_area/config/app_theme.dart';
import 'package:mobile_area/pages/pages/create/create_screen.dart';
import 'package:mobile_area/service/auth_service.dart';
import 'package:mobile_area/service/deep_link_service.dart';
import 'package:mobile_area/service/app_update_service.dart';
import 'package:mobile_area/pages/connection/onboarding_page.dart';
import 'package:mobile_area/pages/pages/nav_bar.dart';
import 'package:mobile_area/widgets/update_dialog.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await AuthService.initDioClient();
  
  DeepLinkService().initialize();
  
  final serverAvailable = await ApiConfig.isServerAvailable();
  final authResult = await AuthService.isLoggedIn();
  runApp(MyApp(
    serverAvailable: serverAvailable,
    isLoggedIn: authResult,
  ));
}

/// Vérifie si une mise à jour est disponible
Future<void> checkForUpdates(BuildContext context) async {
  // Attendre que l'app soit complètement chargée
  await Future.delayed(const Duration(seconds: 2));
  
  if (!context.mounted) return;
  
  final updateInfo = await AppUpdateService.checkForUpdate();
  
  if (updateInfo != null && context.mounted) {
    showUpdateAvailableDialog(context, updateInfo);
  }
}

class MyApp extends StatelessWidget {
  final bool serverAvailable;
  final bool isLoggedIn;

  const MyApp({
    super.key,
    required this.serverAvailable,
    required this.isLoggedIn,
  });

  @override
  Widget build(BuildContext context) {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      DeepLinkService.setNavigationContext(context);
      checkForUpdates(context);
    });

    return MaterialApp(
      title: 'Mobile AREA',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      home: _getInitialPage(),
      onGenerateRoute: (settings) {
        if (settings.name == '/create') {
          final args = settings.arguments as Map<String, dynamic>?;
          return MaterialPageRoute(
            builder: (context) => CreateScreen(preselectedData: args),
          );
        }
        return null;
      },
    );
  }

  Widget _getInitialPage() {
    if (!serverAvailable) {
      return const MaintenancePage();
    }
    return isLoggedIn ? const NavBar() : const OnboardingPage();
  }
}

class MaintenancePage extends StatelessWidget {
  const MaintenancePage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.primaryDark,
      body: Center(
        child: Padding(
          padding: EdgeInsets.all(AppTheme.spacingXL),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                Icons.cloud_off,
                size: 80,
                color: AppTheme.textWhite,
              ),
              SizedBox(height: AppTheme.spacingL),
              Text(
                'Serveur indisponible',
                style: AppTheme.displaySmall.copyWith(color: AppTheme.textWhite),
                textAlign: TextAlign.center,
              ),
              SizedBox(height: AppTheme.spacingM),
              Text(
                'Impossible de se connecter au serveur.\nVeuillez réessayer plus tard.',
                style: AppTheme.bodyMedium.copyWith(
                  color: AppTheme.textWhite.withOpacity(0.9),
                ),
                textAlign: TextAlign.center,
              ),
              SizedBox(height: AppTheme.spacingXL),
              ElevatedButton(
                onPressed: () async {
                  final available = await ApiConfig.isServerAvailable();
                  if (available && context.mounted) {
                    Navigator.of(context).pushReplacement(
                      MaterialPageRoute(
                        builder: (_) => const OnboardingPage(),
                      ),
                    );
                  }
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppTheme.textWhite,
                  foregroundColor: AppTheme.primaryDark,
                  padding: EdgeInsets.symmetric(
                    horizontal: AppTheme.spacingL,
                    vertical: AppTheme.spacingM,
                  ),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(AppTheme.radiusM),
                  ),
                ),
                child: Text(
                  'Réessayer',
                  style: AppTheme.button.copyWith(color: AppTheme.primaryDark),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}