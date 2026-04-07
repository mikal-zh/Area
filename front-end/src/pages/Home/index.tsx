import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { SiZap } from 'react-icons/si'; 
import type { IconType } from "react-icons";

import '@/index.css';
import './style.css';
import AppletCard from '@/components/Applet_card';
import ServiceCard from '@/components/Service-card';
import { iconMap, colorMap, capitalize } from "@/constants/serviceMaps"; 
import Api from "@/components/Api";

const DEFAULT_ICON = SiZap; 
const DEFAULT_COLOR = "#6c757d";

interface Service {
    name: string;
    id: number | null; 
    action: { name: string }[]; 
    reaction: { name: string }[];
}

interface Applet {
    id: number;
    action: { name: string };
    reaction: { name: string };
    nb_users: number | string;
    title: string;
    description: string;
    color: string;
}


const Homepage: React.FC = () => {
    
    const [globalServices, setGlobalServices] = useState<Service[]>([]);
    const [isLoadingServices, setIsLoadingServices] = useState(true);
    const [hasLoadErrorServices, setHasLoadErrorServices] = useState(false); 

    const [globalApplets, setGlobalApplets] = useState<Applet[]>([]);
    const [isLoadingApplets, setIsLoadingApplets] = useState(true);
    const [hasLoadErrorApplets, setHasLoadErrorApplets] = useState(false); 


    const getIconComponent = (serviceName: string): IconType => {
        const capitalizedName = capitalize(serviceName);
        return (iconMap as Record<string, IconType>)[capitalizedName] || DEFAULT_ICON;
    };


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
            try {
                const response = await Api.get("/areas");
                const rawData: any[] = response.data;

                const mappedData: Applet[] = rawData.map((applet: any) => {
                    const actionServiceName = applet.action?.name || "Unknown";
                    const capitalizedServiceName = capitalize(actionServiceName);
                    const actionColor = (colorMap as any)[capitalizedServiceName] || DEFAULT_COLOR;

                    return {
                        id: applet.id,
                        nb_users: applet.nb_users ? applet.nb_users.toString() : "0",
                        action: { name: actionServiceName },
                        reaction: { name: applet.reaction?.name || "Unknown" },
                        title: applet.title || "Untitled Applet",
                        description: applet.description || "A custom automation.",
                        color: actionColor,
                    };
                });

                setGlobalApplets(mappedData);
            } catch (err: any) {
                console.error("Failed to fetch applets from /areas:", err);
                setHasLoadErrorApplets(true);
            } finally {
                setIsLoadingApplets(false);
            }
        };

        fetchApplets();
    }, []);


    return (
        <div className="Homepage">
            
            <div className="hero">
                <h1>Automation for business and home</h1>
                <p>Save time and get more done</p>
                <Link to="/register" className="btn">Start today</Link>
            </div>
            
            <div className="AppletService">
                
                <h2 className="Applet">Get started with any Applet</h2>
                <div className="applet-carder">
                    
                    {isLoadingApplets && <p>Loading Applets...</p>}
                    
                    {!isLoadingApplets && hasLoadErrorApplets && (
                        <p style={{ color: 'red' }}>Error: Failed to load automations.</p>
                    )}

                    {!isLoadingApplets && !hasLoadErrorApplets && globalApplets.slice(0, 4).map((applet) => {
                        const actionServiceName = capitalize(applet.action.name);
                        
                        const ActionIcon = getIconComponent(applet.action.name);
                        const ReactionIcon = getIconComponent(applet.reaction.name);

                        const appletColor = (colorMap as any)[actionServiceName] || DEFAULT_COLOR;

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
                                     color={appletColor}
                                 />
                             </Link>
                        );
                    })}
                     {!isLoadingApplets && !hasLoadErrorApplets && globalApplets.length === 0 && (
                        <p>No automations are currently published.</p>
                    )}
                </div>
                
                <h2 className="Service">...or choose our other services</h2>
                <div className="service-carder">
                    
                    {isLoadingServices && <p>Loading available services...</p>}
                    
                    
                    {!isLoadingServices && hasLoadErrorServices && (
                        <p style={{ color: 'red' }}>We were unable to load the list of services. Please try again later.</p>
                    )}
                    
                    
                    {!isLoadingServices && !hasLoadErrorServices && globalServices.slice(0, 7).map((service, index) => {
                        const rawServiceName = service.name;
                        const capitalizedServiceName = capitalize(rawServiceName);
                        
                        const IconComponent = getIconComponent(rawServiceName);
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
                    
                    
                    {!isLoadingServices && !hasLoadErrorServices && globalServices.length === 0 && (
                        <p>No services are currently available.</p>
                    )}
                </div>
            </div>
            
            <div className="Explore">
                <Link to="/explore" className="bouton">Explore All</Link>
            </div>
        </div>
    );
};

export default Homepage;