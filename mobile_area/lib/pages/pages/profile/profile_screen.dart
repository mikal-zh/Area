import 'package:flutter/material.dart';
import 'package:flutter/cupertino.dart';
import 'package:mobile_area/config/app_theme.dart';
import 'package:mobile_area/widgets/app_card.dart';
import 'package:mobile_area/widgets/app_button.dart';
import 'package:mobile_area/widgets/app_dialog.dart';
import 'package:mobile_area/widgets/app_animations.dart';
import 'package:mobile_area/widgets/app_components.dart';
import 'package:mobile_area/service/connection_checker.dart';
import 'package:mobile_area/service/area_service.dart';
import '../../connection/login_page.dart';
import '../my_services_page.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  late Future<Map<String, dynamic>> _userDataFuture;

  @override
  void initState() {
    super.initState();
    _userDataFuture = _getUserData();
  }

  Future<Map<String, dynamic>> _getUserData() async {
    try {
      final userData = await AreaService.getCurrentUser();
      return userData;
    } catch (e) {
      return {
        'email': 'user@example.com',
        'id': 0,
      };
    }
  }

  Future<void> _logout(BuildContext context) async {
    await ConnectionChecker.safeLogout();
    
    if (mounted) {
      Navigator.pushAndRemoveUntil(
        context,
        MaterialPageRoute(builder: (context) => const LoginPage()),
        (route) => false,
      );
    }
  }

  void _showLogoutDialog(BuildContext context, String email) async {
    final confirm = await AppDialog.showConfirm(
      context: context,
      title: "Se déconnecter?",
      message: "Êtes-vous sûr de vouloir vous déconnecter de $email?",
      confirmText: "Se déconnecter",
      cancelText: "Annuler",
      isDanger: true,
    );

    if (confirm == true) {
      await _logout(context);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: context.colors.backgroundSecondary,
      appBar: AppBar(
        title: Text(
          "Profil",
          style: context.textStyles.displaySmall.copyWith(
            fontSize: 28,
          ),
        ),
        backgroundColor: context.colors.background,
        elevation: 0,
        centerTitle: false,
        automaticallyImplyLeading: false,
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Container(
            color: context.colors.border,
            height: 1,
          ),
        ),
      ),
      body: FutureBuilder<Map<String, dynamic>>(
        future: _userDataFuture,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const AppLoadingState();
          }

          final userData = snapshot.data ?? {'email': 'user@example.com'};
          final email = userData['email'] as String;

          return SingleChildScrollView(
            child: Column(
              children: [
                SizedBox(height: AppTheme.spacing24),
                FadeInAnimation(
                  child: Padding(
                    padding: EdgeInsets.symmetric(horizontal: AppTheme.spacing16),
                    child: AppGradientCard(
                      gradient: AppTheme.gradientPrimary,
                      child: Column(
                        children: [
                          Container(
                            width: 90,
                            height: 90,
                            decoration: BoxDecoration(
                              color: context.colors.background,
                              borderRadius: BorderRadius.circular(45),
                              boxShadow: [AppTheme.shadowMD],
                            ),
                            child: Center(
                              child: Icon(
                                CupertinoIcons.person_fill,
                                size: 45,
                                color: context.colors.primary,
                              ),
                            ),
                          ),

                          SizedBox(height: AppTheme.spacing20),

                          Text(
                            email,
                            style: context.textStyles.titleLarge.copyWith(
                              color: context.colors.background,
                            ),
                            textAlign: TextAlign.center,
                          ),

                          SizedBox(height: AppTheme.spacing8),

                          Container(
                            padding: EdgeInsets.symmetric(
                              horizontal: AppTheme.spacing12,
                              vertical: AppTheme.spacing8,
                            ),
                            decoration: BoxDecoration(
                              color: Colors.white.withOpacity(0.2),
                              borderRadius: BorderRadius.circular(AppTheme.radiusL),
                            ),
                            child: Text(
                              "Compte actif",
                              style: context.textStyles.labelMedium.copyWith(
                                color: context.colors.background,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),

                SizedBox(height: AppTheme.spacing32),

                Padding(
                  padding: EdgeInsets.symmetric(horizontal: AppTheme.spacing16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Padding(
                        padding: EdgeInsets.only(
                          left: AppTheme.spacing4,
                          bottom: AppTheme.spacing12,
                        ),
                        child: Text(
                          "PARAMÈTRES",
                          style: context.textStyles.labelSmall.copyWith(
                            fontWeight: FontWeight.w700,
                            color: context.colors.textSecondary,
                            letterSpacing: 1.2,
                          ),
                        ),
                      ),

                      SlideInAnimation(
                        delay: const Duration(milliseconds: 100),
                        child: _buildMenuButton(
                          context: context,
                          icon: CupertinoIcons.link_circle_fill,
                          label: "Mes Services",
                          description: "Gérer vos services connectés",
                          onTap: () {
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (_) => const MyServicesPage(),
                              ),
                            );
                          },
                        ),
                      ),

                      SizedBox(height: AppTheme.spacing12),

                      SlideInAnimation(
                        delay: const Duration(milliseconds: 200),
                        child: _buildMenuButton(
                          context: context,
                          icon: CupertinoIcons.square_arrow_left_fill,
                          label: "Se déconnecter",
                          description: "Quitter votre compte",
                          color: context.colors.error,
                          onTap: () => _showLogoutDialog(context, email),
                        ),
                      ),
                    ],
                  ),
                ),

                SizedBox(height: AppTheme.spacing64 + 16),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildMenuButton({
    required BuildContext context,
    required IconData icon,
    required String label,
    required String description,
    required VoidCallback onTap,
    Color? color,
  }) {
    final buttonColor = color ?? context.colors.primary;
    
    return PressAnimation(
      onTap: onTap,
      child: AppCard(
        padding: EdgeInsets.all(AppTheme.spacing18),
        child: Row(
          children: [
            Container(
              width: 52,
              height: 52,
              decoration: BoxDecoration(
                color: buttonColor.withOpacity(0.1),
                borderRadius: BorderRadius.circular(AppTheme.radiusM),
              ),
              child: Center(
                child: Icon(
                  icon,
                  color: buttonColor,
                  size: 26,
                ),
              ),
            ),

            SizedBox(width: AppTheme.spacing16),

            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    label,
                    style: context.textStyles.bodyLarge.copyWith(
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  SizedBox(height: AppTheme.spacing4),
                  Text(
                    description,
                    style: context.textStyles.labelMedium.copyWith(
                      color: context.colors.textSecondary,
                    ),
                  ),
                ],
              ),
            ),

            Icon(
              CupertinoIcons.chevron_right,
              color: context.colors.border,
              size: 20,
            ),
          ],
        ),
      ),
    );
  }
}