// 📋 EXEMPLE D'INTÉGRATION DE LA PAGE DE DÉBOGAGE

// Dans lib/pages/pages/profile/profile_screen.dart, ajoutez ce bouton:

// Dans la méthode build(), après le bouton "Mes Services":

/*
                      const SizedBox(height: 12),

                      // Debug Button (à ajouter)
                      _buildMenuButton(
                        icon: Icons.bug_report,
                        label: "Tester la connexion",
                        description: "Déboguer la connexion au serveur",
                        color: const Color(0xFFFFA500), // Orange
                        onTap: () {
                          Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => const ConnectionDebugPage(),
                            ),
                          );
                        },
                      ),

                      const SizedBox(height: 12),

                      // Log Out Button
                      _buildMenuButton(
                        icon: CupertinoIcons.square_arrow_left,
                        label: "Se déconnecter",
                        description: "Quitter votre compte",
                        color: Colors.red,
                        onTap: () => _showLogoutDialog(context, email),
                      ),
*/

// N'oubliez pas d'importer la page de débogage:
// import 'package:mobile_area/pages/debug/connection_debug_page.dart';
