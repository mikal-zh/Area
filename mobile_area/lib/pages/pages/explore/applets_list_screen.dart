import 'package:flutter/material.dart';
import 'package:flutter/cupertino.dart';
import 'package:mobile_area/config/app_theme.dart';
import 'package:mobile_area/widgets/app_text_field.dart';
import 'package:mobile_area/widgets/app_card.dart';
import 'package:mobile_area/widgets/app_button.dart';
import 'package:mobile_area/widgets/app_animations.dart';
import 'package:mobile_area/service/area_service.dart';
import 'package:mobile_area/models/api_models.dart';
import '../home/applet_details_screen.dart';
import 'package:mobile_area/pages/pages/home/home_screen.dart';

class AppletsListScreen extends StatefulWidget {
  const AppletsListScreen({super.key});

  @override
  State<AppletsListScreen> createState() => _AppletsListScreenState();
}

class _AppletsListScreenState extends State<AppletsListScreen> {
  final TextEditingController _searchController = TextEditingController();
  List<Area> _filteredAreas = [];
  List<Area> _allAreas = [];
  bool _isLoading = true;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _loadAreas();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _loadAreas() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final areas = await AreaService.getAllAreas();
      setState(() {
        _allAreas = areas;
        _allAreas.sort((a, b) => a.title.compareTo(b.title));
        _filteredAreas = _allAreas;
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _errorMessage = 'Impossible de charger les applets';
        _isLoading = false;
      });
    }
  }

  void _filterAreas(String query) {
    setState(() {
      if (query.isEmpty) {
        _filteredAreas = _allAreas;
      } else {
        _filteredAreas = _allAreas
            .where((area) =>
                area.title.toLowerCase().contains(query.toLowerCase()) ||
                area.description.toLowerCase().contains(query.toLowerCase()))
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
            hint: "Rechercher des applets...",
            onChanged: _filterAreas,
            onClear: () {
              _searchController.clear();
              _filterAreas('');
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
        onRetry: _loadAreas,
      );
    }

    if (_filteredAreas.isEmpty) {
      return const AppEmptyState(
        icon: CupertinoIcons.search,
        title: "Aucun applet trouv\u00e9",
      );
    }

    return ListView.builder(
      padding: EdgeInsets.symmetric(
        horizontal: AppTheme.spacing16,
        vertical: AppTheme.spacing12,
      ),
      itemCount: _filteredAreas.length,
      itemBuilder: (context, index) {
        final area = _filteredAreas[index];
        return SlideInAnimation(
          delay: Duration(milliseconds: 30 * index),
          child: Padding(
            padding: EdgeInsets.only(bottom: AppTheme.spacing12),
            child: _buildAreaCard(context, area),
          ),
        );
      },
    );
  }

  String _getIconPathForService(String serviceName) {
    final name = serviceName.toLowerCase();
    return 'lib/assets/logo/$name.png';
  }

  Widget _buildAreaCard(BuildContext context, Area area) {
    final applet = Applet(
      title: area.title,
      description: area.description,
      iconIfPath: _getIconPathForService(area.action.serviceName),
      iconThenPath: _getIconPathForService(area.reaction.serviceName),
      serviceIfName: area.action.serviceName,
      serviceThenName: area.reaction.serviceName,
      ifDescription: area.action.displayName,
      thenDescription: area.reaction.displayName,
    );

    return GestureDetector(
      onTap: () {
        showDialog(
          context: context,
          builder: (context) => AppletDetailsScreen(applet: applet),
          barrierDismissible: true,
        );
      },
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.06),
              blurRadius: 8,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                applet.title,
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                  color: Colors.black87,
                ),
              ),
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: _buildFlowPart(
                      label: "SI",
                      serviceName: applet.serviceIfName,
                      description: applet.ifDescription ?? '',
                      iconPath: applet.iconIfPath,
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 8),
                    child: Icon(
                      CupertinoIcons.arrow_right,
                      color: Colors.grey[400],
                      size: 20,
                    ),
                  ),
                  Expanded(
                    child: _buildFlowPart(
                      label: "ALORS",
                      serviceName: applet.serviceThenName,
                      description: applet.thenDescription ?? '',
                      iconPath: applet.iconThenPath,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  Text(
                    "Voir les détails",
                    style: TextStyle(
                      fontSize: 12,
                      color: AppTheme.primary,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(width: 4),
                  Icon(
                    CupertinoIcons.arrow_right,
                    size: 12,
                    color: AppTheme.primary,
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildFlowPart({
    required String label,
    required String serviceName,
    required String description,
    required String iconPath,
  }) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 56,
          height: 56,
          decoration: BoxDecoration(
            color: Colors.grey[100],
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: Colors.grey[300]!, width: 1),
          ),
          child: Center(
            child: Image.asset(
              iconPath,
              width: 32,
              height: 32,
              fit: BoxFit.contain,
              errorBuilder: (context, error, stackTrace) {
                return Icon(
                  Icons.apps,
                  color: Colors.grey[600],
                  size: 28,
                );
              },
            ),
          ),
        ),
        const SizedBox(height: 6),
        Text(
          label,
          style: const TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.bold,
            color: Colors.grey,
          ),
        ),
        const SizedBox(height: 2),
        Flexible(
          child: Text(
            serviceName,
            style: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: Colors.black87,
            ),
            textAlign: TextAlign.center,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ),
        const SizedBox(height: 3),
        Flexible(
          child: Text(
            description,
            style: TextStyle(
              fontSize: 9,
              color: Colors.grey[600],
            ),
            textAlign: TextAlign.center,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ),
      ],
    );
  }
}