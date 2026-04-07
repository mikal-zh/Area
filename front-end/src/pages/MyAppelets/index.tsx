import React, { useState, useCallback, useEffect } from "react";
import { Link } from "react-router-dom";
import AppletCard from "@/components/Applet_card";
import Api from "@/components/Api";
import { iconMap, colorMap } from "@/constants/serviceMaps";

import "./style.css";

const DEFAULT_ICON = iconMap['X'] || 'div';

const getIconComponent = (serviceName: string): React.ElementType => {
    if (!serviceName) return DEFAULT_ICON;

    if (serviceName.includes('Google')) {
        return iconMap[serviceName] || iconMap['Google'];
    }

    const capitalizedName = serviceName.charAt(0).toUpperCase() + serviceName.slice(1).toLowerCase();
    return iconMap[capitalizedName] || DEFAULT_ICON;
};

interface Service {
    id: number;
    name: string;
}

interface Action {
    id: number;
    service: Service;
}

interface Reaction {
    id: number;
    service: Service;
}

interface UserArea {
    id: number;
    name: string;
    description: string;
    areaId: number;
    userId: number;
    active: boolean;
    action: Action;
    reaction: Reaction;
    actionService: string;
    reactionService: string;
    color: string;
}

const MyApplets: React.FC = () => {
    const [userApplets, setUserApplets] = useState<UserArea[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchUserApplets = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await Api.get("/user/areas");
            const rawApplets = response.data;

            const mappedApplets: UserArea[] = rawApplets.map((area: any) => {
                const actionService = area.action?.service?.name || "Unknown";

                const firstReaction = area.reactions?.[0];
                const reactionService = firstReaction?.reaction?.service?.name || "Unknown";

                const capitalizedActionService = actionService.charAt(0).toUpperCase() + actionService.slice(1).toLowerCase();
                const capitalizedReactionService = reactionService.charAt(0).toUpperCase() + reactionService.slice(1).toLowerCase();

                let color = "#6C63FF";
                if (capitalizedActionService.includes('Google')) {
                    color = colorMap['Google'];
                } else {
                    color = colorMap[capitalizedActionService] || "#6C63FF";
                }

                return {
                    ...area,
                    actionService: capitalizedActionService,
                    reactionService: capitalizedReactionService,
                    color: color,
                };
            });

            setUserApplets(mappedApplets);

        } catch (err: any) {
            setError("Failed to load your automations. Please check your connection or login status.");
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUserApplets();
    }, [fetchUserApplets]);

    const handleDeleteApplet = useCallback(async (id: number, title: string) => {
        const isConfirmed = window.confirm(
            `Are you sure you want to delete the applet: "${title}" (ID: ${id})? This action cannot be undone.`
        );

        if (isConfirmed) {
            try {
                await Api.delete(`/user/areas/${id}`);
                setUserApplets(currentApplets => currentApplets.filter(applet => applet.id !== id));
            } catch (err: any) {
                alert(`Error deleting applet: ${err.response?.data?.message || 'Unauthorized or Server error'}`);
            }
        }
    }, []);


    if (isLoading) {
        return (
            <div className="ServicePage">
                <div className="ServiceHeader" style={{ background: "#6C63FF" }}>
                    <div className="HeaderCenter">
                        <h1 className="ServiceTitle">My Applets</h1>
                    </div>
                </div>
                <div className="ServiceBody"><p style={{ textAlign: "center", padding: "50px" }}>Loading your automations...</p></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="ServicePage">
                <div className="ServiceHeader" style={{ background: "#CC0000" }}>
                    <div className="HeaderCenter">
                        <h1 className="ServiceTitle">Error</h1>
                    </div>
                </div>
                <div className="ServiceBody"><p style={{ color: 'red', textAlign: "center", padding: "50px" }}>{error}</p></div>
            </div>
        );
    }

    return (
        <div className="ServicePage">
            <div className="ServiceHeader" style={{ background: "#6C63FF" }}>
                <div className="HeaderCenter">
                    <h1 className="ServiceTitle">My Applets</h1>
                    <p style={{ maxWidth: "600px", textAlign: "center", fontWeight: 600, lineHeight: "1.6" }}>
                        Here are all the automations you've created. You can manage, view, or delete them at any time.
                    </p>
                </div>
            </div>
            <div className="ServiceBody">
                <section className="ActionsCard">
                    {userApplets.length === 0 ? (
                        <p style={{ textAlign: "center", width: "100%", padding: "50px" }}>
                            You haven't created any Applets yet. <Link to="/area">Create your first one!</Link>
                        </p>
                    ) : (
                        userApplets.map((applet) => {
                            const ActionIcon = getIconComponent(applet.actionService);
                            const ReactionIcon = getIconComponent(applet.reactionService);

                            return (
                                <Link
                                    to={`/applet-detail/${applet.id}`}
                                    key={applet.id}
                                    state={{
                                        title: applet.name,
                                        description: applet.description,
                                        actionService: applet.actionService,
                                        reactionService: applet.reactionService,
                                    }}
                                    className="applet-card-link"
                                >
                                    <AppletCard
                                        title={applet.name}
                                        service_action={ActionIcon}
                                        service_reaction={ReactionIcon}
                                        color={applet.color}
                                        onDelete={() => handleDeleteApplet(applet.id, applet.name)}
                                    />
                                </Link>
                            );
                        })
                    )}
                </section>
            </div>
        </div>
    );
};

export default MyApplets;