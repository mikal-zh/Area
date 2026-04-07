import React, { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { FaArrowLeftLong } from "react-icons/fa6";
import { iconMap, colorMap, capitalize } from "@/constants/serviceMaps";
import { SiZap } from "react-icons/si";
import AppletCard from "@/components/Applet_card";
import Api from "@/components/Api";
import { useAuth } from "@/contexts/AuthContext";
import "./style.css";

const DEFAULT_ICON = SiZap;
const DEFAULT_COLOR = "#6c757d";

interface ActionOrReaction {
    name: string;
    displayName: string;
    description: string;
    serviceName: string;
}

interface ServiceDetails {
    id: number;
    name: string;
    requiresOAuth?: boolean;
    action: ActionOrReaction[];
    reaction: ActionOrReaction[];
}

interface Area {
    id: number;
    action: { name: string; service: { name: string } };
    reaction: { name: string; service: { name: string } };
    actionConfig?: string;
    reactionConfig?: string;
    name: string;
    description: string;
}

interface SuggestedApplet {
    id: number;
    title: string;
    description: string;
    actionService: string;
    reactionService: string;
}

interface AuthUser {
    id: number;
    email: string;
    oauth: { name: string, serviceId: number }[];
    service: { id: number, serviceId: number, provider: string }[];
}

type LocationState = {
    icon?: string;
    serviceId?: number | null;
};

const formatActionName = (name: string): string => {
    if (!name) return "Unknown";

    let formatted = name.replace(/_/g, ' ');

    formatted = formatted
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');

    return formatted;
};

const ServicePage: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const { isAuthenticated, user, isLoading: authLoading } = useAuth() as {
        isAuthenticated: boolean,
        user: AuthUser | null,
        isLoading: boolean
    };

    const { icon, serviceId } = (location.state as LocationState) || {};
    const [serviceDetails, setServiceDetails] = useState<ServiceDetails | null>(null);
    const [suggestedApplets, setSuggestedApplets] = useState<SuggestedApplet[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isConnectedToService, setIsConnectedToService] = useState(false);

    const capitalizedIcon = icon ? capitalize(icon) : undefined;
    const IconComponent = capitalizedIcon ? (iconMap as any)[capitalizedIcon] || DEFAULT_ICON : DEFAULT_ICON;
    const finalColor = (colorMap as any)[capitalizedIcon ?? ''] || DEFAULT_COLOR;

    const checkServiceConnection = useCallback((details: ServiceDetails | null, currentUser: typeof user) => {
        if (!details) {
            setIsConnectedToService(false);
            return;
        }

        if (details.requiresOAuth === false) {
            setIsConnectedToService(true);
            return;
        }

        if (!currentUser) {
            setIsConnectedToService(false);
            return;
        }

        const currentServiceNameCapitalized = capitalize(details.name);

        const oauthConnected = currentUser.oauth?.some(
            (s) => capitalize(s.name) === currentServiceNameCapitalized
        ) || false;

        const serviceConnected = currentUser.service?.some(
            (s: any) => capitalize(s.provider) === currentServiceNameCapitalized
        ) || false;

        setIsConnectedToService(oauthConnected || serviceConnected);
    }, []);    useEffect(() => {
        if (!serviceId || serviceId <= 0) {
            setIsLoading(false);
            setError("Missing service ID. Please return to the explore page.");
            return;
        }

        const fetchServiceData = async () => {
            let currentServiceDetails: ServiceDetails | null = null;
            let currentServiceName = "";

            try {
                if (typeof Api === 'undefined') {
                    currentServiceDetails = { id: serviceId, name: icon || "service", action: [], reaction: [] };
                } else {
                    const allServicesResponse = await Api.get(`/services`);
                    const allServices: ServiceDetails[] = allServicesResponse.data;
                    currentServiceDetails = allServices.find(s => s.id === serviceId) || null;
                    if (!currentServiceDetails) {
                        throw new Error(`Service with ID ${serviceId} not found.`);
                    }
                }
                setServiceDetails(currentServiceDetails);
                currentServiceName = currentServiceDetails.name;
            } catch (err: any) {
                setError("Failed to load service details.");
                setIsLoading(false);
                return;
            }

            try {
                if (typeof Api !== 'undefined' && currentServiceDetails) {
                    const areasResponse = await Api.get(`/areas`);
                    const fetchedAreas: Area[] = areasResponse.data;
                    const availableActions = currentServiceDetails.action || [];
                    const availableReactions = currentServiceDetails.reaction || [];

                    const filteredApplets: SuggestedApplet[] = fetchedAreas
                        .filter(area => {
                            let actionConfig, reactionConfig;
                            try {
                                actionConfig = JSON.parse(area.actionConfig || "{}");
                                reactionConfig = JSON.parse(area.reactionConfig || "{}");
                            } catch (e) {
                                console.error("Error parsing configs:", e);
                                actionConfig = {};
                                reactionConfig = {};
                            }

                            const actionService = actionConfig.serviceName || area.action.service.name;
                            const reactionService = reactionConfig.serviceName || area.reaction.service.name;

                            const isGoogleService = currentServiceName.toLowerCase().includes('google');
                            const isActionMatch = isGoogleService
                                ? actionService.toLowerCase().includes('google')
                                : actionService.toLowerCase() === currentServiceName.toLowerCase();
                            const isReactionMatch = isGoogleService
                                ? reactionService.toLowerCase().includes('google')
                                : reactionService.toLowerCase() === currentServiceName.toLowerCase();

                            return isActionMatch || isReactionMatch;
                        })
                        .map(area => {
                            let actionConfig, reactionConfig;
                            try {
                                actionConfig = JSON.parse(area.actionConfig || "{}");
                                reactionConfig = JSON.parse(area.reactionConfig || "{}");
                            } catch (e) {
                                console.error("Error parsing configs:", e);
                                actionConfig = {};
                                reactionConfig = {};
                            }

                            const actionServiceName = capitalize(actionConfig.serviceName || area.action.service.name);
                            const reactionServiceName = capitalize(reactionConfig.serviceName || area.reaction.service.name);

                            const rawActionName = actionConfig.name || area.action?.name || "unknown_action";
                            const rawReactionName = reactionConfig.name || area.reaction?.name || "unknown_reaction";

                            const actionDisplayName = availableActions?.find?.(a => a?.name === rawActionName)?.displayName;
                            const reactionDisplayName = availableReactions?.find?.(r => r?.name === rawReactionName)?.displayName;

                            const formattedActionName = actionDisplayName || formatActionName(rawActionName);
                            const formattedReactionName = reactionDisplayName || formatActionName(rawReactionName);

                            const title = `${formattedActionName} -> ${formattedReactionName}`;
                            const description = area.description || `Connect ${actionServiceName} and ${reactionServiceName} for automation.`;

                            return {
                                id: area.id,
                                title: title,
                                description: description,
                                actionService: actionServiceName,
                                reactionService: reactionServiceName,
                            };
                        });
                    setSuggestedApplets(filteredApplets);
                } else {
                    setSuggestedApplets([
                        { id: 1, title: `New Email → Send Notification`, description: "", actionService: "Mailer", reactionService: "Slack" },
                        { id: 2, title: `New Item → Create Draft`, description: "", actionService: "Trello", reactionService: "Mailer" },
                    ]);
                }
            } catch (err: any) {
                console.warn("Warning: Could not load suggested applets.", err);
            } finally {
                setIsLoading(false);
            }
        };
        fetchServiceData();
    }, [serviceId, icon]);

    useEffect(() => {
        if (!authLoading && serviceDetails) {
            checkServiceConnection(serviceDetails, user);
        }
    }, [user, serviceDetails, authLoading, checkServiceConnection]);

    const overallLoading = isLoading || authLoading;
    const finalTitle = capitalize(serviceDetails?.name || icon || "Service");
    const serviceName = serviceDetails?.name.toLowerCase() || "";

    const handleButtonClick = () => {
        if (!isAuthenticated) {
            navigate("/login");
        } else if (isConnectedToService || serviceDetails?.requiresOAuth === false) {
            navigate("/area", {
                state: { title: finalTitle, color: finalColor, icon, serviceId, isConnected: true }
            });
        } else if (serviceName) {
            const authUrl = `${import.meta.env.VITE_BACKEND_ADDRESS}/${serviceName}/auth/service`;
            window.location.href = authUrl;
        } else {
            navigate("/area", {
                state: { title: finalTitle, color: finalColor, icon, serviceId, isConnected: false } 
            });
        }
    };

    let buttonText;
    if (overallLoading) {
        buttonText = "Loading...";
    } else if (!isAuthenticated) {
        buttonText = `Log in to connect ${finalTitle}`;
    } else if (isConnectedToService || serviceDetails?.requiresOAuth === false) {
        buttonText = `Create new automation with ${finalTitle}`;
    } else {
        buttonText = `Connect ${finalTitle}`;
    }

    if (error) {
        return <div className="ServicePage" style={{ color: 'red', padding: '40px', textAlign: 'center' }}>Error: {error}</div>;
    }

    return (
        <div className="ServicePage">
            <div className="ServiceHeader" style={{ background: finalColor }}>
                <button className="BackBtn" onClick={() => navigate(-1)} aria-label="Back">
                    <FaArrowLeftLong />
                </button>
                <div className="HeaderCenter">
                    <div className="ServiceBadge">
                        {IconComponent ? <IconComponent size={150} color="#fff" /> : <div className="PlaceholderIcon" />}
                    </div>
                    <h1 className="ServiceTitle">Automate your {finalTitle} integrations</h1>
                    <button
                        onClick={handleButtonClick}
                        className="PrimaryConnectBtn"
                        disabled={overallLoading}
                    >
                        {buttonText}
                    </button>
                </div>
            </div>

            <div className="ServiceBody">
                {suggestedApplets.length > 0 ? (
                    <section className="ActionsCard">
                        <div className="applet-carder">
                            {suggestedApplets.map((applet, i) => {
                                const ActionIcon = (iconMap as any)[capitalize(applet.actionService)] || SiZap;
                                const ReactionIcon = (iconMap as any)[capitalize(applet.reactionService)] || SiZap;
                                return (
                                    <Link
                                        to={`/applet-detail/${applet.id}`}
                                        key={`applet-${i}`}
                                        state={{
                                            title: applet.title,
                                            description: applet.description,
                                            actionService: applet.actionService,
                                            reactionService: applet.reactionService,
                                        }}
                                        className="applet-card-link"
                                    >
                                        <AppletCard
                                            title={applet.title}
                                            service_action={ActionIcon}
                                            service_reaction={ReactionIcon}
                                            color={(colorMap as any)[applet.actionService] || DEFAULT_COLOR}
                                        />
                                    </Link>
                                );
                            })}
                        </div>
                    </section>
                ) : (
                    <div style={{ padding: '20px', textAlign: 'center', width: '100%', color: '#000' }}>
                        <p style={{ fontWeight: 'bold' }}>No Applets configured yet.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ServicePage;