import 'package:flutter/material.dart';
import '../models/api_models.dart';
import 'parameter_form.dart';

class ParameterEditDialog extends StatefulWidget {
  final String title;
  final String description;
  final List<ParameterModel> parameters;
  final Map<String, dynamic> currentValues;
  final Function(Map<String, dynamic>) onSave;

  const ParameterEditDialog({
    super.key,
    required this.title,
    required this.description,
    required this.parameters,
    required this.currentValues,
    required this.onSave,
  });

  @override
  State<ParameterEditDialog> createState() => _ParameterEditDialogState();
}

class _ParameterEditDialogState extends State<ParameterEditDialog> {
  late Map<String, dynamic> _parameterValues;
  final _formKey = GlobalKey<FormState>();

  @override
  void initState() {
    super.initState();
    _parameterValues = Map<String, dynamic>.from(widget.currentValues);
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
      ),
      child: Container(
        constraints: const BoxConstraints(maxWidth: 500, maxHeight: 600),
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        widget.title,
                        style: const TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        widget.description,
                        style: TextStyle(
                          fontSize: 14,
                          color: Colors.grey[600],
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  icon: const Icon(Icons.close),
                  onPressed: () => Navigator.of(context).pop(),
                ),
              ],
            ),
            const Divider(height: 24),
            
            Expanded(
              child: SingleChildScrollView(
                child: Form(
                  key: _formKey,
                  child: widget.parameters.isEmpty
                      ? const Center(
                          child: Padding(
                            padding: EdgeInsets.all(32.0),
                            child: Text(
                              'Aucun paramètre requis',
                              style: TextStyle(
                                fontSize: 16,
                                color: Colors.grey,
                              ),
                            ),
                          ),
                        )
                      : ParameterForm(
                          parameters: widget.parameters,
                          initialValues: _parameterValues,
                          onParametersChanged: (values) {
                            _parameterValues = values;
                          },
                        ),
                ),
              ),
            ),
            
            const SizedBox(height: 16),
            Row(
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                TextButton(
                  onPressed: () => Navigator.of(context).pop(),
                  child: const Text('Annuler'),
                ),
                const SizedBox(width: 12),
                ElevatedButton(
                  onPressed: () {
                    if (_formKey.currentState?.validate() ?? false) {
                      widget.onSave(_parameterValues);
                      Navigator.of(context).pop();
                    }
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.blue,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 24,
                      vertical: 12,
                    ),
                  ),
                  child: const Text('Enregistrer'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
