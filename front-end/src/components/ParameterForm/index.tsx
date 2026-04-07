import React from 'react';
import './style.css';

export interface ParameterDefinition {
    name: string;
    type: 'text' | 'number' | 'boolean' | 'select';
    required?: boolean;
    description?: string;
    options?: string[];
}

interface ParameterFormProps {
    parameters: ParameterDefinition[];
    values: Record<string, any>;
    onChange: (name: string, value: any) => void;
    color?: string;
}

const ParameterForm: React.FC<ParameterFormProps> = ({ 
    parameters, 
    values, 
    onChange,
    color = '#6C63FF'
}: ParameterFormProps) => {
    if (parameters.length === 0) {
        return null;
    }

    const renderInput = (param: ParameterDefinition) => {
        const currentValue = values[param.name] ?? '';

        switch (param.type) {
            case 'text':
                return (
                    <input
                        type="text"
                        className="ParameterInput"
                        value={currentValue}
                        onChange={(e) => onChange(param.name, e.target.value)}
                        placeholder={param.description || `Enter ${param.name}`}
                        required={param.required}
                        style={{ borderColor: color }}
                    />
                );
            
            case 'number':
                return (
                    <input
                        type="number"
                        className="ParameterInput"
                        value={currentValue}
                        onChange={(e) => onChange(param.name, e.target.value)}
                        placeholder={param.description || `Enter ${param.name}`}
                        required={param.required}
                        style={{ borderColor: color }}
                    />
                );
            
            case 'boolean':
                return (
                    <div className="ParameterCheckbox">
                        <input
                            type="checkbox"
                            id={param.name}
                            checked={currentValue === true || currentValue === 'true'}
                            onChange={(e) => onChange(param.name, e.target.checked)}
                        />
                        <label htmlFor={param.name}>
                            {param.description || param.name}
                        </label>
                    </div>
                );
            
            case 'select':
                return (
                    <select
                        className="ParameterSelect"
                        value={currentValue}
                        onChange={(e) => onChange(param.name, e.target.value)}
                        required={param.required}
                        style={{ borderColor: color }}
                    >
                        <option value="">Select {param.name}</option>
                        {param.options?.map((option) => (
                            <option key={option} value={option}>
                                {option}
                            </option>
                        ))}
                    </select>
                );
            
            default:
                return null;
        }
    };

    return (
        <div className="ParameterFormContainer">
            <h4 className="ParameterFormTitle" style={{ color }}>Parameters:</h4>
            {parameters.map((param) => (
                <div key={param.name} className="ParameterField">
                    <label className="ParameterLabel">
                        {param.name}
                        {param.required && <span className="RequiredStar">*</span>}
                    </label>
                    {param.description && param.type !== 'boolean' && (
                        <p className="ParameterDescription">{param.description}</p>
                    )}
                    {renderInput(param)}
                </div>
            ))}
        </div>
    );
};

export default ParameterForm;
