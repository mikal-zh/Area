import 'package:flutter/material.dart';
import '../models/api_models.dart';

class ParameterForm extends StatefulWidget {
  final List<ParameterModel> parameters;
  final Map<String, dynamic> initialValues;
  final Function(Map<String, dynamic>) onParametersChanged;

  const ParameterForm({
    super.key,
    required this.parameters,
    required this.initialValues,
    required this.onParametersChanged,
  });

  @override
  State<ParameterForm> createState() => _ParameterFormState();
}

class _ParameterFormState extends State<ParameterForm> {
  late Map<String, dynamic> _parameterValues;
  final Map<String, TextEditingController> _controllers = {};

  @override
  void initState() {
    super.initState();
    _parameterValues = Map<String, dynamic>.from(widget.initialValues);
    
    for (var param in widget.parameters) {
      final value = _parameterValues[param.name] ?? param.defaultValue ?? '';
      _controllers[param.name] = TextEditingController(text: value.toString());
    }
  }

  @override
  void dispose() {
    for (var controller in _controllers.values) {
      controller.dispose();
    }
    super.dispose();
  }

  void _updateParameter(String name, dynamic value) {
    setState(() {
      _parameterValues[name] = value;
    });
    widget.onParametersChanged(_parameterValues);
  }

  Widget _buildParameterInput(ParameterModel param) {
    switch (param.type.toLowerCase()) {
      case 'string':
      case 'text':
        return _buildTextInput(param);
      case 'number':
      case 'integer':
        return _buildNumberInput(param);
      case 'boolean':
      case 'bool':
        return _buildBooleanInput(param);
      case 'select':
      case 'enum':
        return _buildSelectInput(param);
      default:
        return _buildTextInput(param);
    }
  }

  Widget _buildTextInput(ParameterModel param) {
    return TextFormField(
      controller: _controllers[param.name],
      decoration: InputDecoration(
        labelText: param.name,
        hintText: param.defaultValue?.toString() ?? 'Entrez ${param.name}',
        border: const OutlineInputBorder(),
        filled: true,
        fillColor: Colors.grey[100],
        suffixIcon: param.required
            ? const Icon(Icons.star, size: 12, color: Colors.red)
            : null,
      ),
      onChanged: (value) => _updateParameter(param.name, value),
      validator: (value) {
        if (param.required && (value == null || value.isEmpty)) {
          return 'Ce champ est requis';
        }
        return null;
      },
    );
  }

  Widget _buildNumberInput(ParameterModel param) {
    return TextFormField(
      controller: _controllers[param.name],
      decoration: InputDecoration(
        labelText: param.name,
        hintText: param.defaultValue?.toString() ?? 'Entrez un nombre',
        border: const OutlineInputBorder(),
        filled: true,
        fillColor: Colors.grey[100],
        suffixIcon: param.required
            ? const Icon(Icons.star, size: 12, color: Colors.red)
            : null,
      ),
      keyboardType: TextInputType.number,
      onChanged: (value) {
        final numValue = int.tryParse(value) ?? double.tryParse(value);
        _updateParameter(param.name, numValue ?? value);
      },
      validator: (value) {
        if (param.required && (value == null || value.isEmpty)) {
          return 'Ce champ est requis';
        }
        if (value != null && value.isNotEmpty) {
          if (int.tryParse(value) == null && double.tryParse(value) == null) {
            return 'Veuillez entrer un nombre valide';
          }
        }
        return null;
      },
    );
  }

  Widget _buildBooleanInput(ParameterModel param) {
    final currentValue = _parameterValues[param.name] ?? param.defaultValue ?? false;
    final boolValue = currentValue is bool ? currentValue : currentValue.toString().toLowerCase() == 'true';

    return SwitchListTile(
      title: Text(param.name),
      subtitle: param.required ? const Text('* Requis', style: TextStyle(color: Colors.red, fontSize: 12)) : null,
      value: boolValue,
      onChanged: (value) => _updateParameter(param.name, value),
      activeColor: Colors.blue,
    );
  }

  Widget _buildSelectInput(ParameterModel param) {
    final options = param.options ?? [];
    final currentValue = _parameterValues[param.name] ?? param.defaultValue;

    return DropdownButtonFormField<String>(
      value: options.contains(currentValue) ? currentValue.toString() : null,
      decoration: InputDecoration(
        labelText: param.name,
        border: const OutlineInputBorder(),
        filled: true,
        fillColor: Colors.grey[100],
        suffixIcon: param.required
            ? const Icon(Icons.star, size: 12, color: Colors.red)
            : null,
      ),
      items: options.map((option) {
        return DropdownMenuItem<String>(
          value: option,
          child: Text(option),
        );
      }).toList(),
      onChanged: (value) {
        if (value != null) {
          _updateParameter(param.name, value);
        }
      },
      validator: (value) {
        if (param.required && value == null) {
          return 'Ce champ est requis';
        }
        return null;
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    if (widget.parameters.isEmpty) {
      return const SizedBox.shrink();
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Padding(
          padding: EdgeInsets.symmetric(vertical: 12.0),
          child: Text(
            'Paramètres',
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.bold,
            ),
          ),
        ),
        ...widget.parameters.map((param) {
          return Padding(
            padding: const EdgeInsets.only(bottom: 16.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildParameterInput(param),
                if (param.required)
                  const Padding(
                    padding: EdgeInsets.only(top: 4.0, left: 12.0),
                    child: Text(
                      '* Champ obligatoire',
                      style: TextStyle(
                        fontSize: 12,
                        color: Colors.red,
                        fontStyle: FontStyle.italic,
                      ),
                    ),
                  ),
              ],
            ),
          );
        }),
      ],
    );
  }
}
