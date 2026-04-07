import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, Link, useParams, useNavigate } from 'react-router-dom';
import { RiPlugLine, RiCheckFill, RiArrowRightLine } from 'react-icons/ri';
import { iconMap, colorMap } from "@/constants/serviceMaps";
import Api from "@/components/Api";
import { useAuth } from '@/contexts/AuthContext';

import './style.css';

interface AppletState {
    title: string;
    description: string;
    actionService: string;
    reactionService: string;
}

interface UserData {
    oauth: { name: string }[];
}

const DEFAULT_COLOR = '#9CA3AF';
const DEFAULT_ICON = iconMap['X'] || RiPlugLine;

const getIconComponent = (serviceName: string): React.ElementType => {
    const capitalizedName = serviceName.charAt(0).toUpperCase() + serviceName.slice(1);
    return iconMap[capitalizedName] || DEFAULT_ICON;
};

const AppletDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const location = useLocation();
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();

    const appletModel = location.state as AppletState;

    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [connectedServices, setConnectedServices] = useState<string[]>([]);
    const [isAppletCreated, setIsAppletCreated] = useState(false);

    const isValidModel = appletModel && appletModel.actionService && appletModel.reactionService;

    useEffect(() => {
        if (!id || !isValidModel || !isAuthenticated) {
            setIsLoading(false);
            return;
        }

        const fetchData = async () => {
            try {
                const userResponse = await Api.get("/user/me");
                const userOauth: UserData = userResponse.data;
                const connectedNames = userOauth.oauth.map(o => o.name);
                setConnectedServices(connectedNames);
            } catch (err: any) {
                console.error("Failed to load user data:", err);
                setError("Could not load user connection status.");
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, [id, isValidModel, isAuthenticated]);

    const handleServiceConnection = useCallback((serviceName: string) => {
        if (!isAuthenticated) {
            navigate('/login', { state: { from: location.pathname } });
            return;
        }

        const servicePath = serviceName.toLowerCase();
        window.location.href = `${import.meta.env.VITE_BACKEND_ADDRESS}/${servicePath}/auth`;
    }, [isAuthenticated, navigate, location.pathname]);

    if (!isValidModel) {
        return (
            <div className="applet-detail-page-container">
                <h1 className="applet-error-title">Error: Applet details missing.</h1>
                <p>Please navigate from the applets list.</p>
                <Link to="/explore" className="back-link">← Back to Explore</Link>
            </div>
        );
    }

    const { title, description, actionService, reactionService } = appletModel;

    const isActionConnected = connectedServices.some(service => {
        const isConnected = service.toLowerCase() === actionService.toLowerCase();
        return isConnected;
    });

    const isReactionConnected = connectedServices.some(service => {
        const isConnected = service.toLowerCase() === reactionService.toLowerCase();
        return isConnected;
    });

    const isReadyToActivateApplet = isActionConnected && isReactionConnected;
    const handleAppletCreation = useCallback(async () => {
        if (!isValidModel || isAppletCreated || !isReadyToActivateApplet) return;

        try {
            const newArea = {
                name: title,
                areaId: parseInt(id!),
                actionConfig: {},
                reactionConfig: {}
            };

            await Api.post("/user/areas", newArea);

            setIsAppletCreated(true);
            alert(`Applet "${title}" created successfully! It is now active.`);
            navigate('/myapplets');

        } catch (err: any) {
            alert(`Error creating Applet: ${err.response?.data?.message || 'Server error'}`);
        }
    }, [isValidModel, isAppletCreated, isReadyToActivateApplet, title, description, id, navigate]);

    if (isLoading) {
        return (
            <div className="applet-detail-page-container">
                <p style={{ textAlign: 'center', padding: '50px' }}>Loading Applet details...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="applet-detail-page-container">
                <h1 className="applet-error-title">Connection Error</h1>
                <p>{error}</p>
            </div>
        );
    }

    if (!isAuthenticated) {
        return (
            <div className="applet-detail-page-container">
                <h1 className="applet-error-title">You must be logged in.</h1>
                <p>Please <Link to="/login">log in</Link> to connect services and activate this Applet.</p>
            </div>
        );
    }

    const capitalizedActionService = actionService.charAt(0).toUpperCase() + actionService.slice(1);
    const capitalizedReactionService = reactionService.charAt(0).toUpperCase() + reactionService.slice(1);

    const ActionIconComponent = getIconComponent(capitalizedActionService);
    const ReactionIconComponent = getIconComponent(capitalizedReactionService);

    const actionColor = colorMap[capitalizedActionService] || DEFAULT_COLOR;
    const reactionColor = colorMap[capitalizedReactionService] || DEFAULT_COLOR;

    return (
        <div className="applet-detail-page-container">

            <div className="applet-header-banner" style={{ background: actionColor }}>
                <div className="applet-title-section">
                    <h1 className="applet-title">{title}</h1>
                    <p className="applet-description">{description || "Automate your life with this powerful connection."}</p>
                </div>
            </div>

            <div className="applet-body-content">

                <div className="service-flow-container">
                    <div className="flow-card">
                        <div className="flow-status">
                            {isActionConnected ? (
                                <span className="status-connected">Connected <RiCheckFill /></span>
                            ) : (
                                <span className="status-disconnected">Not Connected <RiPlugLine /></span>
                            )}
                        </div>
                        <Link
                            to="/myservices"
                            state={{ service: actionService }}
                            className="flow-link"
                        >
                            <ActionIconComponent className="flow-icon" style={{ color: actionColor }} />
                        </Link>
                        <h3 className="flow-service-name">{actionService}</h3>
                        {!isActionConnected && (
                            <button
                                className="flow-connect-button primary"
                                onClick={() => handleServiceConnection(actionService)}
                            >
                                Connect {actionService}
                            </button>
                        )}
                    </div>

                    <RiArrowRightLine className="flow-arrow" />

                    <div className="flow-card">
                        <div className="flow-status">
                            {isReactionConnected ? (
                                <span className="status-connected">Connected <RiCheckFill /></span>
                            ) : (
                                <span className="status-disconnected">Not Connected <RiPlugLine /></span>
                            )}
                        </div>
                        <Link
                            to="/myservices"
                            state={{ service: reactionService }}
                            className="flow-link"
                        >
                            <ReactionIconComponent className="flow-icon" style={{ color: reactionColor }} />
                        </Link>
                        <h3 className="flow-service-name">{reactionService}</h3>
                        {!isReactionConnected && (
                            <button
                                className="flow-connect-button primary"
                                onClick={() => handleServiceConnection(reactionService)}
                            >
                                Connect {reactionService}
                            </button>
                        )}
                    </div>
                </div>

                <div className="applet-activation-section">
                    <h2 className="activation-title">{isAppletCreated ? 'Applet Created and Active' : 'Create and Activate this Applet'}</h2>

                    <p className="activation-info">
                        {isAppletCreated
                            ? `The Applet "${title}" is running on your account. Manage it on your My Applets page.`
                            : isReadyToActivateApplet
                                ? `Both required services are connected. Click below to create and start the "${title}" Applet.`
                                : "You must connect both services (Action and Reaction) before you can create this Applet."
                        }
                    </p>

                    <button
                        className={`applet-action-btn ${!isReadyToActivateApplet || isAppletCreated ? 'disabled' : ''}`}
                        onClick={handleAppletCreation}
                        disabled={!isReadyToActivateApplet || isAppletCreated}
                    >
                        {isAppletCreated ? 'Applet Already Created' : 'Create & Activate Applet'}
                    </button>
                </div>

            </div>
        </div>
    );
};

export default AppletDetailPage;