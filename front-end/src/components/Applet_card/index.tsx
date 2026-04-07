import React from "react";
import { FaTrashAlt } from "react-icons/fa";

import "./style.css";

interface AppletCardProps {
    title: string;
    service_action?: React.ElementType;
    service_reaction?: React.ElementType;
    color: string;
    onDelete?: () => void;
}

const AppletCard: React.FC<AppletCardProps> = ({
    title,
    service_action: ActionIcon,
    service_reaction: ReactionIcon,
    color,
    onDelete,
}) => {
    return (
        <div className="applet-card" style={{ backgroundColor: color }}>
            {onDelete && (
                <div className="delete-button-container">
                    <button
                        className="delete-button"
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            onDelete();
                        }}
                        aria-label="Delete Applet"
                    >
                        <FaTrashAlt />
                    </button>
                </div>
            )}

            <div className="applet-card-icons">
                {ActionIcon && <ActionIcon />}
                {ReactionIcon && <ReactionIcon />}
            </div>

            <h3 className="applet-card-title">{title}</h3>
        </div>
    );
};

export default AppletCard;