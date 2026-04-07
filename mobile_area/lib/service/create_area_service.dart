import 'package:mobile_area/pages/pages/create/create_area_models.dart';
import 'package:mobile_area/service/area_service.dart';
import 'package:mobile_area/models/api_models.dart' as api;

class CreateAreaService {
  final AreaService areaService = AreaService();

  Future<List<api.ActionModel>> getActionsForService(int serviceId) async {
    try {
      final actions = await AreaService.getServiceActions(serviceId);
      return actions;
    } catch (e) {
      return [];
    }
  }

  Future<List<api.ReactionModel>> getReactionsForService(int serviceId) async {
    try {
      final reactions = await AreaService.getServiceReactions(serviceId);
      return reactions;
    } catch (e) {
      return [];
    }
  }

  Future<bool> isServiceConnected(String serviceId) async {
    try {
      final connectedServices = await areaService.getConnectedServiceIds();
      return connectedServices.contains(serviceId.toLowerCase());
    } catch (e) {
      return false;
    }
  }

  Future<Map<String, dynamic>> createArea({
    required SelectedTrigger trigger,
    required List<SelectedReaction> reactions,
    String? name,
    String? description,
  }) async {
    try {
      final actionConfig = <String, dynamic>{};
      for (var param in trigger.parameters.entries) {
        actionConfig[param.key] = param.value;
      }

      // Build reactions array
      final reactionsData = reactions.map((reaction) {
        final reactionConfig = <String, dynamic>{};
        for (var param in reaction.parameters.entries) {
          reactionConfig[param.key] = param.value;
        }
        return {
          'reactionId': reaction.reactionDatabaseId,
          'reactionConfig': reactionConfig,
        };
      }).toList();

      // Build name from action and reactions
      final reactionNames = reactions.map((r) => r.reactionName).join(' + ');

      final areaData = {
        'name': name ?? '${trigger.actionName} → $reactionNames',
        'description': description ?? 'Area created from mobile app',
        'actionId': trigger.actionDatabaseId,
        'actionConfig': actionConfig,
        'reactions': reactionsData,
      };

      final result = await AreaService.createUserArea(areaData);

      return result;
    } catch (e) {
      throw Exception('Error creating area: $e');
    }
  }
}
