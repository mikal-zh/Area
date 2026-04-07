/// Classe centralisée pour tous les assets de l'application
/// Évite les chaînes en dur et facilite la maintenance
class AppAssets {
  // ========== LOGOS ==========
  
  /// Logo AREA blanc (pour fond sombre)
  static const String logoWhite = 'lib/assets/logo/Logo_Area_White.png';
  
  /// Logo AREA noir (pour fond clair)
  static const String logoBlack = 'lib/assets/logo/Logo_Area_Black.png';
  
  /// Logo AREA avec fond
  static const String logoWithBackground = 'lib/assets/logo/AreaLogoWithback.png';
  
  // ========== SERVICE LOGOS ==========
  
  static const String logoGoogle = 'lib/assets/logo/google.png';
  static const String logoDiscord = 'lib/assets/logo/discord.png';
  static const String logoGithub = 'lib/assets/logo/github.png';
  static const String logoTwitch = 'lib/assets/logo/twitch.png';
  static const String logoSpotify = 'lib/assets/logo/spotify.png';
  static const String logoCalendly = 'lib/assets/logo/calendly.png';
  static const String logoLinkedin = 'lib/assets/logo/linkedin.png';
  static const String logoStrava = 'lib/assets/logo/strava.png';
  static const String logoUnsplash = 'lib/assets/logo/unsplash.png';
  
  // ========== INTRO SCREENS ==========
  
  static const String introAutomate = 'lib/assets/intro/automate.png';
  static const String introBuild = 'lib/assets/intro/build.png';
  static const String introConnect = 'lib/assets/intro/connect.png';
  static const String introExplore = 'lib/assets/intro/explore.png';
  
  // ========== PROFILE ==========
  
  static const String profilePlaceholder = 'lib/assets/profile/placeholder.png';
  
  /// Obtenir le logo d'un service par son nom
  static String getServiceLogo(String serviceName) {
    switch (serviceName.toLowerCase()) {
      case 'google':
        return logoGoogle;
      case 'discord':
        return logoDiscord;
      case 'github':
        return logoGithub;
      case 'twitch':
        return logoTwitch;
      case 'spotify':
        return logoSpotify;
      case 'calendly':
        return logoCalendly;
      case 'linkedin':
        return logoLinkedin;
      case 'strava':
        return logoStrava;
      case 'unsplash':
        return logoUnsplash;
      default:
        return logoBlack; // Logo par défaut
    }
  }
}
