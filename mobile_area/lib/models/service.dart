import 'package:flutter/material.dart';

class Service {
  final String id;
  final String name;
  final String iconPath;
  final Color color;
  final bool isConnected;
  final String? description;

  const Service({
    required this.id,
    required this.name,
    required this.iconPath,
    required this.color,
    this.isConnected = false,
    this.description,
  });

  Service copyWith({
    String? id,
    String? name,
    String? iconPath,
    Color? color,
    bool? isConnected,
    String? description,
  }) {
    return Service(
      id: id ?? this.id,
      name: name ?? this.name,
      iconPath: iconPath ?? this.iconPath,
      color: color ?? this.color,
      isConnected: isConnected ?? this.isConnected,
      description: description ?? this.description,
    );
  }

  factory Service.fromJson(Map<String, dynamic> json) {
    return Service(
      id: json['id'] as String,
      name: json['name'] as String,
      iconPath: json['iconPath'] as String? ?? 'lib/assets/logo/default.png',
      color: _parseColor(json['color']),
      isConnected: json['isConnected'] as bool? ?? false,
      description: json['description'] as String?,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'iconPath': iconPath,
      'color': '#${color.value.toRadixString(16).padLeft(8, '0')}',
      'isConnected': isConnected,
      'description': description,
    };
  }

  static Color _parseColor(dynamic colorValue) {
    if (colorValue is int) {
      return Color(colorValue);
    }

    if (colorValue is String) {
      String color = colorValue.replaceAll('#', '');
      if (color.length == 6) {
        color = 'FF$color';
      }
      return Color(int.parse(color, radix: 16));
    }

    return Colors.grey;
  }

  @override
  String toString() {
    return 'Service{id: $id, name: $name, isConnected: $isConnected}';
  }

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is Service && runtimeType == other.runtimeType && id == other.id;

  @override
  int get hashCode => id.hashCode;
}

class ServiceConstants {
  static const Service google = Service(
    id: 'google',
    name: 'Google',
    iconPath: 'lib/assets/logo/google.png',
    color: Color(0xFFDB4437),
    description: 'Connect with Google services',
  );

  static const Service github = Service(
    id: 'github',
    name: 'GitHub',
    iconPath: 'lib/assets/logo/github.png',
    color: Color(0xFF24292E),
    description: 'Connect with GitHub',
  );

  static const Service discord = Service(
    id: 'discord',
    name: 'Discord',
    iconPath: 'lib/assets/logo/discord.png',
    color: Color(0xFF5865F2),
    description: 'Connect with Discord',
  );

  static const Service twitch = Service(
    id: 'twitch',
    name: 'Twitch',
    iconPath: 'lib/assets/logo/twitch.png',
    color: Color(0xFF9146FF),
    description: 'Connect with Twitch',
  );

  static const Service spotify = Service(
    id: 'spotify',
    name: 'Spotify',
    iconPath: 'lib/assets/logo/spotify.png',
    color: Color(0xFF1DB954),
    description: 'Connect with Spotify',
  );

  static const Service unsplash = Service(
    id: 'unsplash',
    name: 'Unsplash',
    iconPath: 'lib/assets/logo/unsplash.png',
    color: Color(0xFF000000),
    description: 'Connect with Unsplash',
  );

  static const Service strava = Service(
    id: 'strava',
    name: 'Strava',
    iconPath: 'lib/assets/logo/strava.png',
    color: Color(0xFFFC4C02),
    description: 'Connect with Strava',
  );

  static const Service linkedin = Service(
    id: 'linkedin',
    name: 'LinkedIn',
    iconPath: 'lib/assets/logo/linkedin.png',
    color: Color(0xFF0077B5),
    description: 'Connect with LinkedIn',
  );

  static const Service calendly = Service(
    id: 'calendly',
    name: 'Calendly',
    iconPath: 'lib/assets/logo/calendly.png',
    color: Color(0xFF006BFF),
    description: 'Connect with Calendly',
  );

  static const Service reddit = Service(
    id: 'reddit',
    name: 'Reddit',
    iconPath: 'lib/assets/logo/reddit.png',
    color: Color(0xFFFF4500),
    description: 'Connect with Reddit',
  );

  static const Service facebook = Service(
    id: 'facebook',
    name: 'Facebook',
    iconPath: 'lib/assets/logo/facebook.png',
    color: Color(0xFF007af8),
    description: 'Connect with Facebook',
  );

  static const Service twitter = Service(
    id: 'x',
    name: 'X (Twitter)',
    iconPath: 'lib/assets/logo/x.png',
    color: Color(0xFF000000),
    description: 'Connect with X',
  );

  static const List<Service> allServices = [
    google,
    github,
    discord,
    twitch,
    spotify,
    unsplash,
    strava,
    linkedin,
    calendly,
    reddit,
    facebook,
    twitter,
  ];

  static Service? getById(String id) {
    try {
      return allServices.firstWhere((s) => s.id.toLowerCase() == id.toLowerCase());
    } catch (e) {
      return null;
    }
  }
}
