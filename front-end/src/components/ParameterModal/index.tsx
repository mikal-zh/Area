import React, { useState } from 'react';
import ParameterForm, { type ParameterDefinition } from '../ParameterForm';
import './style.css';

interface ParameterModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (values: Record<string, any>) => void;
    parameters: ParameterDefinition[];
    initialValues?: Record<string, any>;
    title: string;
    color?: string;
}

const ParameterModal: React.FC<ParameterModalProps> = ({
    isOpen,
    onClose,
    onSave,
    parameters,
    initialValues = {},
    title,
    color = '#6C63FF'
}: ParameterModalProps) => {
    const [values, setValues] = useState<Record<string, any>>(initialValues);

    if (!isOpen) return null;

    const handleChange = (name: string, value: any) => {
        setValues(prev => ({ ...prev, [name]: value }));
    };

    const handleSave = () => {
        const missingRequired = parameters
            .filter(p => p.required)
            .find(p => !values[p.name] || values[p.name] === '');

        if (missingRequired) {
            alert(`The field "${missingRequired.name}" is required.`);
            return;
        }

        onSave(values);
        onClose();
    };

    return (
        <div className="ParameterModalOverlay" onClick={onClose}>
            <div className="ParameterModalContent" onClick={(e) => e.stopPropagation()}>
                <div className="ParameterModalHeader" style={{ borderBottomColor: color }}>
                    <h2 style={{ color }}>{title}</h2>
                    <button className="ParameterModalClose" onClick={onClose}>✕</button>
                </div>
                
                <div className="ParameterModalBody">
                    {parameters.length === 0 ? (
                        <p className="NoParametersMessage">No parameters required for this action/reaction.</p>
                    ) : (
                        <ParameterForm
                            parameters={parameters}
                            values={values}
                            onChange={handleChange}
                            color={color}
                        />
                    )}
                </div>

                <div className="ParameterModalFooter">
                    <button className="ParameterModalBtnCancel" onClick={onClose}>
                        Cancel
                    </button>
                    <button
                        className="ParameterModalBtnSave"
                        style={{ backgroundColor: color }}
                        onClick={handleSave}
                    >
                        Save
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ParameterModal;
