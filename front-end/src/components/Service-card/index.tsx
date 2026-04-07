import React from "react"

import "./style.css"

interface ServiceCardProps {
    title: string;
    service?: React.ElementType;
    color: string;
}

const ServiceCard: React.FC<ServiceCardProps> = ({
    title,
    service: ServiceIcon,
    color,
}) => {
    return (
        <div className="service-card" style={{ backgroundColor: color }}>
            <div className="service-card-icons">
                {ServiceIcon && <ServiceIcon />}
            </div>
            <h3 className="service-card-title">{title}</h3>
        </div>
    );
};

export default ServiceCard;