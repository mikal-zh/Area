import 'package:flutter/material.dart';
import 'package:flutter/cupertino.dart';
import 'package:mobile_area/config/app_theme.dart';
import 'package:mobile_area/widgets/app_text_field.dart';
import 'package:mobile_area/widgets/app_card.dart';
import 'package:mobile_area/widgets/app_button.dart';
import 'package:mobile_area/widgets/app_animations.dart';
import 'package:mobile_area/pages/pages/explore/service_details_screen.dart';
import 'package:mobile_area/service/area_service.dart';
import 'package:mobile_area/models/api_models.dart';

class ServicesListScreen extends StatefulWidget {
  const ServicesListScreen({super.key});

  @override
  State<ServicesListScreen> createState() => _ServicesListScreenState();
}

class _ServicesListScreenState extends State<ServicesListScreen> {
  final TextEditingController _searchController = TextEditingController();
  List<ServiceWithDetails> _filteredServices = [];
  List<ServiceWithDetails> _allServices = [];
  List<String> _connectedProviders = [];
  bool _isLoading = true;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _loadServices();
    _loadConnectedProviders();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _loadServices() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final services = await AreaService.getAllServicesWithDetails();
      setState(() {
        _allServices = services;
        _allServices.sort((a, b) => a.name.compareTo(b.name));
        _filteredServices = _allServices;
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _errorMessage = 'Impossible de charger les services';
        _isLoading = false;
      });
    }
  }

  Future<void> _loadConnectedProviders() async {
    try {
      final providers = await AreaService.getConnectedOAuthProviders();
      setState(() {
        _connectedProviders = providers;
      });
    } catch (e) {
    }
  }

  bool _isServiceConnected(String serviceName) {
    return _connectedProviders.contains(serviceName.toLowerCase());
  }

  void _filterServices(String query) {
    setState(() {
      if (query.isEmpty) {
        _filteredServices = _allServices;
      } else {
        _filteredServices = _allServices
            .where((service) =>
                service.name.toLowerCase().contains(query.toLowerCase()))
            .toList();
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Container(
          color: context.colors.background,
          padding: EdgeInsets.all(AppTheme.spacing16),
          child: AppSearchField(
            controller: _searchController,
            hint: "Rechercher des services...",
            onChanged: _filterServices,
            onClear: () {
              _searchController.clear();
              _filterServices('');
            },
          ),
        ),

        Expanded(
          child: _buildContent(),
        ),
      ],
    );
  }

  Widget _buildContent() {
    if (_isLoading) {
      return const AppLoadingState();
    }

    if (_errorMessage != null) {
      return AppErrorState(
        title: _errorMessage!,
        onRetry: _loadServices,
      );
    }

    if (_filteredServices.isEmpty) {
      return const AppEmptyState(
        icon: CupertinoIcons.search,
        title: "Aucun service trouv\u00e9",
      );
    }

    return GridView.builder(
      padding: EdgeInsets.all(AppTheme.spacing16),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        childAspectRatio: 0.85,
        crossAxisSpacing: 12,
        mainAxisSpacing: 12,
      ),
      itemCount: _filteredServices.length,
      itemBuilder: (context, index) {
        return SlideInAnimation(
          delay: Duration(milliseconds: 30 * index),
          child: _buildServiceCard(_filteredServices[index]),
        );
      },
    );
  }

  Widget _buildServiceCard(ServiceWithDetails service) {
    final color = service.getColor();
    final isConnected = _isServiceConnected(service.name);
    final logoPath = 'lib/assets/logo/${service.name.toLowerCase()}.png';

    return PressAnimation(
      onTap: () {
        Navigator.of(context).push(
          MaterialPageRoute(
            builder: (context) => ServiceDetailsScreen(
              serviceName: service.name,
              serviceColor: color,
              isConnected: isConnected,
              onConnectionChanged: () {
                _loadConnectedProviders();
              },
            ),
          ),
        );
      },
      child: Stack(
        children: [
          AppCard(
            hasBorder: isConnected,
            padding: EdgeInsets.all(AppTheme.spacing16),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                Container(
                  width: 64,
                  height: 64,
                  decoration: BoxDecoration(
                    color: color.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(AppTheme.radiusL),
                  ),
                  child: Center(
                    child: Image.asset(
                      logoPath,
                      width: 36,
                      height: 36,
                      fit: BoxFit.contain,
                      errorBuilder: (context, error, stackTrace) {
                        return Icon(
                          Icons.apps,
                          color: context.colors.primary,
                          size: 32,
                        );
                      },
                    ),
                  ),
                ),
                SizedBox(height: AppTheme.spacing12),
                Text(
                  service.name,
                  style: context.textStyles.bodyMedium.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                  textAlign: TextAlign.center,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                SizedBox(height: AppTheme.spacing4),
                Text(
                  '${service.actions.length} actions\n${service.reactions.length} réactions',
                  style: context.textStyles.labelSmall.copyWith(
                    color: context.colors.textSecondary,
                    height: 1.3,
                  ),
                  textAlign: TextAlign.center,
                  maxLines: 2,
                ),
              ],
            ),
          ),
          if (isConnected)
            Positioned(
              top: 8,
              right: 8,
              child: Container(
                padding: EdgeInsets.symmetric(
                  horizontal: AppTheme.spacing8,
                  vertical: AppTheme.spacing4,
                ),
                decoration: BoxDecoration(
                  color: color,
                  borderRadius: BorderRadius.circular(AppTheme.radiusL),
                ),
                child: const Text(
                  '✓',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
