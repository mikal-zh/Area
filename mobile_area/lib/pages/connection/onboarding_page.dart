import 'package:flutter/material.dart';
import 'package:mobile_area/config/app_theme.dart';
import 'package:mobile_area/pages/connection/intro_screen/automate.dart';
import 'package:mobile_area/pages/connection/intro_screen/build.dart';
import 'package:mobile_area/pages/connection/intro_screen/explore.dart';
import 'package:mobile_area/pages/connection/intro_screen/connect.dart';
import 'package:mobile_area/pages/connection/login_page.dart';
import 'package:mobile_area/pages/pages/nav_bar.dart';
import 'package:mobile_area/service/auth_service.dart';
import 'package:smooth_page_indicator/smooth_page_indicator.dart';

class OnboardingPage extends StatefulWidget {
  const OnboardingPage({super.key});

  @override
  State<OnboardingPage> createState() => OnboardingPageState();
}

class OnboardingPageState extends State<OnboardingPage> {
  final PageController controller = PageController();
  bool onLastPage = false;

  @override
  void initState() {
    super.initState();
    _checkLoginStatus();
  }
  void _checkLoginStatus() async {
    final authResult = await AuthService.isLoggedIn();
    if (authResult) {
      if (mounted) {
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(
            builder: (context) => const NavBar(),
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Stack(
        children: [
          PageView(
            controller: controller,
            onPageChanged: (index) {
              setState(() {
                onLastPage = (index == 3);
              });
            },
            children: [
              Automate(),
              Build(),
              Explore(),
              Connect(),
            ],
          ),

          Container(
            alignment: Alignment(0, 0.9),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                GestureDetector(
                  onTap: () {
                    controller.jumpToPage(3);
                  },
                  child: Text(
                    "Skip",
                    style: AppTheme.button.copyWith(color: AppTheme.secondary),
                  ),
                ),

                SmoothPageIndicator(
                  controller: controller,
                  count: 4,
                  effect: WormEffect(
                    activeDotColor: AppTheme.secondary,
                    dotColor: AppTheme.border,
                    dotHeight: 12,
                    dotWidth: 12,
                  ),
                ),

                onLastPage
                    ? GestureDetector(
                        onTap: () {
                          Navigator.pushReplacement(
                            context,
                            MaterialPageRoute(
                              builder: (context) => LoginPage(),
                            ),
                          );
                        },
                        child: Container(
                          padding: EdgeInsets.symmetric(
                            horizontal: AppTheme.spacingL,
                            vertical: AppTheme.spacingM,
                          ),
                          decoration: BoxDecoration(
                            color: AppTheme.secondary,
                            borderRadius: BorderRadius.circular(AppTheme.radiusFull),
                          ),
                          child: Text(
                            "Done",
                            style: AppTheme.button,
                          ),
                        ),
                      )
                    : GestureDetector(
                        onTap: () {
                          controller.nextPage(
                            duration: Duration(milliseconds: 500),
                            curve: Curves.easeIn,
                          );
                        },
                        child: Text(
                          "Next",
                          style: AppTheme.button.copyWith(color: AppTheme.secondary),
                        ),
                      ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
