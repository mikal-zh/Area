import 'package:flutter/material.dart';
import 'package:mobile_area/pages/pages/nav_bar.dart';
import 'package:mobile_area/service/auth_service.dart';
import 'package:mobile_area/config/app_theme.dart';
import 'package:mobile_area/widgets/app_button.dart';
import 'package:mobile_area/widgets/app_text_field.dart';
import 'package:mobile_area/widgets/app_dialog.dart';
import 'package:mobile_area/widgets/app_animations.dart';
import 'login_page.dart';

class RegisterPage extends StatefulWidget {
  const RegisterPage({super.key});

  @override
  State<RegisterPage> createState() => RegisterPageState();
}

class RegisterPageState extends State<RegisterPage> {
  final emailController = TextEditingController();
  final passwordController = TextEditingController();
  final confirmPasswordController = TextEditingController();
  bool isLoading = false;

  @override
  void initState() {
    super.initState();
    _checkLoginStatus();
  }
  
  void _checkLoginStatus() async {
    final authResult = await AuthService.isLoggedIn();
    if (authResult) {
      if (mounted) {
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(
            builder: (context) => const NavBar(),
          ),
        );
      }
    }
  }

  Future<void> handleRegister() async {
    if (passwordController.text != confirmPasswordController.text) {
      AppDialog.showError(
        context: context,
        message: 'Les mots de passe ne correspondent pas',
      );
      return;
    }

    if (passwordController.text.length < 6) {
      AppDialog.showError(
        context: context,
        message: 'Le mot de passe doit contenir au moins 6 caractères',
      );
      return;
    }

    setState(() => isLoading = true);

    final response = await AuthService.register(
      emailController.text.trim(),
      passwordController.text,
    );
    
    setState(() => isLoading = false);

    if (!mounted) return;

    if (response['success']) {
      AppDialog.showSuccess(
        context: context,
        message: 'Inscription réussie ! Bienvenue.',
      );
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(builder: (_) => const NavBar()),
      );
    } else {
      AppDialog.showError(
        context: context,
        message: response['message'] ?? 'Erreur lors de l\'inscription',
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.background,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(AppTheme.spacingL),
            child: FadeInAnimation(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const SizedBox(height: AppTheme.spacingXXL),
                  
                  SlideInAnimation(
                    begin: const Offset(0, -0.1),
                    child: Column(
                      children: [
                        Container(
                          width: 80,
                          height: 80,
                          decoration: BoxDecoration(
                            gradient: AppTheme.primaryGradient,
                            borderRadius: BorderRadius.circular(AppTheme.radiusL),
                            boxShadow: [AppTheme.shadowLG],
                          ),
                          child: const Icon(
                            Icons.person_add_outlined,
                            size: 48,
                            color: AppTheme.textWhite,
                          ),
                        ),
                        const SizedBox(height: AppTheme.spacingL),
                        Text(
                          'Créer un compte',
                          style: AppTheme.displayMedium,
                        ),
                        const SizedBox(height: AppTheme.spacingS),
                        Text(
                          'Rejoignez-nous dès aujourd\'hui',
                          style: AppTheme.bodyMedium.copyWith(
                            color: AppTheme.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: AppTheme.spacingXXL),

                  SlideInAnimation(
                    delay: const Duration(milliseconds: 100),
                    child: Container(
                      constraints: const BoxConstraints(maxWidth: 400),
                      padding: const EdgeInsets.all(AppTheme.spacingXL),
                      decoration: BoxDecoration(
                        color: AppTheme.surface,
                        borderRadius: BorderRadius.circular(AppTheme.radiusL),
                        boxShadow: AppTheme.cardShadow,
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          AppTextField(
                            controller: emailController,
                            label: 'Email',
                            hint: 'votre@email.com',
                            keyboardType: TextInputType.emailAddress,
                            textInputAction: TextInputAction.next,
                            prefixIcon: Icons.email_outlined,
                          ),

                          const SizedBox(height: AppTheme.spacingM),

                          AppPasswordField(
                            controller: passwordController,
                            label: 'Mot de passe',
                            hint: '••••••••',
                          ),

                          const SizedBox(height: AppTheme.spacingM),

                          AppPasswordField(
                            controller: confirmPasswordController,
                            label: 'Confirmer le mot de passe',
                            hint: '••••••••',
                            onSubmitted: (_) => !isLoading ? handleRegister() : null,
                          ),

                          const SizedBox(height: AppTheme.spacingL),

                          AppButton(
                            text: 'S\'inscrire',
                            onPressed: handleRegister,
                            isLoading: isLoading,
                            isExpanded: true,
                            size: AppButtonSize.large,
                          ),

                          const SizedBox(height: AppTheme.spacingL),

                          Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(
                                'Déjà un compte ? ',
                                style: AppTheme.bodyMedium,
                              ),
                              GestureDetector(
                                onTap: () => Navigator.pushReplacement(
                                  context,
                                  MaterialPageRoute(
                                    builder: (_) => const LoginPage(),
                                  ),
                                ),
                                child: Text(
                                  'Se connecter',
                                  style: AppTheme.titleMedium.copyWith(
                                    color: AppTheme.primary,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),

                  const SizedBox(height: AppTheme.spacingXXL),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  @override
  void dispose() {
    emailController.dispose();
    passwordController.dispose();
    confirmPasswordController.dispose();
    super.dispose();
  }
}
