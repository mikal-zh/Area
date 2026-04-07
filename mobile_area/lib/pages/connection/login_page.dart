import 'package:flutter/material.dart';
import 'package:mobile_area/pages/pages/nav_bar.dart';
import 'package:mobile_area/service/auth_service.dart';
import 'package:mobile_area/config/app_theme.dart';
import 'package:mobile_area/widgets/app_button.dart';
import 'package:mobile_area/widgets/app_text_field.dart';
import 'package:mobile_area/widgets/app_dialog.dart';
import 'package:mobile_area/widgets/app_animations.dart';
import '../../service/oauth_service.dart';
import '../../service/oauth_deep_link_handler.dart';
import 'register_page.dart';

class LoginPage extends StatefulWidget {
  const LoginPage({super.key});

  @override
  State<LoginPage> createState() => LoginPageState();
}

class LoginPageState extends State<LoginPage> {
  final emailController = TextEditingController();
  final passwordController = TextEditingController();
  bool isLoading = false;
  bool _shouldProcessInitialLink = true;

  final _oauthService = OAuthService();
  final _deepLinkHandler = OAuthDeepLinkHandler();
  final Map<String, bool> _oauthLoading = {};

  final List<String> _providers = ['google', 'github', 'discord', 'twitch', 'reddit'];

  @override
  void initState() {
    super.initState();
    _initOAuthStates();
    _initializeLoginPage();
  }
  
  void _initializeLoginPage() async {
    await _checkLoginStatus();
    if (mounted) {
      _initDeepLinks();
    }
  }

  void _initOAuthStates() {
    for (var provider in _providers) {
      _oauthLoading[provider] = false;
    }
  }

  Future<void> _checkLoginStatus() async {
    await Future.delayed(const Duration(milliseconds: 300));
    
    final bool loggedIn = await AuthService.isLoggedIn();
    if (!mounted) return;

    if (loggedIn) {
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (context) => const NavBar()),
      );
    } else {
      _shouldProcessInitialLink = false;
    }
  }

  void _initDeepLinks() {
    _deepLinkHandler.startListening(_handleOAuthCallback);
    _deepLinkHandler.getInitialLink().then((uri) {
      if (uri != null && _shouldProcessInitialLink) {
        _handleOAuthCallback(uri);
      } else if (uri != null && !_shouldProcessInitialLink) {
      } else {
      }
    });
  }

  void _handleOAuthCallback(Uri uri) {

    final provider = _deepLinkHandler.getProviderFromUri(uri);

    if (provider == null) {
      _showError('Provider non trouvé');
      return;
    }

    final params = _deepLinkHandler.parseOAuthCallback(uri);

    if (params['error'] != null) {
      _showError('Erreur: ${params['error_description'] ?? params['error']}');
      _setOAuthLoading(provider, false);
      return;
    }

    final accessToken = params['access_token'];
    final email = params['email'];

    if (accessToken != null) {
      _completeOAuthLogin(provider, accessToken, email);
    } else {
      _showError('Aucun token reçu du backend');
      _setOAuthLoading(provider, false);
    }
  }

  Future<void> _completeOAuthLogin(String provider, String accessToken, String? email) async {
    try {

      final result = await AuthService.handleOAuthCallback(
        accessToken: accessToken,
        provider: provider,
        email: email,
      );

      if (mounted) {
        _setOAuthLoading(provider, false);

        if (result['success'] == true) {
          _showSuccess('Bienvenue ${email ?? 'utilisateur'}!');
          Navigator.pushReplacement(
            context,
            MaterialPageRoute(builder: (_) => const NavBar()),
          );
        } else {
          _showError(result['message'] ?? 'Authentification échouée');
        }
      }
    } catch (e) {
      _showError('Erreur de connexion: $e');
      _setOAuthLoading(provider, false);
    }
  }

  Future<void> _loginWithOAuth(String provider) async {
    _setOAuthLoading(provider, true);

    try {
      final launched = await _oauthService.launchOAuth(provider);

      if (!launched) {
        _showError('Impossible d\'ouvrir le navigateur');
        _setOAuthLoading(provider, false);
      }
    } catch (e) {
      _showError('Erreur: $e');
      _setOAuthLoading(provider, false);
    }
  }

  Future<void> handleLogin() async {
    setState(() => isLoading = true);

    final response = await AuthService.login(
      emailController.text.trim(),
      passwordController.text,
    );

    if (!mounted) return;
    setState(() => isLoading = false);

    if (response['success'] == true) {
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(builder: (_) => const NavBar()),
      );
    } else {
      _showError(response['message']);
    }
  }

  void _setOAuthLoading(String provider, bool loading) {
    if (mounted) {
      setState(() => _oauthLoading[provider] = loading);
    }
  }

  void _showError(String message) {
    if (!mounted) return;
    AppDialog.showError(context: context, message: message);
  }

  void _showSuccess(String message) {
    if (!mounted) return;
    AppDialog.showSuccess(context: context, message: message);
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
                            Icons.auto_awesome,
                            size: 48,
                            color: AppTheme.textWhite,
                          ),
                        ),
                        const SizedBox(height: AppTheme.spacingL),
                        Text(
                          'Bienvenue',
                          style: AppTheme.displayMedium,
                        ),
                        const SizedBox(height: AppTheme.spacingS),
                        Text(
                          'Connectez-vous pour continuer',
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
                            onSubmitted: (_) => !isLoading ? handleLogin() : null,
                          ),

                          const SizedBox(height: AppTheme.spacingL),

                          AppButton(
                            text: 'Se connecter',
                            onPressed: handleLogin,
                            isLoading: isLoading,
                            isExpanded: true,
                            size: AppButtonSize.large,
                          ),

                          const SizedBox(height: AppTheme.spacingL),

                          Row(
                            children: [
                              Expanded(child: Divider(color: AppTheme.border)),
                              Padding(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: AppTheme.spacingM,
                                ),
                                child: Text(
                                  'ou continuer avec',
                                  style: AppTheme.labelMedium,
                                ),
                              ),
                              Expanded(child: Divider(color: AppTheme.border)),
                            ],
                          ),

                          const SizedBox(height: AppTheme.spacingL),

                          _buildOAuthButtons(),

                          const SizedBox(height: AppTheme.spacingL),

                          Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(
                                'Pas de compte ? ',
                                style: AppTheme.bodyMedium,
                              ),
                              GestureDetector(
                                onTap: () => Navigator.push(
                                  context,
                                  MaterialPageRoute(
                                    builder: (_) => const RegisterPage(),
                                  ),
                                ),
                                child: Text(
                                  'S\'inscrire',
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

  Widget _buildOAuthButtons() {
    final oauthProviders = [
      {'name': 'google', 'color': AppTheme.googleRed, 'icon': Icons.g_mobiledata},
      {'name': 'github', 'color': AppTheme.githubBlack, 'icon': Icons.code},
      {'name': 'discord', 'color': AppTheme.discordPurple, 'icon': Icons.discord},
      {'name': 'twitch', 'color': AppTheme.twitchPurple, 'icon': Icons.play_circle_outline},
      {'name': 'reddit', 'color': AppTheme.redditOrange, 'icon': Icons.reddit},
    ];

    return Wrap(
      spacing: AppTheme.spacingS,
      runSpacing: AppTheme.spacingS,
      alignment: WrapAlignment.center,
      children: oauthProviders.map((provider) {
        final name = provider['name'] as String;
        final color = provider['color'] as Color;
        final icon = provider['icon'] as IconData;
        final isButtonLoading = _oauthLoading[name] ?? false;

        return SizedBox(
          width: 56,
          height: 56,
          child: PressAnimation(
            onTap: isButtonLoading ? null : () => _loginWithOAuth(name),
            child: Container(
              decoration: BoxDecoration(
                color: color,
                borderRadius: BorderRadius.circular(AppTheme.radiusM),
                boxShadow: AppTheme.buttonShadow,
              ),
              child: isButtonLoading
                  ? const Center(
                      child: SizedBox(
                        width: 24,
                        height: 24,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          valueColor: AlwaysStoppedAnimation<Color>(
                            AppTheme.textWhite,
                          ),
                        ),
                      ),
                    )
                  : Icon(
                      icon,
                      color: AppTheme.textWhite,
                      size: 28,
                    ),
            ),
          ),
        );
      }).toList(),
    );
  }

  @override
  void dispose() {
    emailController.dispose();
    passwordController.dispose();
    _deepLinkHandler.dispose();
    super.dispose();
  }
}
