import 'package:dio/dio.dart';
import '../models/service.dart';
import '../models/api_models.dart';
import 'http_client_factory.dart';

class AreaService {
  static final _dioClient = DioClient();

  static Future<List<ServiceWithDetails>> getAllServicesWithDetails() async {
    try {
      final dio = _dioClient.getDio();
      final response = await dio.get('/services').timeout(
        const Duration(seconds: 10),
      );

      if (response.statusCode == 200) {
        final List<dynamic> data = response.data;
        return data
            .map((json) => ServiceWithDetails.fromJson(json as Map<String, dynamic>))
            .toList();
      } else {
        throw DioException(
          requestOptions: response.requestOptions,
          response: response,
          message: 'Échec du chargement des services: ${response.statusCode}',
        );
      }
    } on DioException catch (e) {
      if (e.response != null) {
      }
      rethrow;
    } catch (e) {
      rethrow;
    }
  }

  static Future<List<Service>> getAvailableServices() async {
    try {
      final servicesWithDetails = await getAllServicesWithDetails();
      
      return servicesWithDetails.map((serviceData) {
        final serviceId = serviceData.name.toLowerCase();

        Service? predefinedService = ServiceConstants.getById(serviceId);

        if (predefinedService != null) {
          return predefinedService;
        }

        return Service(
          id: serviceId,
          name: serviceData.name,
          iconPath: 'lib/assets/logo/$serviceId.png',
          color: serviceData.getColor(),
          description: 'Service ${serviceData.name}',
        );
      }).toList();
    } catch (e) {
      return ServiceConstants.allServices;
    }
  }

  static Future<Map<String, dynamic>> getCurrentUser() async {
    try {
      final dio = _dioClient.getDio();
      final response = await dio.get('/user/me').timeout(
        const Duration(seconds: 10),
      );

      if (response.statusCode == 200) {
        return response.data as Map<String, dynamic>;
      } else {
        throw DioException(
          requestOptions: response.requestOptions,
          response: response,
          message: 'Échec de la récupération de l\'utilisateur: ${response.statusCode}',
        );
      }
    } on DioException catch (e) {
      if (e.response != null) {
      }
      rethrow;
    }
  }

  Future<List<String>> getConnectedServiceIds() async {
    try {
      final user = await getCurrentUser();
      final List<dynamic> services = user['service'] ?? [];
      return services.map((s) => s['serviceId'].toString()).toList();
    } catch (e) {
      return [];
    }
  }

  static Future<List<Area>> getAllAreas() async {
    try {
      final dio = _dioClient.getDio();
      final response = await dio.get('/areas').timeout(
        const Duration(seconds: 10),
      );

      if (response.statusCode == 200) {
        final List<dynamic> data = response.data;
        return data
            .map((json) => Area.fromJson(json as Map<String, dynamic>))
            .toList();
      } else {
        throw DioException(
          requestOptions: response.requestOptions,
          response: response,
          message: 'Échec du chargement des areas: ${response.statusCode}',
        );
      }
    } on DioException catch (e) {
      if (e.response != null) {
      }
      rethrow;
    } catch (e) {
      rethrow;
    }
  }

  static Future<List<String>> getConnectedOAuthProviders() async {
    try {
      final user = await getCurrentUser();
      final List<dynamic> oauth = user['oauth'] ?? [];
      final List<dynamic> service = user['service'] ?? [];

      final oauthProviders = oauth
          .map((o) => (o['name'] ?? '').toString().toLowerCase())
          .where((name) => name.isNotEmpty)
          .toList();

      final serviceProviders = service
          .map((s) => (s['provider'] ?? '').toString().toLowerCase())
          .where((name) => name.isNotEmpty)
          .toList();

      return {...oauthProviders, ...serviceProviders}.toList();
    } catch (e) {
      return [];
    }
  }

  static Future<List<dynamic>> getUserAreas() async {
    try {
      final dio = _dioClient.getDio();
      final response = await dio.get('/user/areas').timeout(
        const Duration(seconds: 10),
      );

      if (response.statusCode == 200) {
        final List<dynamic> data = response.data;
        return data.cast<Map<String, dynamic>>();
      } else {
        throw DioException(
          requestOptions: response.requestOptions,
          response: response,
          message: 'Échec du chargement des areas: ${response.statusCode}',
        );
      }
    } on DioException catch (e) {
      if (e.response != null) {
      }
      return [];
    } catch (e) {
      return [];
    }
  }

  Future<List<dynamic>> getAreas() async {
    return await getUserAreas();
  }

  static Future<Map<String, dynamic>> createUserArea(Map<String, dynamic> areaData) async {
    try {
      final dio = _dioClient.getDio();
      final response = await dio.post(
        '/user/areas',
        data: areaData,
      ).timeout(const Duration(seconds: 15));

      if (response.statusCode == 200 || response.statusCode == 201) {
        return response.data as Map<String, dynamic>;
      } else {
        throw DioException(
          requestOptions: response.requestOptions,
          response: response,
          message: 'Échec de la création de l\'area: ${response.statusCode}',
        );
      }
    } on DioException catch (e) {
      if (e.response != null) {
      }
      throw Exception('Erreur lors de la création de l\'area: ${e.message}');
    } catch (e) {
      throw Exception('Erreur lors de la création de l\'area: $e');
    }
  }

  Future<Map<String, dynamic>> createArea(Map<String, dynamic> areaData) async {
    return await createUserArea(areaData);
  }

  static Future<Map<String, dynamic>> updateUserArea(int areaId, Map<String, dynamic> updates) async {
    try {
      final dio = _dioClient.getDio();
      final response = await dio.patch(
        '/user/areas/$areaId',
        data: updates,
      ).timeout(const Duration(seconds: 15));

      if (response.statusCode == 200) {
        return response.data as Map<String, dynamic>;
      } else {
        throw DioException(
          requestOptions: response.requestOptions,
          response: response,
          message: 'Échec de la mise à jour de l\'area: ${response.statusCode}',
        );
      }
    } on DioException catch (e) {
      if (e.response != null) {
      }
      throw Exception('Erreur lors de la mise à jour de l\'area: ${e.message}');
    } catch (e) {
      throw Exception('Erreur lors de la mise à jour de l\'area: $e');
    }
  }

  static Future<void> deleteUserArea(int areaId) async {
    try {
      final dio = _dioClient.getDio();
      final response = await dio.delete('/user/areas/$areaId').timeout(
        const Duration(seconds: 10),
      );

      if (response.statusCode != 200 && response.statusCode != 204) {
        throw DioException(
          requestOptions: response.requestOptions,
          response: response,
          message: 'Échec de la suppression de l\'area: ${response.statusCode}',
        );
      }
    } on DioException catch (e) {
      if (e.response != null) {
      }
      throw Exception('Erreur lors de la suppression de l\'area: ${e.message}');
    } catch (e) {
      throw Exception('Erreur lors de la suppression de l\'area: $e');
    }
  }

  Future<void> deleteArea(int areaId) async {
    await deleteUserArea(areaId);
  }

  static Future<List<ActionModel>> getAllActions() async {
    try {
      final dio = _dioClient.getDio();
      final response = await dio.get('/actions').timeout(
        const Duration(seconds: 10),
      );

      if (response.statusCode == 200) {
        final List<dynamic> data = response.data;
        return data
            .map((json) => ActionModel.fromJson(json as Map<String, dynamic>))
            .toList();
      } else {
        return [];
      }
    } on DioException catch (e) {
      return [];
    } catch (e) {
      return [];
    }
  }
  static Future<List<ReactionModel>> getAllReactions() async {
    try {
      final dio = _dioClient.getDio();
      final response = await dio.get('/reactions').timeout(
        const Duration(seconds: 10),
      );

      if (response.statusCode == 200) {
        final List<dynamic> data = response.data;
        return data
            .map((json) => ReactionModel.fromJson(json as Map<String, dynamic>))
            .toList();
      } else {
        return [];
      }
    } on DioException catch (e) {
      return [];
    } catch (e) {
      return [];
    }
  }

  static Future<List<ActionModel>> getServiceActions(int serviceId) async {
    try {
      final dio = _dioClient.getDio();
      final response = await dio.get('/services/$serviceId/actions').timeout(
        const Duration(seconds: 10),
      );

      if (response.statusCode == 200) {
        final List<dynamic> data = response.data;
        return data
            .map((json) => ActionModel.fromJson(json as Map<String, dynamic>))
            .toList();
      } else {
        return [];
      }
    } on DioException catch (e) {
      return [];
    } catch (e) {
      return [];
    }
  }

  static Future<List<ReactionModel>> getServiceReactions(int serviceId) async {
    try {
      final dio = _dioClient.getDio();
      final response = await dio.get('/services/$serviceId/reactions').timeout(
        const Duration(seconds: 10),
      );

      if (response.statusCode == 200) {
        final List<dynamic> data = response.data;
        return data
            .map((json) => ReactionModel.fromJson(json as Map<String, dynamic>))
            .toList();
      } else {
        return [];
      }
    } on DioException catch (e) {
      return [];
    } catch (e) {
      return [];
    }
  }
}
