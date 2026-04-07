import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppVersionController {
  
  /**
   * Retourne les informations sur la dernière version de l'application mobile
   * Utilisé pour l'auto-update de l'app Flutter
   */
  @Get('app-version')
  getAppVersion() {
    const frontendUrl = process.env.VITE_FRONTEND_URL || 'http://localhost:8081';
    
    return {
      version: '1.0.5',
      buildNumber: 6,
      downloadUrl: `${frontendUrl}/apk/Area.apk`,
      changelog: '✨ Nouveau design inspiré du front-end web\n🎨 Couleurs et thème cohérents\n🔄 Système de mise à jour automatique\n🐛 Corrections de bugs',
      releaseDate: new Date().toISOString(),
      minSupportedVersion: '1.0.0',
    };
  }
}
