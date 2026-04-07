import 'package:flutter/material.dart';
import 'package:flutter/cupertino.dart';
import 'package:mobile_area/config/app_theme.dart';
import 'applets_list_screen.dart';
import 'services_list_screen.dart';

class ExploreScreen extends StatefulWidget {
  const ExploreScreen({super.key});

  @override
  State<ExploreScreen> createState() => _ExploreScreenState();
}

class _ExploreScreenState extends State<ExploreScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: context.colors.backgroundSecondary,
      appBar: AppBar(
        title: Text(
          "Explorer",
          style: context.textStyles.displaySmall.copyWith(
            fontSize: 28,
          ),
        ),
        backgroundColor: context.colors.background,
        elevation: 0,
        centerTitle: false,
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Container(
            color: context.colors.border,
            height: 1,
          ),
        ),
      ),
      body: Column(
        children: [
          Container(
            color: context.colors.background,
            padding: EdgeInsets.symmetric(
              horizontal: AppTheme.spacing8,
              vertical: AppTheme.spacing8,
            ),
            child: Container(
              decoration: BoxDecoration(
                color: context.colors.backgroundSecondary,
                borderRadius: BorderRadius.circular(AppTheme.radiusL),
              ),
              child: TabBar(
                controller: _tabController,
                labelColor: context.colors.background,
                unselectedLabelColor: context.colors.textSecondary,
                indicator: BoxDecoration(
                  color: context.colors.primary,
                  borderRadius: BorderRadius.circular(AppTheme.radiusM),
                ),
                indicatorSize: TabBarIndicatorSize.tab,
                dividerColor: Colors.transparent,
                labelStyle: context.textStyles.bodyMedium.copyWith(
                  fontWeight: FontWeight.w600,
                ),
                unselectedLabelStyle: context.textStyles.bodyMedium.copyWith(
                  fontWeight: FontWeight.w500,
                ),
                tabs: const [
                  Tab(text: "Applets"),
                  Tab(text: "Services"),
                ],
              ),
            ),
          ),

          Expanded(
            child: TabBarView(
              controller: _tabController,
              children: const [
                AppletsListScreen(),
                ServicesListScreen(),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
