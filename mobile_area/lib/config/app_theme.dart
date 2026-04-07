import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

class AppTheme {
  static const Color primary = Color(0xFF6C63FF);
  static const Color primaryDark = Color(0xFF4A42CC);
  static const Color primaryLight = Color(0xFF9E97FF);
  
  static const Color secondary = Color(0xFF222222);
  static const Color secondaryLight = Color(0xFF444444);
  
  static const Color accent = Color(0xFFFF6B6B);
  static const Color accentLight = Color(0xFFFF8E8E);
  
  static const Color background = Color(0xFFF8F9FA);
  static const Color backgroundDark = Color(0xFFFFFFFF);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color surfaceVariant = Color(0xFFF3F4F6);
  static const Color onSurface = Color(0xFF222222);
  static const Color onSurfaceVariant = Color(0xFF666666);
  static const Color outline = Color(0xFFE8E8E8);
  
  static const Color textPrimary = Color(0xFF222222);
  static const Color textSecondary = Color(0xFF666666);
  static const Color textTertiary = Color(0xFF999999);
  static const Color textDisabled = Color(0xFFCCCCCC);
  static const Color textWhite = Color(0xFFFFFFFF);
  
  static const Color border = Color(0xFFE8E8E8);
  static const Color borderLight = Color(0xFFF0F0F0);
  static const Color divider = Color(0xFFEEEEEE);
  
  static const Color error = Color(0xFFDB4437);
  static const Color success = Color(0xFF34A853);
  static const Color warning = Color(0xFFFBBC04);
  static const Color info = Color(0xFF4285F4);
  
  static const Color googleRed = Color(0xFFDB4437);
  static const Color discordPurple = Color(0xFF5865F2);
  static const Color githubBlack = Color(0xFF24292E);
  static const Color twitchPurple = Color(0xFF9146FF);
  static const Color redditOrange = Color(0xFFFF4500);
  static const Color spotifyGreen = Color(0xFF1DB954);
  
  static const double spacingXS = 4.0;
  static const double spacingS = 8.0;
  static const double spacingM = 16.0;
  static const double spacingL = 24.0;
  static const double spacingXL = 32.0;
  static const double spacingXXL = 48.0;
  static const double spacingXXXL = 64.0;
  
  static const double spacing4 = spacingXS;
  static const double spacing8 = spacingS;
  static const double spacing12 = 12.0;
  static const double spacing16 = spacingM;
  static const double spacing18 = 18.0;
  static const double spacing20 = 20.0;
  static const double spacing24 = spacingL;
  static const double spacing32 = spacingXL;
  static const double spacing48 = spacingXXL;
  static const double spacing64 = spacingXXXL;
  
  static const double radiusXS = 4.0;
  static const double radiusS = 8.0;
  static const double radiusM = 12.0;
  static const double radiusL = 16.0;
  static const double radiusXL = 24.0;
  static const double radiusXXL = 32.0;
  static const double radiusFull = 9999.0;
  
  static const double iconSizeS = 16.0;
  static const double iconSizeM = 24.0;
  static const double iconSizeL = 32.0;
  static const double iconSizeXL = 48.0;
  static const double iconSizeXXL = 64.0;
  
  static const double minTouchTarget = 48.0;
  
  static const TextStyle displayLarge = TextStyle(
    fontSize: 48,
    fontWeight: FontWeight.w900,
    color: textPrimary,
    letterSpacing: -0.5,
    height: 1.1,
  );
  
  static const TextStyle displayMedium = TextStyle(
    fontSize: 36,
    fontWeight: FontWeight.w900,
    color: textPrimary,
    letterSpacing: -0.5,
    height: 1.2,
  );
  
  static const TextStyle displaySmall = TextStyle(
    fontSize: 28,
    fontWeight: FontWeight.w700,
    color: textPrimary,
    letterSpacing: -0.5,
    height: 1.2,
  );
  
  static const TextStyle headlineLarge = TextStyle(
    fontSize: 24,
    fontWeight: FontWeight.w700,
    color: textPrimary,
    height: 1.3,
  );
  
  static const TextStyle headlineMedium = TextStyle(
    fontSize: 20,
    fontWeight: FontWeight.w600,
    color: textPrimary,
    height: 1.3,
  );
  
  static const TextStyle headlineSmall = TextStyle(
    fontSize: 18,
    fontWeight: FontWeight.w600,
    color: textPrimary,
    height: 1.4,
  );
  
  static const TextStyle titleLarge = TextStyle(
    fontSize: 16,
    fontWeight: FontWeight.w600,
    color: textPrimary,
    height: 1.4,
  );
  
  static const TextStyle titleMedium = TextStyle(
    fontSize: 14,
    fontWeight: FontWeight.w600,
    color: textPrimary,
    height: 1.4,
  );
  
  static const TextStyle titleSmall = TextStyle(
    fontSize: 12,
    fontWeight: FontWeight.w600,
    color: textPrimary,
    height: 1.4,
  );
  
  static const TextStyle bodyLarge = TextStyle(
    fontSize: 16,
    fontWeight: FontWeight.w400,
    color: textPrimary,
    height: 1.5,
  );
  
  static const TextStyle bodyMedium = TextStyle(
    fontSize: 14,
    fontWeight: FontWeight.w400,
    color: textPrimary,
    height: 1.5,
  );
  
  static const TextStyle bodySmall = TextStyle(
    fontSize: 12,
    fontWeight: FontWeight.w400,
    color: textSecondary,
    height: 1.5,
  );
  
  static const TextStyle labelLarge = TextStyle(
    fontSize: 14,
    fontWeight: FontWeight.w600,
    color: textPrimary,
    letterSpacing: 0.1,
  );
  
  static const TextStyle labelMedium = TextStyle(
    fontSize: 12,
    fontWeight: FontWeight.w600,
    color: textSecondary,
    letterSpacing: 0.5,
  );
  
  static const TextStyle labelSmall = TextStyle(
    fontSize: 11,
    fontWeight: FontWeight.w500,
    color: textTertiary,
    letterSpacing: 0.5,
  );
  
  static const TextStyle button = TextStyle(
    fontSize: 16,
    fontWeight: FontWeight.w600,
    letterSpacing: 0.2,
  );
  
  static BoxShadow get shadowSM => BoxShadow(
    color: Colors.black.withOpacity(0.05),
    blurRadius: 4,
    offset: const Offset(0, 2),
  );
  
  static BoxShadow get shadowMD => BoxShadow(
    color: Colors.black.withOpacity(0.08),
    blurRadius: 8,
    offset: const Offset(0, 4),
  );
  
  static BoxShadow get shadowLG => BoxShadow(
    color: Colors.black.withOpacity(0.1),
    blurRadius: 16,
    offset: const Offset(0, 6),
  );
  
  static BoxShadow get shadowXL => BoxShadow(
    color: Colors.black.withOpacity(0.15),
    blurRadius: 24,
    offset: const Offset(0, 8),
  );
  
  static List<BoxShadow> get cardShadow => [shadowMD];
  static List<BoxShadow> get buttonShadow => [shadowSM];
  static List<BoxShadow> get elevatedShadow => [shadowLG];
  
  static LinearGradient get gradientPrimary => const LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [secondary, secondaryLight],
  );
  
  static LinearGradient get primaryGradient => const LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [primary, primaryDark],
  );
  
  static LinearGradient get accentGradient => const LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [accent, accentLight],
  );
  
  static ThemeData get lightTheme {
    return ThemeData(
      useMaterial3: true,
      fontFamily: 'Inter',
      
      primaryColor: primary,
      scaffoldBackgroundColor: background,
      
      colorScheme: const ColorScheme.light(
        primary: primary,
        primaryContainer: primaryLight,
        secondary: secondary,
        secondaryContainer: secondaryLight,
        tertiary: accent,
        surface: surface,
        surfaceContainerHighest: surfaceVariant,
        error: error,
        onPrimary: textWhite,
        onSecondary: textWhite,
        onTertiary: textWhite,
        onSurface: textPrimary,
        onError: textWhite,
      ),
      
      appBarTheme: AppBarTheme(
        backgroundColor: surface,
        foregroundColor: textPrimary,
        elevation: 0,
        centerTitle: false,
        titleTextStyle: displaySmall.copyWith(fontSize: 28),
        systemOverlayStyle: SystemUiOverlayStyle.dark,
        iconTheme: const IconThemeData(color: textPrimary),
      ),
      
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: primary,
          foregroundColor: textWhite,
          textStyle: button,
          padding: const EdgeInsets.symmetric(horizontal: spacingL, vertical: spacingM),
          minimumSize: const Size(minTouchTarget, minTouchTarget),
          elevation: 0,
          shadowColor: Colors.transparent,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(radiusM),
          ),
        ),
      ),
      
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: primary,
          textStyle: button,
          padding: const EdgeInsets.symmetric(horizontal: spacingL, vertical: spacingM),
          minimumSize: const Size(minTouchTarget, minTouchTarget),
          side: const BorderSide(color: border, width: 1.5),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(radiusM),
          ),
        ),
      ),
      
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: primary,
          textStyle: button,
          padding: const EdgeInsets.symmetric(horizontal: spacingM, vertical: spacingS),
          minimumSize: const Size(minTouchTarget, minTouchTarget),
        ),
      ),
      
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: surface,
        contentPadding: const EdgeInsets.symmetric(horizontal: spacingM, vertical: spacingM),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusM),
          borderSide: const BorderSide(color: border, width: 1),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusM),
          borderSide: const BorderSide(color: border, width: 1),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusM),
          borderSide: const BorderSide(color: primary, width: 2),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusM),
          borderSide: const BorderSide(color: error, width: 1),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusM),
          borderSide: const BorderSide(color: error, width: 2),
        ),
        hintStyle: bodyMedium.copyWith(color: textTertiary),
        labelStyle: bodyMedium.copyWith(color: textSecondary),
        floatingLabelStyle: labelLarge.copyWith(color: primary),
      ),
      
      cardTheme: CardThemeData(
        color: surface,
        elevation: 0,
        shadowColor: Colors.black.withOpacity(0.08),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(radiusM),
        ),
        margin: EdgeInsets.zero,
      ),
      
      chipTheme: ChipThemeData(
        backgroundColor: surfaceVariant,
        labelStyle: labelMedium,
        padding: const EdgeInsets.symmetric(horizontal: spacingS, vertical: spacingXS),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(radiusS),
        ),
      ),
      
      dividerTheme: const DividerThemeData(
        color: divider,
        thickness: 1,
        space: 1,
      ),
      
      bottomNavigationBarTheme: const BottomNavigationBarThemeData(
        backgroundColor: surface,
        selectedItemColor: primary,
        unselectedItemColor: textSecondary,
        type: BottomNavigationBarType.fixed,
        elevation: 8,
      ),
      
      floatingActionButtonTheme: FloatingActionButtonThemeData(
        backgroundColor: primary,
        foregroundColor: textWhite,
        elevation: 4,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(radiusFull),
        ),
      ),
      
      dialogTheme: DialogThemeData(
        backgroundColor: surface,
        elevation: 8,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(radiusL),
        ),
        titleTextStyle: headlineMedium,
        contentTextStyle: bodyMedium,
      ),
      
      snackBarTheme: SnackBarThemeData(
        backgroundColor: secondary,
        contentTextStyle: bodyMedium.copyWith(color: textWhite),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(radiusS),
        ),
      ),
    );
  }
  
  static ThemeData get darkTheme {
    return lightTheme.copyWith(
      brightness: Brightness.dark,
      scaffoldBackgroundColor: const Color(0xFF121212),
      colorScheme: const ColorScheme.dark(
        primary: primary,
        primaryContainer: primaryDark,
        secondary: Color(0xFFFFFFFF),
        surface: Color(0xFF1E1E1E),
        surfaceContainerHighest: Color(0xFF2C2C2C),
        error: error,
        onPrimary: textWhite,
        onSecondary: Color(0xFF121212),
        onSurface: Color(0xFFE0E0E0),
        onError: textWhite,
      ),
    );
  }
}

extension AppThemeExtensions on BuildContext {
  ThemeData get theme => Theme.of(this);
  TextTheme get textTheme => theme.textTheme;
  ColorScheme get colorScheme => theme.colorScheme;
  
  AppColors get colors => AppColors(this);
  AppTextStyles get textStyles => AppTextStyles(this);
}

class AppColors {
  final BuildContext context;
  
  AppColors(this.context);
  
  Color get primary => AppTheme.primary;
  Color get primaryDark => AppTheme.primaryDark;
  Color get primaryLight => AppTheme.primaryLight;
  Color get secondary => AppTheme.secondary;
  Color get secondaryLight => AppTheme.secondaryLight;
  Color get accent => AppTheme.accent;
  Color get accentLight => AppTheme.accentLight;
  Color get background => AppTheme.background;
  Color get backgroundSecondary => AppTheme.surfaceVariant;
  Color get surface => AppTheme.surface;
  Color get textPrimary => AppTheme.textPrimary;
  Color get textSecondary => AppTheme.textSecondary;
  Color get textTertiary => AppTheme.textTertiary;
  Color get border => AppTheme.border;
  Color get borderLight => AppTheme.borderLight;
  Color get divider => AppTheme.divider;
  Color get error => AppTheme.error;
  Color get success => AppTheme.success;
  Color get warning => AppTheme.warning;
  Color get info => AppTheme.info;
}

class AppTextStyles {
  final BuildContext context;
  
  AppTextStyles(this.context);
  
  TextStyle get displayLarge => AppTheme.displayLarge;
  TextStyle get displayMedium => AppTheme.displayMedium;
  TextStyle get displaySmall => AppTheme.displaySmall;
  TextStyle get headlineLarge => AppTheme.headlineLarge;
  TextStyle get headlineMedium => AppTheme.headlineMedium;
  TextStyle get headlineSmall => AppTheme.headlineSmall;
  TextStyle get titleLarge => AppTheme.titleLarge;
  TextStyle get titleMedium => AppTheme.titleMedium;
  TextStyle get titleSmall => AppTheme.titleSmall;
  TextStyle get bodyLarge => AppTheme.bodyLarge;
  TextStyle get bodyMedium => AppTheme.bodyMedium;
  TextStyle get bodySmall => AppTheme.bodySmall;
  TextStyle get labelLarge => AppTheme.labelLarge;
  TextStyle get labelMedium => AppTheme.labelMedium;
  TextStyle get labelSmall => AppTheme.labelSmall;
  TextStyle get button => AppTheme.button;
}
