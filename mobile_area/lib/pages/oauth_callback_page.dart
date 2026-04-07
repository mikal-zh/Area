import 'package:flutter/material.dart';
import 'package:mobile_area/service/auth_service.dart';
import 'package:mobile_area/pages/pages/nav_bar.dart';

class OAuthCallbackPage extends StatefulWidget {
  final Map<String, String> params;

  const OAuthCallbackPage({
    super.key,
    required this.params,
  });

  @override
  State<OAuthCallbackPage> createState() => _OAuthCallbackPageState();
}

class _OAuthCallbackPageState extends State<OAuthCallbackPage> {
  bool _isProcessing = true;
  String _message = 'Traitement de l\'authentification...';
  bool _hasError = false;

  @override
  void initState() {
    super.initState();
    _processCallback();
  }

  Future<void> _processCallback() async {
    try {
      final params = widget.params;

      if (params.containsKey('error')) {
        setState(() {
          _hasError = true;
          _message = params['error_description'] ?? params['error'] ?? 'Erreur d\'authentification';
          _isProcessing = false;
        });
        return;
      }

      final accessToken = params['access_token'];
      final provider = params['provider'];

      if (accessToken == null || provider == null) {
        setState(() {
          _hasError = true;
          _message = 'Paramètres manquants dans le callback OAuth';
          _isProcessing = false;
        });
        return;
      }

      final result = await AuthService.handleOAuthCallback(
        accessToken: accessToken,
        provider: provider,
        userId: params['user_id'],
        email: params['email'],
      );

      if (result['success'] == true) {
        setState(() {
          _message = 'Authentification réussie ! Redirection...';
          _isProcessing = false;
        });

        await Future.delayed(const Duration(milliseconds: 1500));

        if (mounted) {
          Navigator.pushAndRemoveUntil(
            context,
            MaterialPageRoute(builder: (_) => const NavBar()),
            (route) => false,
          );
        }
      } else {
        setState(() {
          _hasError = true;
          _message = result['message'] ?? 'Erreur lors de l\'authentification';
          _isProcessing = false;
        });
      }
    } catch (e) {
      setState(() {
        _hasError = true;
        _message = 'Erreur inattendue: $e';
        _isProcessing = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: Center(
          child: Padding(
            padding: const EdgeInsets.all(24.0),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Container(
                  width: 80,
                  height: 80,
                  decoration: BoxDecoration(
                    color: _hasError ? Colors.red : Colors.green,
                    borderRadius: BorderRadius.circular(40),
                  ),
                  child: Icon(
                    _hasError ? Icons.error : (_isProcessing ? Icons.hourglass_empty : Icons.check),
                    color: Colors.white,
                    size: 40,
                  ),
                ),

                const SizedBox(height: 24),

                Text(
                  _hasError ? 'Erreur d\'authentification' :
                  (_isProcessing ? 'Authentification en cours' : 'Authentification réussie'),
                  style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.bold,
                    color: Colors.black87,
                  ),
                  textAlign: TextAlign.center,
                ),

                const SizedBox(height: 16),

                Text(
                  _message,
                  style: TextStyle(
                    fontSize: 16,
                    color: _hasError ? Colors.red : Colors.black54,
                  ),
                  textAlign: TextAlign.center,
                ),

                if (_isProcessing) ...[
                  const SizedBox(height: 24),
                  const CircularProgressIndicator(),
                ],

                if (_hasError) ...[
                  const SizedBox(height: 32),
                  ElevatedButton(
                    onPressed: () {
                      Navigator.pushNamedAndRemoveUntil(
                        context,
                        '/login',
                        (route) => false,
                      );
                    },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.blue,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 12),
                    ),
                    child: const Text('Retour à la connexion'),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}