# AREA Mobile - Flutter Application

Mobile client for the AREA (Action-REAction) automation platform. This Flutter application allows users to create and manage automation workflows by connecting various services through triggers (Actions) and responses (REActions).

## Features

- **User Authentication**
  - Email/Password registration and login
  - OAuth2 integration (Google, Discord, GitHub, etc.)
  - Secure token-based authentication

- **Service Management**
  - Connect to multiple third-party services
  - OAuth connection status tracking
  - Service configuration management

- **AREA Creation**
  - Visual workflow builder
  - Select trigger services and actions
  - Configure action/reaction parameters
  - Real-time parameter validation

- **Dashboard & Monitoring**
  - View all created automations
  - Explore available service templates
  - Activity tracking
  - Connection status indicators

## Architecture

### Project Structure

```
mobile_area/
├── lib/
│   ├── main.dart
│   ├── config/
│   │   └── api_config.dart
│   ├── models/
│   │   ├── api_models.dart
│   │   ├── auth_result.dart
│   │   ├── service.dart
│   │   └── user.dart
│   ├── service/
│   │   ├── auth_service.dart
│   │   ├── auth_state_manager.dart
│   │   ├── oauth_service.dart
│   │   ├── area_service.dart
│   │   ├── create_area_service.dart
│   │   ├── deep_link_service.dart
│   │   └── connection_checker.dart
│   ├── pages/
│   │   ├── connection/
│   │   │   ├── onboarding_page.dart
│   │   │   ├── login_page.dart
│   │   │   └── register_page.dart
│   │   └── pages/
│   │       ├── nav_bar.dart
│   │       ├── home/
│   │       ├── explore/
│   │       ├── create/
│   │       └── activity/
│   ├── widgets/
│   │   ├── parameter_form.dart
│   │   ├── parameter_edit_dialog.dart
│   │   ├── service_card.dart
│   │   ├── oauth_button.dart
│   │   └── ...
│   └── utils/
│       ├── icon_mapper.dart
│       └── debug_logger.dart
├── android/
├── ios/
└── pubspec.yaml

```

### Key Design Patterns

1. **Service Layer Pattern**: Business logic separated in `service/` directory
2. **State Management**: `ChangeNotifier` for authentication state
3. **Dependency Injection**: Services passed through constructors
4. **Deep Linking**: OAuth callbacks handled via `app_links` package

## Getting Started

### Prerequisites

- Flutter SDK: >= 3.0.0
- Dart SDK: >= 3.0.0
- Android Studio or Xcode (for mobile development)
- Git
- Running Backend Server (see main project README)

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd AREA/mobile_area
```

2. Install Flutter dependencies
```bash
flutter pub get
```

3. Configure Backend URL

Edit `lib/config/api_config.dart`:
```dart
static String baseUrl = 'https://your-ngrok-url.ngrok-free.dev';
```

4. Configure Deep Links (for OAuth)

Android (`android/app/src/main/AndroidManifest.xml`):
```xml
<intent-filter android:autoVerify="true">
    <action android:name="android.intent.action.VIEW" />
    <category android:name="android.intent.category.DEFAULT" />
    <category android:name="android.intent.category.BROWSABLE" />
    <data android:scheme="area" android:host="oauth" />
</intent-filter>
```

iOS (`ios/Runner/Info.plist`):
```xml
<key>CFBundleURLTypes</key>
<array>
    <dict>
        <key>CFBundleURLSchemes</key>
        <array>
            <string>area</string>
        </array>
    </dict>
</array>
```

### Running the Application

#### Development Mode

Android Emulator:
```bash
flutter run
```

iOS Simulator:
```bash
flutter run
```

Physical Device:
```bash
flutter devices  # List connected devices
flutter run -d <device-id>
```

#### Build for Production

Android APK:
```bash
flutter build apk --release
```

Android App Bundle (for Play Store):
```bash
flutter build appbundle --release
```

iOS:
```bash
flutter build ios --release
```

### Docker Build

The mobile app can be built via Docker (configured in main `docker-compose.yml`):

```bash
cd ..  # Go to project root
docker-compose up client_mobile
```

The APK will be available in the shared volume accessible via the web client at:
```
http://localhost:8081/client.apk
```

## Configuration

### Environment Variables

No environment variables needed. Configuration is in `lib/config/api_config.dart`:

```dart
class ApiConfig {
  static String baseUrl = 'https://your-backend.ngrok-free.dev';
  static const Duration connectionTimeout = Duration(seconds: 30);
  static const Duration receiveTimeout = Duration(seconds: 30);
}
```

### Supported Services

Services available depend on the backend configuration. Current implementation supports:
- Timer (CRON-based triggers)
- Google Drive (file monitoring)
- Discord (message sending)
- Email/Gmail (email sending)
- SMS (Twilio integration)
- Weather (API-based checks)

Check `/about.json` endpoint on backend to see all available services.

## API Integration

### Authentication Flow

```dart
1. Register
final response = await AuthService.register(
  email: 'user@example.com',
  password: 'password123'
);

2. Login
final authResult = await AuthService.login(
  email: 'user@example.com',
  password: 'password123'
);

3. Store token
await SharedPreferences.getInstance()
  .then((prefs) => prefs.setString('auth_token', authResult.token));
```

### OAuth Flow

```dart
1. Initiate OAuth
final authUrl = await OAuthService.getAuthUrl('google');
await launchUrl(Uri.parse(authUrl));

2. Handle callback (automatic via deep link)

3. Verify connection
final connections = await AreaService.getUserOAuthConnections();
```

### Creating an AREA

```dart
1. Load available actions/reactions
final actions = await AreaService.getServiceActions(serviceId);
final reactions = await AreaService.getServiceReactions(serviceId);

2. Create area with parameters
final response = await CreateAreaService.createUserArea(
  trigger: SelectedTrigger(
    serviceId: 1,
    serviceName: 'timer',
    actionName: 'check_timer',
    actionDatabaseId: 1,
    parameters: {'Interval in minute': '5'},
  ),
  reaction: SelectedReaction(
    serviceId: 2,
    serviceName: 'discord',
    reactionName: 'discord_send_message',
    reactionDatabaseId: 1,
    parameters: {
      'webhookUrl': 'https://discord.com/api/webhooks/...',
      'content': 'Hello from AREA!'
    },
  ),
);
```

## Testing

### Run Tests

```bash
flutter test
```

### Integration Tests

```bash
flutter test integration_test/
```

### Test Coverage

```bash
flutter test --coverage
```

## Dependencies

### Core Dependencies

- flutter: ^3.0.0
- dio: ^5.4.0
- dio_cookie_manager: ^3.1.0
- cookie_jar: ^4.0.8
- shared_preferences: ^2.2.2
- go_router: ^14.2.3
- app_links: ^6.1.4
- url_launcher: ^6.2.2

### UI Dependencies

- flutter_svg: ^2.2.1
- smooth_page_indicator: ^1.2.0
- cupertino_icons: ^1.0.8

## Security

- Token Storage: Secure token storage using `shared_preferences`
- HTTPS Only: All API calls use HTTPS in production
- OAuth2: Industry-standard OAuth2 implementation
- Deep Link Validation: URL scheme validation for OAuth callbacks

## Troubleshooting

### Common Issues

1. "Connection refused" error
- Check backend server is running
- Verify `baseUrl` in `api_config.dart`
- For Android Emulator, use `10.0.2.2` instead of `localhost`

2. OAuth callback not working
- Verify deep link configuration in AndroidManifest.xml / Info.plist
- Check URL scheme matches: `area://oauth`
- Ensure backend OAuth redirect URI matches

3. Build errors
```bash
flutter clean
flutter pub get
flutter pub outdated
```

4. Hot reload not working
```bash
flutter run --no-hot
```

## Code Style

Follow the official [Dart Style Guide](https://dart.dev/guides/language/effective-dart/style).

Run linter:
```bash
flutter analyze
```

Format code:
```bash
dart format lib/
```

## Contributing

See [HOWTOCONTRIBUTE.md](./HOWTOCONTRIBUTE.md) for detailed guidelines on:
- Adding new services
- Creating custom actions/reactions
- Implementing parameter forms
- UI/UX guidelines

## License

This project is part of an academic project.

## Team

Add your team member names here

## Support

For issues and questions:
- Create an issue on GitHub
- Contact: your-email@example.com

Last Updated: November 2025
Flutter Version: 3.0.0+
Dart Version: 3.0.0+
