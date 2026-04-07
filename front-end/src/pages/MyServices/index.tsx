import React, { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import ServiceCard from "@/components/Service-card";
import type { IconType } from "react-icons";
import { useAuth } from "@/contexts/AuthContext";
import Api from "@/components/Api";

import { iconMap, colorMap, capitalize } from "@/constants/serviceMaps";
import { SiZap } from "react-icons/si";

import "./style.css";

type ServiceIconType = React.ElementType | IconType;
const DEFAULT_ICON = SiZap;
const DEFAULT_COLOR = "#6c757d";

interface ServiceFromApi {
    id: number | null;
    name: string;
    action?: any[];
    reaction?: any[];
    requiresOAuth?: boolean;
}

interface ServiceDisplay extends ServiceFromApi {
    isConnected: boolean;
    capitalizedName: string;
    IconComponent: ServiceIconType;
    color: string;
    requiresOAuth: boolean;
}

interface AuthUserWithOauth {
    id: number;
    email: string;
    oauth: { name: string, serviceId: number }[];
    service: { id: number, serviceId: number, provider: string }[];
}

const MyServices: React.FC = () => {
    const {
        isAuthenticated,
        user,
        isLoading: authLoading,
        refreshUserServices
    } = useAuth() as {
        isAuthenticated: boolean,
        user: AuthUserWithOauth | null,
        isLoading: boolean,
        refreshUserServices: () => Promise<void>
    };

    const navigate = useNavigate();
    const [allServices, setAllServices] = useState<ServiceDisplay[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [initialRefreshDone, setInitialRefreshDone] = useState(false);

    const handleConnectAction = useCallback((serviceName: string, serviceId: number | null) => {
        if (!isAuthenticated) {
            navigate("/login");
        } else if (serviceId && serviceName) {
            const lowerCaseServiceName = serviceName.toLowerCase();
            const authUrl = `${import.meta.env.VITE_BACKEND_ADDRESS}/${lowerCaseServiceName}/auth/service`;
            window.location.href = authUrl;
        }
    }, [isAuthenticated, navigate]);

    const loadAllServices = useCallback(async (currentUser: AuthUserWithOauth | null) => {
        setIsLoading(true);
        setError(null);

        let fetchedServices: ServiceFromApi[] = [];

        try {
            if (typeof Api === 'undefined') {
                const mockServiceNames = Object.keys(iconMap);
                fetchedServices = mockServiceNames.map((name, index) => ({
                    id: index + 1,
                    name: name.toLowerCase(),
                }));
            } else {
                const response = await Api.get("/services");
                fetchedServices = response.data.map((service: any) => ({
                    ...service,
                    id: service.id ?? null,
                }));
            }
        } catch (err: any) {
            console.error("Failed to load services from API.", err);
            setError("Failed to load services from API.");
            setIsLoading(false);
            return;
        }

        // Get connected providers from both OAuth login and service connections
        const oauthProviders = (currentUser?.oauth || []).map(s => capitalize(s.name));
        const serviceProviders = (currentUser?.service || []).map((s: any) => capitalize(s.provider));
        const connectedServiceNames = new Set([...oauthProviders, ...serviceProviders]);

        const servicesForDisplay: ServiceDisplay[] = fetchedServices
            .filter(s => s.id !== null)
            .map(service => {
                const capitalizedName = capitalize(service.name);
                const requiresOAuth = service.requiresOAuth !== false;
                const isConnected = requiresOAuth 
                    ? connectedServiceNames.has(capitalizedName)
                    : true;
                const IconComponent = (iconMap as any)[capitalizedName] || DEFAULT_ICON;
                const color = (colorMap as any)[capitalizedName] || DEFAULT_COLOR;

                return {
                    ...service,
                    id: service.id as number,
                    capitalizedName,
                    isConnected,
                    IconComponent,
                    color,
                    requiresOAuth,
                };
            });

        setAllServices(servicesForDisplay);
        setIsLoading(false);
    }, []);

    useEffect(() => {
        if (!authLoading && !initialRefreshDone) {
            refreshUserServices().then(() => {
                setInitialRefreshDone(true);
            });
        }
    }, [authLoading, initialRefreshDone, refreshUserServices]);

    useEffect(() => {
        if (!authLoading && initialRefreshDone) {
            loadAllServices(user as AuthUserWithOauth | null);
        }
    }, [authLoading, initialRefreshDone, user, loadAllServices]);

    if (authLoading || isLoading) {
        return <div className="service-mgr-page" style={{ textAlign: 'center', padding: '50px' }}>Loading services...</div>;
    }

    if (error) {
        return <div className="service-mgr-page" style={{ textAlign: 'center', padding: '50px', color: 'red' }}>Error: {error}</div>;
    }


    const connectedServices = allServices.filter(s => s.isConnected);
    const disconnectedServices = allServices.filter(s => !s.isConnected);

    const renderServiceCard = (service: ServiceDisplay) => {
        return (
            <Link
                to="/servicepage"
                state={{ icon: service.name, serviceId: service.id }}
                className="service-mgr-link"
                onClick={(e) => {
                    if (!service.id) {
                        e.preventDefault();
                    }
                }}
            >
                <ServiceCard
                    title={service.capitalizedName}
                    service={service.IconComponent}
                    color={service.color}
                />
            </Link>
        );
    };

    return (
        <div className="service-mgr-page">
            <div className="service-mgr-header" style={{ background: "#4a42cc" }}>
                <div className="service-mgr-header-center">
                    <h1 className="service-mgr-title">My Services</h1>
                    <p style={{ maxWidth: "600px", textAlign: "center", fontWeight: 600, lineHeight: "1.6" }}>
                        Manage your third-party service connections. Click to view service details and connect/create automations.
                    </p>
                </div>
            </div>

            <div className="service-mgr-body">
                <div className="service-mgr-section">
                    <h2 className="service-mgr-section-title">Connected Services ({connectedServices.length})</h2>
                    <section className="service-mgr-grid">
                        {connectedServices.map((service) => (
                            <div key={service.name} className="service-mgr-wrapper">
                                {renderServiceCard(service)}
                            </div>
                        ))}
                        {connectedServices.length === 0 && (
                            <p className="service-mgr-empty-text">No connected services. Connect to a service below to start.</p>
                        )}
                    </section>
                </div>

                {connectedServices.length > 0 && disconnectedServices.length > 0 && <hr className="service-mgr-divider" />}

                <div className="service-mgr-section">
                    <h2 className="service-mgr-section-title">Available Services ({disconnectedServices.length})</h2>
                    <section className="service-mgr-grid">
                        {disconnectedServices.map((service) => (
                            <div key={service.name} className="service-mgr-wrapper">
                                {renderServiceCard(service)}

                                <button
                                    className="service-mgr-button service-mgr-connect"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        handleConnectAction(service.name, service.id);
                                    }}
                                    disabled={!isAuthenticated}
                                >
                                    {isAuthenticated ? `Connect ${service.capitalizedName}` : 'Log in to Connect'}
                                </button>
                            </div>
                        ))}
                        {disconnectedServices.length === 0 && (
                            <p className="service-mgr-empty-text">Congratulations! All available services are connected.</p>
                        )}
                    </section>
                </div>

            </div>
        </div>
    );
};

export default MyServices;