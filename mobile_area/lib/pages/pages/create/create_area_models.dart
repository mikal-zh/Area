import '../../../models/api_models.dart';

class SimpleActionModel {
  final String id;
  final String name;
  final String description;

  SimpleActionModel({
    required this.id,
    required this.name,
    required this.description,
  });

  factory SimpleActionModel.fromJson(Map<String, dynamic> json) {
    return SimpleActionModel(
      id: json['id'] ?? '',
      name: json['name'] ?? '',
      description: json['description'] ?? '',
    );
  }
}

class SimpleReactionModel {
  final String id;
  final String name;
  final String description;

  SimpleReactionModel({
    required this.id,
    required this.name,
    required this.description,
  });

  factory SimpleReactionModel.fromJson(Map<String, dynamic> json) {
    return SimpleReactionModel(
      id: json['id'] ?? '',
      name: json['name'] ?? '',
      description: json['description'] ?? '',
    );
  }
}

class SelectedTrigger {
  final String serviceId;
  final String serviceName;
  final int actionDatabaseId; // Database ID from Action table
  final String actionId; // Action name (kept for compatibility)
  final String actionName;
  final String iconPath;
  final Map<String, dynamic> parameters;
  final List<ParameterModel> parameterDefinitions;

  SelectedTrigger({
    required this.serviceId,
    required this.serviceName,
    required this.actionDatabaseId,
    required this.actionId,
    required this.actionName,
    required this.iconPath,
    this.parameters = const {},
    this.parameterDefinitions = const [],
  });
}

class SelectedReaction {
  final String serviceId;
  final String serviceName;
  final int reactionDatabaseId; // Database ID from Reaction table
  final String reactionId; // Reaction name (kept for compatibility)
  final String reactionName;
  final String iconPath;
  final Map<String, dynamic> parameters;
  final List<ParameterModel> parameterDefinitions;

  SelectedReaction({
    required this.serviceId,
    required this.serviceName,
    required this.reactionDatabaseId,
    required this.reactionId,
    required this.reactionName,
    required this.iconPath,
    this.parameters = const {},
    this.parameterDefinitions = const [],
  });
}
