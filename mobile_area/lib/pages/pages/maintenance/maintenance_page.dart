import 'package:flutter/material.dart';
import 'package:mobile_area/config/api_config.dart';
import 'package:mobile_area/service/auth_service.dart';
import 'package:mobile_area/pages/pages/nav_bar.dart';
import 'package:mobile_area/pages/connection/onboarding_page.dart';

class MaintenancePage extends StatefulWidget {
  const MaintenancePage({super.key});

  @override
  State<MaintenancePage> createState() => MaintenancePageState();
}

class MaintenancePageState extends State<MaintenancePage> {
  bool loading = false;

  Future<void> retry() async {
    setState(() => loading = true);

    final serverAvailable = await ApiConfig.isServerAvailable();

    if (serverAvailable) {
      final isLoggedIn = await AuthService.isLoggedIn();

      Navigator.of(context).pushReplacement(
        MaterialPageRoute(
          builder: (_) => isLoggedIn ? const NavBar() : const OnboardingPage(),
        ),
      );
    } else {
      setState(() => loading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Le serveur est toujours indisponible.")),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24.0),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.settings, size: 80, color: Colors.grey),
              const SizedBox(height: 20),
              const Text(
                "Maintenance en cours",
                style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 10),
              const Text(
                "Nos serveurs reviennent très vite.",
                style: TextStyle(color: Colors.grey),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 40),
              loading
                  ? const CircularProgressIndicator()
                  : ElevatedButton(
                      onPressed: retry,
                      child: const Text("Réessayer"),
                    ),
            ],
          ),
        ),
      ),
    );
  }
}
