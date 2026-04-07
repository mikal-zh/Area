import 'package:flutter/material.dart';

class ParameterModel {
  final String name;
  final String type;
  final bool required;
  final dynamic defaultValue;
  final List<String>? options;

  ParameterModel({
    required this.name,
    required this.type,
    required this.required,
    this.defaultValue,
    this.options,
  });

  factory ParameterModel.fromJson(Map<String, dynamic> json) {
    return ParameterModel(
      name: json['name'] as String,
      type: json['type'] as String,
      required: json['required'] as bool? ?? false,
      defaultValue: json['default'],
      options: json['options'] != null
          ? (json['options'] as List).map((e) => e.toString()).toList()
          : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'name': name,
      'type': type,
      'required': required,
      'default': defaultValue,
      'options': options,
    };
  }
}

class ActionModel {
  final int id;
  final String name;
  final String displayName;
  final String description;
  final String serviceName;
  final List<String> scope;
  final List<ParameterModel> parameters;

  ActionModel({
    required this.id,
    required this.name,
    required this.displayName,
    required this.description,
    required this.serviceName,
    required this.scope,
    required this.parameters,
  });

  factory ActionModel.fromJson(Map<String, dynamic> json) {
    return ActionModel(
      id: json['id'] as int,
      name: json['name'] as String,
      displayName: json['displayName'] as String,
      description: json['description'] as String,
      serviceName: json['serviceName'] as String,
      scope: (json['scope'] as List?)?.map((e) => e.toString()).toList() ?? [],
      parameters: (json['parameters'] as List?)
              ?.map((e) => ParameterModel.fromJson(e as Map<String, dynamic>))
              .toList() ??
          [],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'displayName': displayName,
      'description': description,
      'serviceName': serviceName,
      'scope': scope,
      'parameters': parameters.map((e) => e.toJson()).toList(),
    };
  }
}

class ReactionModel {
  final int id;
  final String name;
  final String displayName;
  final String description;
  final String serviceName;
  final List<String> scope;
  final List<ParameterModel> parameters;

  ReactionModel({
    required this.id,
    required this.name,
    required this.displayName,
    required this.description,
    required this.serviceName,
    required this.scope,
    required this.parameters,
  });

  factory ReactionModel.fromJson(Map<String, dynamic> json) {
    return ReactionModel(
      id: json['id'] as int,
      name: json['name'] as String,
      displayName: json['displayName'] as String,
      description: json['description'] as String,
      serviceName: json['serviceName'] as String,
      scope: (json['scope'] as List?)?.map((e) => e.toString()).toList() ?? [],
      parameters: (json['parameters'] as List?)
              ?.map((e) => ParameterModel.fromJson(e as Map<String, dynamic>))
              .toList() ??
          [],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'displayName': displayName,
      'description': description,
      'serviceName': serviceName,
      'scope': scope,
      'parameters': parameters.map((e) => e.toJson()).toList(),
    };
  }
}

class ServiceWithDetails {
  final int id;
  final String name;
  final String? icon;
  final String? color;
  final List<ActionModel> actions;
  final List<ReactionModel> reactions;

  ServiceWithDetails({
    required this.id,
    required this.name,
    this.icon,
    this.color,
    required this.actions,
    required this.reactions,
  });

  factory ServiceWithDetails.fromJson(Map<String, dynamic> json) {
    return ServiceWithDetails(
      id: json['id'] as int,
      name: json['name'] as String,
      icon: json['icon'] as String?,
      color: json['color'] as String?,
      actions: (json['action'] as List?)
              ?.map((e) => ActionModel.fromJson(e as Map<String, dynamic>))
              .toList() ??
          [],
      reactions: (json['reaction'] as List?)
              ?.map((e) => ReactionModel.fromJson(e as Map<String, dynamic>))
              .toList() ??
          [],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'icon': icon,
      'color': color,
      'action': actions.map((e) => e.toJson()).toList(),
      'reaction': reactions.map((e) => e.toJson()).toList(),
    };
  }

  Color getColor() {
    if (color == null || color!.isEmpty) {
      return Colors.grey;
    }

    try {
      String colorStr = color!.replaceAll('#', '');
      if (colorStr.length == 6) {
        colorStr = 'FF$colorStr';
      }
      return Color(int.parse(colorStr, radix: 16));
    } catch (e) {
      return Colors.grey;
    }
  }
}

class Area {
  final int id;
  final ActionModel action;
  final ReactionModel reaction;
  final int nbUsers;

  Area({
    required this.id,
    required this.action,
    required this.reaction,
    required this.nbUsers,
  });

  factory Area.fromJson(Map<String, dynamic> json) {
    return Area(
      id: json['id'] as int,
      action: ActionModel.fromJson(json['action'] as Map<String, dynamic>),
      reaction:
          ReactionModel.fromJson(json['reaction'] as Map<String, dynamic>),
      nbUsers: json['nb_users'] as int? ?? 0,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'action': action.toJson(),
      'reaction': reaction.toJson(),
      'nb_users': nbUsers,
    };
  }

  String get title => '${action.displayName} → ${reaction.displayName}';
  String get description =>
      '${action.description} puis ${reaction.description}';
}
