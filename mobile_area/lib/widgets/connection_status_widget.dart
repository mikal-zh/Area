import 'package:flutter/material.dart';
import 'package:mobile_area/service/connection_checker.dart';

class ConnectionStatusWidget extends StatefulWidget {
  final Widget child;

  const ConnectionStatusWidget({
    super.key,
    required this.child,
  });

  @override
  State<ConnectionStatusWidget> createState() => _ConnectionStatusWidgetState();
}

class _ConnectionStatusWidgetState extends State<ConnectionStatusWidget> {
  late Future<bool> _connectionStatus;

  @override
  void initState() {
    super.initState();
    _refreshStatus();
  }

  void _refreshStatus() {
    setState(() {
      _connectionStatus = ConnectionChecker.checkConnectionStatus();
    });
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        FutureBuilder<bool>(
          future: _connectionStatus,
          builder: (context, snapshot) {
            final isConnected = snapshot.data ?? false;
            final isLoading = snapshot.connectionState == ConnectionState.waiting;

            return Container(
              padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 16),
              color: isLoading
                  ? Colors.grey[300]
                  : isConnected
                      ? Colors.green[100]
                      : Colors.red[100],
              child: Row(
                children: [
                  Icon(
                    isLoading
                        ? Icons.hourglass_empty
                        : isConnected
                            ? Icons.check_circle
                            : Icons.warning_outlined,
                    color: isLoading
                        ? Colors.grey[700]
                        : isConnected
                            ? Colors.green[700]
                            : Colors.red[700],
                    size: 16,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      isLoading
                          ? 'Vérification de la connexion...'
                          : isConnected
                              ? 'Connecté au serveur'
                              : 'Pas de connexion au serveur',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w500,
                        color: isLoading
                            ? Colors.grey[700]
                            : isConnected
                                ? Colors.green[700]
                                : Colors.red[700],
                      ),
                    ),
                  ),
                  GestureDetector(
                    onTap: _refreshStatus,
                    child: Icon(
                      Icons.refresh,
                      size: 16,
                      color: isLoading
                          ? Colors.grey[700]
                          : isConnected
                              ? Colors.green[700]
                              : Colors.red[700],
                    ),
                  ),
                ],
              ),
            );
          },
        ),
        Expanded(child: widget.child),
      ],
    );
  }
}
