# AREA Mobile - Architecture Documentation

This document describes the technical architecture of the Flutter mobile application for the AREA platform.

## Table of Contents

- [Overview](#overview)
- [Architecture Patterns](#architecture-patterns)
- [Layer Architecture](#layer-architecture)
- [Data Flow](#data-flow)
- [Key Components](#key-components)
- [Sequence Diagrams](#sequence-diagrams)
- [Class Diagrams](#class-diagrams)
- [State Management](#state-management)
- [Network Architecture](#network-architecture)

---

## Overview

The AREA mobile application follows a **layered architecture** pattern with clear separation of concerns:

```
┌─────────────────────────────────────┐
│         Presentation Layer          │
│         (UI / Widgets)              │
├─────────────────────────────────────┤
│        Business Logic Layer         │
│         (Services)                  │
├─────────────────────────────────────┤
│          Data Layer                 │
│    (Models / API Communication)     │
├─────────────────────────────────────┤
│       External Services             │
│    (Backend API / OAuth Providers)  │
└─────────────────────────────────────┘
```

Design Principles

1. Separation of Concerns: Each layer has a specific responsibility
2. Dependency Injection: Services are injected into UI components
3. Single Responsibility: Each class/widget does one thing well
4. DRY (Don't Repeat Yourself): Reusable components and services
5. Stateless First: Prefer stateless widgets when possible

---

## Architecture Patterns

### 1. Service Layer Pattern

All business logic is encapsulated in service classes:

```
lib/service/
├── auth_service.dart           # Authentication logic
├── oauth_service.dart          # OAuth2 flow handling
├── area_service.dart           # AREA CRUD operations
├── create_area_service.dart    # Area creation workflow
└── connection_checker.dart     # Network monitoring
```

Benefits:
- Reusable across multiple screens
- Easier to test (mock services)
- Centralized error handling
- API changes isolated from UI

### 2. Repository Pattern (Implicit)

Services act as repositories, abstracting data access:

```dart
class AreaService {
  static Future<List<Service>> getAllServices() async {
    final response = await dio.get('/services');
    return parseServices(response.data);
  }
}
```

Model-View Pattern

- Model: Data structures (`lib/models/`)
- View: UI components (`lib/pages/`, `lib/widgets/`)
- Controller: Services (`lib/service/`)

---

## Layer Architecture

### Presentation Layer (`lib/pages/`, `lib/widgets/`)

Responsibilities:
- Render UI
- Handle user input
- Display data from services
- Navigate between screens

Example Structure:
```dart
class CreateScreen extends StatefulWidget {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: FutureBuilder(
        future: AreaService.getAllServices(),
        builder: (context, snapshot) {
          // Render UI based on service data
        },
      ),
    );
  }
}
```

### Business Logic Layer (`lib/service/`)

Responsibilities:
- API communication
- Data transformation
- Business rules enforcement
- Error handling

Example:
```dart
class CreateAreaService {
  static Future<void> createUserArea({
    required SelectedTrigger trigger,
    required SelectedReaction reaction,
  }) async {
    if (trigger.parameters.isEmpty) {
      throw Exception('Parameters required');
    }
    
    final payload = {
      'actionId': trigger.actionDatabaseId,
      'actionConfig': trigger.parameters,
    };
    
    await dio.post('/user/areas', data: payload);
  }
}
```

Data Layer (`lib/models/`)

Responsibilities:
- Define data structures
- JSON serialization
- Data validation

Example:
```dart
class ServiceModel {
  final int id;
  final String name;
  final List<ActionModel> actions;
  
  factory ServiceModel.fromJson(Map<String, dynamic> json) {
    return ServiceModel(
      id: json['id'],
      name: json['name'],
      actions: (json['actions'] as List)
          .map((a) => ActionModel.fromJson(a))
          .toList(),
    );
  }
}
```

---

## Data Flow

### 1. User Authentication Flow
┌─────────────┐
│   User      │
└──────┬──────┘
       │ 1. Enter credentials
       ▼
┌─────────────────────┐
│   LoginPage         │
│  (Presentation)     │
└──────┬──────────────┘
       │ 2. Call login()
       ▼
┌─────────────────────┐
│   AuthService       │
│  (Business Logic)   │
└──────┬──────────────┘
       │ 3. POST /auth/login
       ▼
┌─────────────────────┐
│   Backend API       │
│  (External)         │
└──────┬──────────────┘
       │ 4. Return token
       ▼
┌─────────────────────┐
│  SharedPreferences  │
│  (Local Storage)    │
└─────────────────────┘
```

### 2. Create AREA Flow

```
1. User selects Action Service
   ↓
2. Fetch available actions
   ↓
3. User selects Action
   ↓
4. Show parameter form (if needed)
   ↓
5. User fills parameters
   ↓
6. User selects Reaction Service
   ↓
7. Fetch available reactions
   ↓
8. User selects Reaction
   ↓
9. Show parameter form (if needed)
   ↓
10. User fills parameters
   ↓
11. Call CreateAreaService.createUserArea()
   ↓
12. POST /user/areas to backend
   ↓
13. Navigate to success screen
```

### 3. OAuth Connection Flow

```
┌─────────────┐
│   User      │
└──────┬──────┘
       │ 1. Click "Connect Google"
       ▼
┌─────────────────────┐
│  MyServicesPage     │
└──────┬──────────────┘
       │ 2. getAuthUrl('google')
       ▼
┌─────────────────────┐
│   OAuthService      │
└──────┬──────────────┘
       │ 3. GET /google/auth
       ▼
┌─────────────────────┐
│   Backend API       │
└──────┬──────────────┘
       │ 4. Return OAuth URL
       ▼
┌─────────────────────┐
│   Browser           │
│  (url_launcher)     │
└──────┬──────────────┘
       │ 5. User authenticates
       ▼
┌─────────────────────┐
│  OAuth Provider     │
│  (Google/Discord)   │
└──────┬──────────────┘
       │ 6. Redirect: area://oauth/callback
       ▼
┌─────────────────────┐
│ OAuthDeepLinkHandler│
└──────┬──────────────┘
       │ 7. Parse callback
       ▼
┌─────────────────────┐
│  Backend API        │
│  (Token exchange)   │
└──────┬──────────────┘
       │ 8. Connection saved
       ▼
┌─────────────────────┐
│  UI Updates         │
└─────────────────────┘
```

---

## Key Components

### 1. API Configuration (`lib/config/api_config.dart`)

```dart
class ApiConfig {
  static String baseUrl = 'https://your-backend.ngrok-free.dev';
  
  static Dio createDio() {
    final dio = Dio(BaseOptions(
      baseUrl: baseUrl,
      connectTimeout: Duration(seconds: 30),
      receiveTimeout: Duration(seconds: 30),
    ));
    
    // Add interceptors for auth, logging, etc.
    return dio;
  }
}
```

### 2. Service Classes

#### AuthService

```dart
class AuthService {
  static Future<AuthResult> login(String email, String password) async {
    final response = await dio.post('/auth/login', data: {
      'email': email,
      'password': password,
    });
    
    return AuthResult.fromJson(response.data);
  }
  
  static Future<void> saveToken(String token) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('auth_token', token);
  }
  
  static Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('auth_token');
  }
}
```

#### AreaService

```dart
class AreaService {
  static Future<List<ServiceModel>> getAllServices() async {
    final response = await dio.get('/services');
    return (response.data as List)
        .map((json) => ServiceModel.fromJson(json))
        .toList();
  }
  
  static Future<List<ActionModel>> getServiceActions(int serviceId) async {
    final response = await dio.get('/services/$serviceId/actions');
    return (response.data as List)
        .map((json) => ActionModel.fromJson(json))
        .toList();
  }
}
```

### 3. Models

#### ServiceModel

```dart
class ServiceModel {
  final int id;
  final String name;
  final String displayName;
  final bool requiresOAuth;
  final List<ActionModel> actions;
  final List<ReactionModel> reactions;
  
  ServiceModel({
    required this.id,
    required this.name,
    required this.displayName,
    required this.requiresOAuth,
    required this.actions,
    required this.reactions,
  });
  
  factory ServiceModel.fromJson(Map<String, dynamic> json) {
    return ServiceModel(
      id: json['id'] as int,
      name: json['name'] as String,
      displayName: json['displayName'] as String,
      requiresOAuth: json['requiresOAuth'] as bool? ?? false,
      actions: (json['actions'] as List? ?? [])
          .map((a) => ActionModel.fromJson(a))
          .toList(),
      reactions: (json['reactions'] as List? ?? [])
          .map((r) => ReactionModel.fromJson(r))
          .toList(),
    );
  }
}
```

### 4. Widgets

#### ParameterForm Widget

Dynamic form that adapts to backend parameter definitions:

```dart
class ParameterForm extends StatefulWidget {
  final List<ParameterModel> parameters;
  final Map<String, dynamic> initialValues;
  final Function(Map<String, dynamic>) onSave;
  
  @override
  Widget build(BuildContext context) {
    return Form(
      child: Column(
        children: parameters.map((param) {
          switch (param.type) {
            case 'string':
              return TextFormField(...);
            case 'number':
              return TextFormField(keyboardType: TextInputType.number);
            case 'boolean':
              return SwitchListTile(...);
            case 'select':
              return DropdownButton(...);
            default:
              return TextFormField(...);
          }
        }).toList(),
      ),
    );
  }
}
```

---

## Sequence Diagrams

### User Registration

```
User          LoginPage       AuthService      Backend API    SharedPreferences
 |               |                |                |                 |
 |--register---->|                |                |                 |
 |               |--register()--->|                |                 |
 |               |                |--POST /register-->                |
 |               |                |                |                 |
 |               |                |<--{token, user}-|                 |
 |               |<--AuthResult---|                |                 |
 |               |                |                |                 |
 |               |--saveToken()---------------->  |                 |
 |               |                |                |--setString()-->|
 |               |                |                |                 |
 |<--Navigate to Home-------------|                |                 |
```

### Create AREA

```
User      CreateScreen    AreaService    CreateAreaService    Backend API
 |            |               |                |                  |
 |--select--->|               |                |                  |
 | service    |               |                |                  |
 |            |--getActions()->|                |                  |
 |            |               |--GET /services/:id/actions------->|
 |            |               |<--------[actions]-----------------|
 |            |<--[actions]---|                |                  |
 |            |               |                |                  |
 |--select--->|               |                |                  |
 | action     |               |                |                  |
 |            |--show parameter form           |                  |
 |            |               |                |                  |
 |--fill----->|               |                |                  |
 | params     |               |                |                  |
 |            |               |                |                  |
 |--select--->|               |                |                  |
 | reaction   |--getReactions>|                |                  |
 |            |               |--GET /services/:id/reactions----->|
 |            |               |<-------[reactions]----------------|
 |            |<-[reactions]--|                |                  |
 |            |               |                |                  |
 |--fill----->|               |                |                  |
 | params     |               |                |                  |
 |            |               |                |                  |
 |--create--->|               |                |                  |
 |            |--createUserArea()------------->|                  |
 |            |               |                |--POST /user/areas->
 |            |               |                |<----{success}----|
 |            |<--success-----|                |                  |
 |<--Navigate to MyApplets----|                |                  |
```

### OAuth Connection

```
User    MyServicesPage   OAuthService   Browser   OAuth Provider   Backend
 |           |               |             |            |              |
 |--click--->|               |             |            |              |
 |"Connect"  |               |             |            |              |
 |           |--getAuthUrl()->|            |            |              |
 |           |               |--GET /:service/auth-------------------->|
 |           |               |<--------{authUrl}----------------------|
 |           |<--{url}-------|            |            |              |
 |           |               |             |            |              |
 |           |--launchUrl()--------------->|            |              |
 |           |               |             |--redirect->|              |
 |           |               |             |            |              |
 |<-----User authenticates on provider---->|            |              |
 |           |               |             |            |              |
 |           |               |             |<--callback with code------|
 |           |               |             |            |              |
 |           |<--Deep link: area://oauth/callback?code=xxx------------|
 |           |               |             |            |              |
 | OAuthDeepLinkHandler parses callback                |              |
 |           |               |             |            |              |
 |           |--Notify backend of success----------------------->     |
 |           |               |             |            |--save token->|
 |           |<--Connection confirmed-----------------------------|    |
 |<--UI updates with "Connected" status---|            |              |
```

---

## Class Diagrams

### Core Models

```
┌──────────────────────┐
│   ServiceModel       │
├──────────────────────┤
│ + id: int            │
│ + name: String       │
│ + displayName: String│
│ + requiresOAuth: bool│
│ + actions: List      │
│ + reactions: List    │
├──────────────────────┤
│ + fromJson()         │
│ + toJson()           │
└──────────────────────┘
         │
         ├──has many──┐
         │            │
         ▼            ▼
┌──────────────┐  ┌──────────────┐
│ ActionModel  │  │ReactionModel │
├──────────────┤  ├──────────────┤
│+ id: int     │  │+ id: int     │
│+ name: String│  │+ name: String│
│+ displayName │  │+ displayName │
│+ description │  │+ description │
│+ parameters  │  │+ parameters  │
├──────────────┤  ├──────────────┤
│+ fromJson()  │  │+ fromJson()  │
└──────────────┘  └──────────────┘
         │              │
         └──has many────┘
                │
                ▼
       ┌────────────────┐
       │ ParameterModel │
       ├────────────────┤
       │+ name: String  │
       │+ type: String  │
       │+ required: bool│
       │+ options: List │
       ├────────────────┤
       │+ fromJson()    │
       └────────────────┘
```

### Service Layer

```
┌───────────────────┐
│   AuthService     │
├───────────────────┤
│+ login()          │
│+ register()       │
│+ logout()         │
│+ saveToken()      │
│+ getToken()       │
└───────────────────┘

┌───────────────────┐
│   AreaService     │
├───────────────────┤
│+ getAllServices() │
│+ getActions()     │
│+ getReactions()   │
│+ getUserAreas()   │
└───────────────────┘

┌──────────────────────┐
│ CreateAreaService    │
├──────────────────────┤
│+ createUserArea()    │
│+ validateParameters()│
└──────────────────────┘

┌───────────────────┐
│   OAuthService    │
├───────────────────┤
│+ getAuthUrl()     │
│+ handleCallback() │
└───────────────────┘
```

---

## State Management

### Authentication State

```dart
class AuthStateManager extends ChangeNotifier {
  bool _isAuthenticated = false;
  String? _token;
  
  bool get isAuthenticated => _isAuthenticated;
  
  Future<void> login(String email, String password) async {
    final result = await AuthService.login(email, password);
    _token = result.token;
    _isAuthenticated = true;
    notifyListeners(); // Update all listeners
  }
  
  Future<void> logout() async {
    await AuthService.logout();
    _token = null;
    _isAuthenticated = false;
    notifyListeners();
  }
}
```

Usage in widgets:
```dart
class HomePage extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Consumer<AuthStateManager>(
      builder: (context, authManager, child) {
        if (!authManager.isAuthenticated) {
          return LoginPage();
        }
        return MainApp();
      },
    );
  }
}
```

---

## Network Architecture

### HTTP Client Setup

```dart
class DioClient {
  static Dio create() {
    final dio = Dio(BaseOptions(
      baseUrl: ApiConfig.baseUrl,
      connectTimeout: Duration(seconds: 30),
      receiveTimeout: Duration(seconds: 30),
    ));
    
    // Add interceptors
    dio.interceptors.add(AuthInterceptor());
    dio.interceptors.add(LoggerInterceptor());
    dio.interceptors.add(ErrorInterceptor());
    
    return dio;
  }
}
```

### Request Interceptor (Add Auth Token)

```dart
class AuthInterceptor extends Interceptor {
  @override
  void onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    final token = await AuthService.getToken();
    if (token != null) {
      options.headers['Authorization'] = 'Bearer $token';
    }
    handler.next(options);
  }
}
```

### Error Interceptor

```dart
class ErrorInterceptor extends Interceptor {
  @override
  void onError(DioException err, ErrorInterceptorHandler handler) {
    if (err.response?.statusCode == 401) {
      // Redirect to login
      AuthService.logout();
    }
    handler.next(err);
  }
}
```

---

## Security Considerations

1. **Token Storage**: Tokens stored in `shared_preferences` (secure on iOS/Android)
2. **HTTPS Only**: All production API calls use HTTPS
3. **No Hardcoded Secrets**: OAuth secrets on backend only
4. **Token Expiration**: Backend handles token refresh
5. **Deep Link Validation**: OAuth callbacks validated

---

## Performance Optimizations

1. **Lazy Loading**: Services fetched on-demand
2. **Caching**: SharedPreferences for user data
3. **Debouncing**: Search inputs debounced
4. **Image Optimization**: SVG icons, no large images
5. **Minimal Rebuilds**: Stateless widgets preferred

---

## Future Enhancements

- Offline mode with local database (SQLite)
- Push notifications for area triggers
- Widget customization
- Dark mode support
- Localization (i18n)
- Analytics integration

Last Updated: November 2025
