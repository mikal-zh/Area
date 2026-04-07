class AuthResult {
    final bool isAuthenticated;
    final Map<String, dynamic>? user;
    final String? error;

    AuthResult._({
        required this.isAuthenticated,
        this.user,
        this.error,
    });

    factory AuthResult.authenticated([Map<String, dynamic>? user]) {
        return AuthResult._(
          isAuthenticated: true,
          user: user,
        );
    }

    factory AuthResult.unauthenticated({String? error}) {
        return AuthResult._(
          isAuthenticated: false,
          error: error,
        );
    }

  factory AuthResult.fromResponse(Map<String, dynamic>? responseData) {
    if (responseData == null) {
      return AuthResult.unauthenticated();
    }

    if (responseData.containsKey('id') && responseData.containsKey('email')) {
      return AuthResult.authenticated(responseData);
    }

    return AuthResult.unauthenticated(error: 'Invalid response format');
  }

  @override
  String toString() {
      if (isAuthenticated) {
        return 'AuthResult(authenticated: true, user: $user)';
      } else {
        return 'AuthResult(authenticated: false, error: $error)';
      }
    }
}