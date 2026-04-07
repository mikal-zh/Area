// 📝 PATCH: Intégration du Bouton de Débogage dans ProfileScreen

// Ajoutez cet import en haut du fichier profile_screen.dart:
// import 'package:mobile_area/pages/debug/connection_debug_page.dart';

// Dans la section "Paramètres" du build(), ajoutez le bouton de débogage:

/*

                      const SizedBox(height: 12),

                      // Test Connection Button (à ajouter)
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

*/

// Code complet à remplacer dans _buildMenuButton (cherchez "Mes Services"):

/*

                      // My Services Button
                      _buildMenuButton(
                        icon: CupertinoIcons.link,
                        label: "Mes Services",
                        description: "Services connectés",
                        onTap: () {
                          Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => const MyServicesPage(),
                            ),
                          );
                        },
                      ),

                      const SizedBox(height: 12),

                      // Test Connection Button (DEBUG)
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
