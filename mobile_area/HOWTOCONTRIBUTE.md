# How to Contribute to AREA Mobile (Flutter)

This guide will help you extend the Flutter mobile application by adding new services, actions, reactions, and UI components.

## Table of Contents

- [Development Setup](#development-setup)
- [Project Architecture](#project-architecture)
- [Adding a New Service](#adding-a-new-service)
- [Adding a New Action](#adding-a-new-action)
- [Adding a New Reaction](#adding-a-new-reaction)
- [Implementing Parameter Forms](#implementing-parameter-forms)
- [Adding OAuth Support](#adding-oauth-support)
- [UI/UX Guidelines](#uiux-guidelines)
- [Testing Your Changes](#testing-your-changes)
- [Code Standards](#code-standards)

---

## Development Setup

### Prerequisites

1. Install Flutter SDK (>= 3.0.0)
2. Install Android Studio or Xcode
3. Install VS Code with Flutter extension (recommended)
4. Ensure backend server is running

### Quick Start

```bash
cd mobile_area
flutter pub get
flutter run
```

### Hot Reload

While the app is running, press:
- `r` - Hot reload
- `R` - Hot restart
- `q` - Quit

---

## Project Architecture

### Directory Structure

```
lib/
├── main.dart
├── config/
│   └── api_config.dart
├── models/
│   ├── api_models.dart
│   ├── user.dart
│   └── auth_result.dart
├── service/
│   ├── auth_service.dart
│   ├── oauth_service.dart
│   ├── area_service.dart
│   └── create_area_service.dart
├── pages/
│   ├── connection/
│   └── pages/
├── widgets/
└── utils/
```

### Key Principles

1. **Separation of Concerns**: UI (pages) → Business Logic (service) → Data (models)
2. **Stateless When Possible**: Prefer StatelessWidget over StatefulWidget
3. **Service Layer**: All API calls go through service classes
4. **Reusable Widgets**: Extract common UI into widgets/

---

## Adding a New Service

Services must first be added to the **backend**. Once available via `/services` API, the Flutter app will automatically display them.

### Backend Checklist (Not Flutter-specific)

- Create service in backend `server/src/area/services/`
- Add OAuth configuration if needed
- Service appears in `/services` API response  

### Flutter Integration

#### 1. Add Service Icon (Optional)

Add icon mapping in `lib/utils/icon_mapper.dart`:

```dart
IconData getServiceIcon(String serviceName) {
  final iconMap = {
    'timer': Icons.schedule,
    'discord': Icons.chat,
    'gmail': Icons.email,
    'newservice': Icons.your_icon_here,
  };
  
  return iconMap[serviceName.toLowerCase()] ?? Icons.apps;
}
```

#### 2. Add Service Color (Optional)

Add color in `lib/widgets/colors.dart`:

```dart
Color getServiceColor(String serviceName) {
  final colorMap = {
    'timer': Colors.blue,
    'discord': Color(0xFF5865F2),
    'newservice': Color(0xFFYOURCOLOR),
  };
  
  return colorMap[serviceName.toLowerCase()] ?? Colors.grey;
}
```

#### 3. Test Service Display

The service will automatically appear in:
- Explore page (service list)
- Create flow (service selection)
- Connection page (OAuth services)

No code changes needed if backend is configured correctly!

---

## Adding a New Action

Actions are **backend components** that trigger workflows. Flutter displays them dynamically.

### Backend Implementation

Create action file in `server/src/area/actions/your_action.action.ts`:

```typescript
@Injectable()
export class YourAction implements IAction {
  name = 'your_action_name';
  displayName = 'Human Readable Name';
  description = 'What this action does';
  serviceName = 'service_name';
  triggerType: TriggerType = TriggerType.CRON; // or WEBHOOK
  
  parameters: AreaParameter[] = [
    { name: 'param1', type: 'string', required: true },
    { name: 'param2', type: 'number', required: false }
  ];

  async checkTrigger(config: any, userArea: UserArea): Promise<boolean> {
    // Your trigger logic
    return true; // true = trigger reaction
  }
}
```

### Flutter Integration

No Flutter code changes needed! The action will appear automatically in:

1. Service Details (`lib/pages/pages/explore/service_details_screen.dart`)
   - Shows all actions for a service
   - Displays `displayName` and `description`

2. Create Flow (`lib/pages/pages/create/create_screen.dart`)
   - Action selector dropdown
   - Parameter form based on `parameters[]`

### Parameter Types Supported

Flutter's `ParameterForm` widget (`lib/widgets/parameter_form.dart`) supports:

```dart
{ name: 'text', type: 'string' }     → TextFormField
{ name: 'number', type: 'number' }   → TextFormField(keyboardType: number)
{ name: 'toggle', type: 'boolean' }  → SwitchListTile
{ name: 'choice', type: 'select', options: ['A', 'B'] } → DropdownButton
```

### Testing New Action

1. Restart backend to load action
2. Check `/services/{id}/actions` API
3. Open Flutter app → Explore → Select service
4. Verify action appears with correct parameters

---

## Adding a New Reaction

Reactions are **backend components** that execute when actions trigger.

### Backend Implementation

Create reaction file in `server/src/area/reactions/your_reaction.reaction.ts`:

```typescript
@Injectable()
export class YourReaction implements IReaction {
  name = 'your_reaction_name';
  displayName = 'Human Readable Name';
  description = 'What this reaction does';
  serviceName = 'service_name';
  
  parameters: AreaParameter[] = [
    { name: 'target', type: 'string', required: true },
    { name: 'message', type: 'string', required: true }
  ];

  async execute(config: any, userArea: UserArea): Promise<void> {
    // Your reaction logic
    console.log(`Executing with ${config.target}`);
  }
}
```

### Flutter Integration

No Flutter code changes needed! The reaction will appear automatically in:

1. Create Flow (`lib/pages/pages/create/create_screen.dart`)
   - Reaction selector dropdown
   - Parameter form auto-generated

2. Service Details
   - Shows available reactions for service

### Example: Adding SMS Reaction

Backend (`send_sms.reaction.ts`):
```typescript
parameters: AreaParameter[] = [
  { name: 'Phone Number', type: 'string', required: true },
  { name: 'Message', type: 'string', required: true }
];
```

Flutter automatically creates:
- Text field for "Phone Number"
- Text field for "Message"
- Validation for required fields

---

## Implementing Parameter Forms

The Flutter app uses a **dynamic parameter form system** that adapts to backend configuration.

### How It Works

1. Backend defines parameters in Action/Reaction
2. Flutter fetches `/services/{id}/actions` or `/reactions`
3. `ParameterForm` widget auto-generates inputs
4. User fills parameters
5. Parameters sent to backend as JSON

### Parameter Form Widget

Located in `lib/widgets/parameter_form.dart`:

```dart
ParameterForm(
  parameters: action.parameters, // From backend
  initialValues: {},
  onSave: (Map<String, dynamic> values) {
    // Handle saved parameters
  },
)
```

### Adding Custom Input Types

To support new input types, edit `lib/widgets/parameter_form.dart`:

```dart
Widget _buildInput(ParameterModel param) {
  switch (param.type) {
    case 'string':
      return TextFormField(...);
    case 'number':
      return TextFormField(keyboardType: TextInputType.number);
    case 'boolean':
      return SwitchListTile(...);
    case 'select':
      return DropdownButton(...);
    case 'yourcustomtype':
      return YourCustomWidget(...);
    default:
      return TextFormField(...);
  }
}
```

### Parameter Validation

Add validation in `ParameterEditDialog` (`lib/widgets/parameter_edit_dialog.dart`):

```dart
String? _validateParameter(ParameterModel param, String? value) {
  if (param.required && (value == null || value.isEmpty)) {
    return '${param.name} is required';
  }
  
  if (param.name == 'Phone Number' && !isValidPhone(value)) {
    return 'Invalid phone number';
  }
  
  return null;
}
```

---

## Adding OAuth Support

### Backend Configuration

1. Register OAuth app with provider (Google, Discord, etc.)
2. Add credentials to backend `.env`
3. Configure OAuth routes in backend

### Flutter Deep Link Setup

#### Android (`android/app/src/main/AndroidManifest.xml`)

```xml
<activity android:name=".MainActivity">
  <intent-filter android:autoVerify="true">
    <action android:name="android.intent.action.VIEW" />
    <category android:name="android.intent.category.DEFAULT" />
    <category android:name="android.intent.category.BROWSABLE" />
    <data 
      android:scheme="area" 
      android:host="oauth" 
      android:pathPrefix="/callback" />
  </intent-filter>
</activity>
```

#### iOS (`ios/Runner/Info.plist`)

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

### OAuth Flow Implementation

The flow is already implemented in `lib/service/oauth_service.dart`:

```dart
1. User clicks "Connect Service"
final authUrl = await OAuthService.getAuthUrl('google');

2. Open browser
await launchUrl(Uri.parse(authUrl));

3. Callback handled automatically by OAuthDeepLinkHandler

4. Verify connection
final connections = await AreaService.getUserOAuthConnections();
```

### Testing OAuth

```bash
adb shell am start -W -a android.intent.action.VIEW \
  -d "area://oauth/callback?service=google&token=test"
```

---

## UI/UX Guidelines

### Design Principles

1. **Consistency**: Use existing widgets from `lib/widgets/`
2. **Accessibility**: Add semantic labels
3. **Responsiveness**: Test on different screen sizes
4. **Loading States**: Show progress indicators
5. **Error Handling**: Display user-friendly messages

### Common Widgets

#### Service Card

```dart
ServiceCard(
  service: serviceModel,
  onTap: () => _handleServiceTap(serviceModel),
)
```

#### OAuth Connection Button

```dart
OAuthButton(
  serviceName: 'Google',
  isConnected: true,
  onPressed: () => _connectService(),
)
```

#### Parameter Form

```dart
ParameterForm(
  parameters: action.parameters,
  initialValues: currentValues,
  onSave: (values) => _saveParameters(values),
)
```

### Color Scheme

Primary colors defined in `lib/widgets/colors.dart`:

```dart
Color primaryColor = Color(0xFF6C63FF);
Color secondaryColor = Color(0xFF4CAF50);
Color errorColor = Colors.red;
```

### Navigation

Use `go_router` for navigation (`lib/main.dart`):

```dart
// Navigate to service details
context.go('/services/${service.id}');

// Navigate with parameters
context.go('/create', extra: {'serviceId': 123});

// Go back
context.pop();
```

---

## Testing Your Changes

### Unit Tests

Create test file in `test/` directory:

```dart
// test/services/area_service_test.dart
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('AreaService', () {
    test('fetches services successfully', () async {
      final services = await AreaService.getAllServices();
      expect(services, isNotEmpty);
    });
  });
}
```

Run tests:
```bash
flutter test
```

### Manual Testing Checklist

- Service appears in Explore page
- Action/Reaction appears in Create flow
- Parameters render correctly
- Form validation works
- Area creation succeeds
- OAuth connection works (if applicable)
- No console errors

### Testing on Real Device

```bash
# Connect phone via USB
flutter devices

# Run on device
flutter run -d <device-id>
```

---

## Code Standards

### Naming Conventions

```dart
// Classes: PascalCase
class ServiceCard extends StatelessWidget {}

// Variables/Functions: camelCase
void fetchUserAreas() {}
String userName = 'John';

// Constants: UPPER_SNAKE_CASE or camelCase
const String API_BASE_URL = '...';
static const int maxRetries = 3;

// Private members: _prefixed
String _privateVariable;
void _privateMethod() {}
```

### File Organization

```dart
// 1. Imports (grouped)
import 'package:flutter/material.dart';         // Flutter
import 'package:dio/dio.dart';                  // Third-party
import '../models/service.dart';                // Local

// 2. Class definition
class MyWidget extends StatelessWidget {
  // 3. Properties
  final String title;
  
  // 4. Constructor
  const MyWidget({required this.title});
  
  // 5. Build method
  @override
  Widget build(BuildContext context) {}
  
  // 6. Helper methods
  void _handleTap() {}
}
```

### Code Formatting

```bash
# Format code
dart format lib/

# Analyze code
flutter analyze

# Fix common issues
dart fix --apply
```

### Git Workflow

```bash
# Create feature branch
git checkout -b feature/add-twitter-service

# Make changes, commit
git add .
git commit -m "feat: add Twitter service support"

# Push and create PR
git push origin feature/add-twitter-service
```

### Commit Message Format

```
feat: add new SMS reaction
fix: resolve OAuth callback issue
docs: update contribution guide
refactor: simplify parameter form logic
test: add unit tests for AreaService
```

---

## Common Patterns

### API Call with Error Handling

```dart
Future<List<Service>> fetchServices() async {
  try {
    final response = await dio.get('/services');
    return (response.data as List)
        .map((json) => Service.fromJson(json))
        .toList();
  } on DioException catch (e) {
    if (e.response?.statusCode == 401) {
      // Handle unauthorized
      throw AuthException('Please login again');
    }
    throw Exception('Failed to fetch services: ${e.message}');
  }
}
```

### Loading State Management

```dart
class MyScreen extends StatefulWidget {
  @override
  State<MyScreen> createState() => _MyScreenState();
}

class _MyScreenState extends State<MyScreen> {
  bool _isLoading = true;
  List<Service> _services = [];
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    setState(() => _isLoading = true);
    try {
      final services = await AreaService.getAllServices();
      setState(() {
        _services = services;
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _error = e.toString();
        _isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) return CircularProgressIndicator();
    if (_error != null) return Text('Error: $_error');
    return ListView.builder(...);
  }
}
```

---

## Need Help?

- **Documentation**: Check Flutter docs at https://flutter.dev
- **Backend API**: See main project README for API docs
- **Issues**: Open a GitHub issue with detailed description
- **Questions**: Contact the team

---

## Summary Checklist

When adding new features:

- Backend API is implemented and tested
- Service appears in `/services` API
- Action/Reaction has correct `parameters[]` definition
- Flutter app automatically displays new features
- Parameters render correctly in forms
- OAuth deep links configured (if needed)
- Tested on Android and/or iOS
- Code formatted with `dart format`
- No linter warnings (`flutter analyze`)
- Updated documentation if needed

Remember: Most Flutter changes are automatic when backend is configured correctly. Focus on backend implementation first!

Last Updated: November 2025
