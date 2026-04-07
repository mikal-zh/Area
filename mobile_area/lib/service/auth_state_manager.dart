import 'package:flutter/material.dart';
import 'package:mobile_area/service/connection_checker.dart';

class AuthStateManager extends ChangeNotifier {
  bool _isAuthenticated = false;
  Map<String, dynamic>? _currentUser;
  bool _isLoading = false;
  String? _lastError;

  bool get isAuthenticated => _isAuthenticated;
  Map<String, dynamic>? get currentUser => _currentUser;
  bool get isLoading => _isLoading;
  String? get lastError => _lastError;

  Future<bool> checkAuthStatus() async {
    _isLoading = true;
    _lastError = null;
    notifyListeners();

    try {
      final isConnected = await ConnectionChecker.checkConnectionStatus();

      if (isConnected) {
        final user = await ConnectionChecker.getCurrentUser();
        _currentUser = user;
        _isAuthenticated = true;
      } else {
        _isAuthenticated = false;
        _currentUser = null;
      }
    } catch (e) {
      _lastError = 'Erreur lors de la vérification: $e';
      _isAuthenticated = false;
      _currentUser = null;
    }

    _isLoading = false;
    notifyListeners();
    return _isAuthenticated;
  }

  Future<void> logout() async {
    _isLoading = true;
    notifyListeners();

    try {
      await ConnectionChecker.safeLogout();
      _isAuthenticated = false;
      _currentUser = null;
      _lastError = null;
    } catch (e) {
      _lastError = 'Erreur lors de la déconnexion: $e';
    }

    _isLoading = false;
    notifyListeners();
  }

  void reset() {
    _isAuthenticated = false;
    _currentUser = null;
    _isLoading = false;
    _lastError = null;
    notifyListeners();
  }
}
