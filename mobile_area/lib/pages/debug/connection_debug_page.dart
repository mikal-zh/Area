import 'package:flutter/material.dart';
import 'package:mobile_area/service/connection_checker.dart';

class ConnectionDebugPage extends StatefulWidget {
  const ConnectionDebugPage({super.key});

  @override
  State<ConnectionDebugPage> createState() => _ConnectionDebugPageState();
}

class _ConnectionDebugPageState extends State<ConnectionDebugPage> {
  String _debugLog = '';
  bool _isTestingConnection = false;

  void _addLog(String message) {
    setState(() {
      _debugLog += '[${DateTime.now().toString().split('.')[0]}] $message\n';
    });
  }

  void _clearLog() {
    setState(() {
      _debugLog = '';
    });
  }

  Future<void> _testConnection() async {
    if (_isTestingConnection) return;

    setState(() => _isTestingConnection = true);
    _addLog('🔄 Démarrage des tests de connexion...');

    try {
      _addLog('📡 Test 1: Vérification de la disponibilité du serveur...');
      final serverAvailable = await ConnectionChecker.isServerAvailable();
      _addLog(
        serverAvailable
            ? '✅ Test 1 RÉUSSI: Le serveur est accessible'
            : '❌ Test 1 ÉCHOUÉ: Le serveur n\'est pas accessible',
      );

      _addLog('🔐 Test 2: Vérification de l\'état de connexion...');
      final isConnected = await ConnectionChecker.checkConnectionStatus();
      _addLog(
        isConnected
            ? '✅ Test 2 RÉUSSI: Vous êtes connecté'
            : '❌ Test 2 ÉCHOUÉ: Vous n\'êtes pas connecté',
      );

      _addLog('👤 Test 3: Récupération des informations de l\'utilisateur...');
      final currentUser = await ConnectionChecker.getCurrentUser();
      if (currentUser != null) {
        _addLog('✅ Test 3 RÉUSSI: Utilisateur trouvé');
        _addLog('   Email: ${currentUser['email'] ?? 'N/A'}');
        _addLog('   ID: ${currentUser['id'] ?? 'N/A'}');
      } else {
        _addLog('❌ Test 3 ÉCHOUÉ: Impossible de récupérer l\'utilisateur');
      }

      _addLog('✨ Tous les tests sont terminés!');
    } catch (e) {
      _addLog('💥 Erreur critique: $e');
    } finally {
      setState(() => _isTestingConnection = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Test de Connexion'),
        backgroundColor: Colors.white,
        foregroundColor: Colors.black,
        elevation: 0.5,
      ),
      body: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(16),
            color: Colors.grey[100],
            child: Column(
              spacing: 8,
              children: [
                ElevatedButton.icon(
                  onPressed: _isTestingConnection ? null : _testConnection,
                  icon: const Icon(Icons.play_arrow),
                  label: const Text('Lancer les tests'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.blue,
                    foregroundColor: Colors.white,
                    minimumSize: const Size.fromHeight(44),
                  ),
                ),
                ElevatedButton.icon(
                  onPressed: _clearLog,
                  icon: const Icon(Icons.delete),
                  label: const Text('Effacer le journal'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.grey,
                    foregroundColor: Colors.white,
                    minimumSize: const Size.fromHeight(44),
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: Container(
              padding: const EdgeInsets.all(16),
              child: SingleChildScrollView(
                child: SelectableText(
                  _debugLog.isEmpty
                      ? 'Aucun test lancé. Appuyez sur "Lancer les tests" pour commencer.'
                      : _debugLog,
                  style: const TextStyle(
                    fontFamily: 'Courier',
                    fontSize: 12,
                    color: Colors.black87,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
