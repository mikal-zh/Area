import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:mobile_area/config/app_theme.dart';
import 'package:mobile_area/widgets/app_animations.dart';
import 'package:mobile_area/pages/pages/create/create_screen.dart';

import 'home/home_screen.dart';
import 'explore/explore_screen.dart';
import 'activity/activity_screen.dart';
import 'profile/profile_screen.dart';

class NavBar extends StatefulWidget {
  const NavBar({super.key});

  @override
  State<NavBar> createState() => NavBarState();
}

class NavBarState extends State<NavBar> {
  int selectedIndex = 0;

  static final List<Widget> screens = const [
    HomeScreen(),
    ExploreScreen(),
    ActivityScreen(),
    ProfileScreen(),
  ];

  void onItemTapped(int index) {
    setState(() => selectedIndex = index);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: screens[selectedIndex],

      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          color: context.colors.background,
          boxShadow: [
            BoxShadow(
              color: context.colors.primary.withOpacity(0.05),
              blurRadius: 10,
              offset: const Offset(0, -2),
            ),
          ],
        ),
        child: BottomAppBar(
          color: Colors.transparent,
          elevation: 0,
          shape: const CircularNotchedRectangle(),
          notchMargin: 10,
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceAround,
            children: [
              buildNavBarItem(CupertinoIcons.home, 'Home', 0),
              buildNavBarItem(CupertinoIcons.compass, 'Explore', 1),
              SizedBox(width: AppTheme.spacing64),
              buildNavBarItem(CupertinoIcons.clock, 'Activity', 2),
              buildNavBarItem(CupertinoIcons.person, 'Profile', 3),
            ],
          ),
        ),
      ),

      floatingActionButton: PressAnimation(
        onTap: () {
          Navigator.of(context).push(
            MaterialPageRoute(
              builder: (context) => const CreateScreen(),
            ),
          );
        },
        child: Container(
          width: 64,
          height: 64,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            gradient: AppTheme.gradientPrimary,
            boxShadow: [
              BoxShadow(
                color: context.colors.primary.withOpacity(0.4),
                blurRadius: 12,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: const Icon(
            CupertinoIcons.add,
            size: 32,
            color: Colors.white,
          ),
        ),
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerDocked,
    );
  }

  Widget buildNavBarItem(IconData icon, String label, int index) {
    final isSelected = selectedIndex == index;

    return SafeArea(
      child: PressAnimation(
        onTap: () => onItemTapped(index),
        child: AnimatedContainer(
          duration: AppAnimations.fast,
          padding: EdgeInsets.symmetric(
            vertical: AppTheme.spacing4,
            horizontal: AppTheme.spacing8,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                icon,
                size: 22,
                color: isSelected
                    ? context.colors.primary
                    : context.colors.textSecondary,
              ),
              SizedBox(height: 2),
              Text(
                label,
                style: context.textStyles.labelSmall.copyWith(
                  fontSize: 10,
                  fontWeight: isSelected ? FontWeight.w600 : FontWeight.w500,
                  color: isSelected
                      ? context.colors.primary
                      : context.colors.textSecondary,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
