import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import "./style.css";
import AppletCard from "@/components/Applet_card";
import ServiceCard from "@/components/Service-card";
import { iconMap, colorMap, capitalize } from "@/constants/serviceMaps";
import { SiZap } from "react-icons/si";


import Api from "@/components/Api";

const DEFAULT_ICON = SiZap;

const getIconComponent = (serviceName: string): React.ElementType => {
    if (!serviceName) return DEFAULT_ICON;

    if (serviceName.includes('Google')) {
        return iconMap[serviceName] || iconMap['Google'];
    }

    const capitalizedName = serviceName.charAt(0).toUpperCase() + serviceName.slice(1).toLowerCase();
    return iconMap[capitalizedName] || DEFAULT_ICON;
};

interface Applet {
    id: number;
    action: { name: string; service?: { name: string } };
    reaction: { name: string; service?: { name: string } };
    nb_users: number;
    title: string;
    description: string;
    color: string;
}

const DEFAULT_COLOR = "#6c757d";

interface Service {
    name: string;
    id: number | null;
    action: { name: string }[];
    reaction: { name: string }[];
}


const Explore: React.FC = () => {
    const [activeTab, setActiveTab] = useState("Applets");
    const [globalServices, setGlobalServices] = useState<Service[]>([]);
    const [globalApplets, setGlobalApplets] = useState<Applet[]>([]);
    const [searchTerm, setSearchTerm] = useState("");

    const [isLoadingServices, setIsLoadingServices] = useState(true);
    const [hasLoadErrorServices, setHasLoadErrorServices] = useState(false);
    const [isLoadingApplets, setIsLoadingApplets] = useState(true);
    const [hasLoadErrorApplets, setHasLoadErrorApplets] = useState(false);


    useEffect(() => {
        const fetchServices = async () => {
            try {
                const response = await Api.get("/services");
                const data: Service[] = response.data.map((service: any) => ({
                    ...service,
                    id: service.id ?? null,
                }));
                setGlobalServices(data);
            } catch (err: any) {
                console.error("Failed to fetch services:", err);
                setHasLoadErrorServices(true);
            } finally {
                setIsLoadingServices(false);
            }
        };

        fetchServices();
    }, []);

    useEffect(() => {
        const fetchApplets = async () => {
            setIsLoadingApplets(true);
            setHasLoadErrorApplets(false);

            try {
                const response = await Api.get("/areas");
                const rawData: any[] = response.data;

                const mappedData = rawData.map((area: any) => {
                    const actionService = area.action?.service?.name || "Unknown";
                    const reactionService = area.reaction?.service?.name || "Unknown";

                    let color = "#6C63FF";
                    const capitalizedActionService = actionService.charAt(0).toUpperCase() + actionService.slice(1).toLowerCase();

                    if (capitalizedActionService.includes('Google')) {
                        color = colorMap['Google'];
                    } else {
                        color = colorMap[capitalizedActionService] || "#6C63FF";
                    }

                    return {
                        ...area,
                        action: { name: actionService },
                        reaction: { name: reactionService },
                        title: area.name,
                        description: area.description,
                        color: color,
                    };
                });

                setGlobalApplets(mappedData);
                setHasLoadErrorApplets(false);
            } catch (err: any) {
                console.error("Failed to fetch applets from /areas:", err);
                setHasLoadErrorApplets(true);
            } finally {
                setIsLoadingApplets(false);
            }
        };

        fetchApplets();
    }, []);

    const normalizeText = (text: string) => text.toLowerCase().trim();

    const filteredApplets = globalApplets.filter(applet => {
        const normalizedSearch = normalizeText(searchTerm);
        if (!normalizedSearch) return true;

        return (
            normalizeText(applet.title).includes(normalizedSearch) ||
            normalizeText(applet.description).includes(normalizedSearch) ||
            normalizeText(applet.action.name).includes(normalizedSearch) ||
            normalizeText(applet.reaction.name).includes(normalizedSearch)
        );
    });

    const filteredServices = globalServices.filter(service => {
        const normalizedSearch = normalizeText(searchTerm);
        if (!normalizedSearch) return true;

        return normalizeText(service.name).includes(normalizedSearch);
    });


    const renderApplets = () => {
        if (isLoadingApplets) {
            return <p className="LoadingMessage">Loading Applets...</p>;
        }

        if (hasLoadErrorApplets) {
            return <p className="ErrorMessage">Error: Failed to fetch Applets from API.</p>;
        }

        if (filteredApplets.length === 0) {
            if (searchTerm) {
                return <p>No Applets found matching "{searchTerm}".</p>;
            }
            return (
                <div className="EmptyMessage">
                    <p>No Applets available. Create a new automation.</p>
                </div>
            );
        }

        return (
            <div className="TabContent">
                {filteredApplets.map((applet) => {

                    const ActionIcon = getIconComponent(applet.action.name);
                    const ReactionIcon = getIconComponent(applet.reaction.name);

                    return (
                        <Link
                            to={`/applet-detail/${applet.id}`}
                            key={`applet-${applet.id}`}
                            state={{
                                title: applet.title,
                                description: applet.description,
                                actionService: applet.action.name,
                                reactionService: applet.reaction.name,
                            }}
                            className="applet-card-link"
                        >
                            <AppletCard
                                title={applet.title}
                                service_action={ActionIcon}
                                service_reaction={ReactionIcon}
                                color={applet.color}
                            />
                        </Link>
                    );
                })}
            </div>
        );
    };

    const renderServices = () => {
        if (isLoadingServices) {
            return <p className="LoadingMessage">Loading Services...</p>;
        }

        if (hasLoadErrorServices) {
            return <p className="ErrorMessage">Error: Failed to fetch Services from API.</p>;
        }

        if (filteredServices.length === 0) {
            if (searchTerm) {
                return <p>No Services found matching "{searchTerm}".</p>;
            }
            return <p>No services registered.</p>;
        }

        return (
            <div className="TabContent">
                {filteredServices.map((service, index) => {
                    const rawServiceName = service.name;
                    const capitalizedServiceName = capitalize(rawServiceName);

                    const IconComponent = (iconMap as any)[capitalizedServiceName] || DEFAULT_ICON;
                    const color = (colorMap as any)[capitalizedServiceName] || DEFAULT_COLOR;
                    return (
                        <Link
                            to="/servicepage"
                            state={{ icon: rawServiceName, serviceId: service.id }}
                            key={`service-${index}-${rawServiceName}`}
                            className="ServiceLink"
                        >
                            <ServiceCard
                                title={capitalizedServiceName}
                                service={IconComponent}
                                color={color}
                            />
                        </Link>
                    );
                })}
            </div>
        );
    };


    const renderContent = () => {
        switch (activeTab) {
            case "Applets":
                return renderApplets();
            case "Services":
                return renderServices();
            default:
                return null;
        }
    };

    return (
        <div className="ExplorePage">
            <h1 className="ExploreTitle">Explore</h1>

            <div className="ExploreTabs">
                {["Applets", "Services"].map((tab) => (
                    <button
                        key={tab}
                        className={`ExploreTab ${activeTab === tab ? "active" : ""}`}
                        onClick={() => {
                            setActiveTab(tab);
                            setSearchTerm("");
                        }}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            <div className="ExploreSearch">
                <input
                    type="text"
                    placeholder={`Search ${activeTab.toLowerCase()}...`}
                    className="SearchInput"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            <div className="ExploreContent">{renderContent()}</div>
        </div>
    );
};

export default Explore;