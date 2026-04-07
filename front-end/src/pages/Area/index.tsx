import React, { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FaArrowLeftLong, FaPlus, FaTrash } from "react-icons/fa6";
import { TbHexagonNumber1Filled, TbHexagonNumber2Filled } from "react-icons/tb";
import Api from "@/components/Api";
import { iconMap, colorMap, capitalize } from "@/constants/serviceMaps";
import ParameterForm from "@/components/ParameterForm";
import "./style.css";

interface AreaComponent {
    name: string;
    displayName: string;
    description: string;
    serviceName: string;
    id: number;
    parameters: any[];
}

interface Service {
    id: number;
    name: string;
    icon: string;
    color: string;
    requiresOAuth?: boolean;
    action: AreaComponent[];
    reaction: AreaComponent[];
}

interface ServiceStatus extends Service {
    isConnected: boolean;
    authUrl: string;
}

interface SelectedReaction {
    serviceId: number;
    serviceName: string;
    reactionName: string | null;
    reactionId: number | null;
    parameterValues: Record<string, any>;
    availableReactions: AreaComponent[];
    isLoading: boolean;
    loadError: boolean;
}

type LocationState = {
    title?: string;
    color?: string;
    icon?: string;
    serviceId?: number | null;
};

const DEFAULT_COLOR = "#6C63FF";

const mapParameterType = (backendType: string): 'text' | 'number' | 'boolean' | 'select' => {
    const lowerType = backendType.toLowerCase();
    if (lowerType === 'string') return 'text';
    if (lowerType === 'number' || lowerType === 'integer') return 'number';
    if (lowerType === 'boolean' || lowerType === 'bool') return 'boolean';
    if (lowerType === 'enum' || lowerType === 'select') return 'select';
    return 'text';
};

const Area: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const {
        title: initialTitle,
        color: initialColor,
        serviceId: initialServiceId
    } = (location.state as LocationState) || {};

    const [selectedActionService, setSelectedActionService] = useState<string | null>(initialTitle || null);
    const [selectedActionServiceId, setSelectedActionServiceId] = useState<number | null>(initialServiceId || null);
    const [selectedActionName, setSelectedActionName] = useState<string | null>(null);
    const [availableActions, setAvailableActions] = useState<AreaComponent[]>([]);
    const [actionsLoadError, setActionsLoadError] = useState(false);
    const [isActionsLoading, setIsActionsLoading] = useState(false);

    // Multiple reactions support
    const [reactions, setReactions] = useState<SelectedReaction[]>([]);
    const [currentReactionIndex, setCurrentReactionIndex] = useState<number | null>(null);

    const [allServices, setAllServices] = useState<ServiceStatus[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState<'action' | 'reaction'>('action');
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoadingServices, setIsLoadingServices] = useState(true);

    const [currentUserId, setCurrentUserId] = useState<number | null>(null);
    
    const [actionParameterValues, setActionParameterValues] = useState<Record<string, any>>({});

    const actionServiceIconName = selectedActionService ? capitalize(selectedActionService) : null;
    const actionServiceColor = (actionServiceIconName ? colorMap[actionServiceIconName] : initialColor) || DEFAULT_COLOR;
    const ActionIcon = actionServiceIconName ? (iconMap as any)[actionServiceIconName] : null;

    const confirmButtonColor = selectedActionService ? actionServiceColor : DEFAULT_COLOR;

    const getServiceConnectionStatus = (serviceName: string | null): ServiceStatus | undefined => {
        if (!serviceName) return undefined;
        return allServices.find(s => capitalize(s.name) === capitalize(serviceName));
    };

    const selectedActionServiceObject = getServiceConnectionStatus(selectedActionService);

    const handleConnectService = (service: ServiceStatus) => {
        if (service.requiresOAuth === false) {
            return;
        }
        const servicePath = service.name.toLowerCase();
        const authCallback = encodeURIComponent(window.location.href);
        window.location.href = `${import.meta.env.VITE_BACKEND_ADDRESS}/${servicePath}/auth/service?AuthCallback=${authCallback}`;
    };

    useEffect(() => {
        const fetchData = async () => {
            try {
                const userResponse = await Api.get("/user/me");
                setCurrentUserId(userResponse.data.id);

                // Get connected providers from both OAuth login and service connections
                const userOauthNames = userResponse.data.oauth.map((o: { name: string }) => capitalize(o.name));
                const userServiceProviders = userResponse.data.service.map((s: { provider: string }) => capitalize(s.provider));
                const allConnectedProviders = [...new Set([...userOauthNames, ...userServiceProviders])];

                const servicesResponse = await Api.get("/services");
                const services: ServiceStatus[] = servicesResponse.data.map((s: Service) => ({
                    ...s,
                    isConnected: s.requiresOAuth === false ? true : allConnectedProviders.includes(capitalize(s.name)),
                    authUrl: `${import.meta.env.VITE_BACKEND_ADDRESS}/${s.name.toLowerCase()}/auth/service`
                }));
                setAllServices(services);

                if (initialTitle) {
                    const initialService = services.find(s => capitalize(s.name) === capitalize(initialTitle));
                    if (initialService) {
                        setSelectedActionServiceId(initialService.id);
                        setSelectedActionService(initialService.name);
                    }
                }

            } catch (error) {
                console.error("Error fetching initial data:", error);
            } finally {
                setIsLoadingServices(false);
            }
        };
        fetchData();
    }, [initialTitle]);

    const fetchActions = useCallback(async (serviceId: number) => {
        setIsActionsLoading(true);
        setActionsLoadError(false);
        try {
            const response = await Api.get(`/services/${serviceId}/actions`);
            setAvailableActions(response.data);
            setSelectedActionName(null);
        } catch (error) {
            console.error("Error fetching actions:", error);
            setActionsLoadError(true);
            setAvailableActions([]);
        } finally {
            setIsActionsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (selectedActionServiceId) {
            fetchActions(selectedActionServiceId);
        } else {
            setAvailableActions([]);
            setSelectedActionName(null);
        }
    }, [selectedActionServiceId, fetchActions]);

    const fetchReactionsForIndex = useCallback(async (serviceId: number, index: number) => {
        setReactions(prev => prev.map((r, i) => 
            i === index ? { ...r, isLoading: true, loadError: false } : r
        ));
        try {
            const response = await Api.get(`/services/${serviceId}/reactions`);
            setReactions(prev => prev.map((r, i) => 
                i === index ? { ...r, availableReactions: response.data, isLoading: false, reactionName: null } : r
            ));
        } catch (error) {
            console.error("Error fetching reactions:", error);
            setReactions(prev => prev.map((r, i) => 
                i === index ? { ...r, loadError: true, isLoading: false, availableReactions: [] } : r
            ));
        }
    }, []);

    const handleSelectService = (serviceName: string, serviceId: number) => {
        if (modalMode === 'action') {
            setSelectedActionService(serviceName);
            setSelectedActionServiceId(serviceId);
            setSelectedActionName(null);
        } else if (currentReactionIndex !== null) {
            // Update existing reaction
            setReactions(prev => prev.map((r, i) => 
                i === currentReactionIndex ? {
                    ...r,
                    serviceId,
                    serviceName,
                    reactionName: null,
                    reactionId: null,
                    parameterValues: {},
                    availableReactions: [],
                    isLoading: false,
                    loadError: false
                } : r
            ));
            // Fetch reactions for this service
            fetchReactionsForIndex(serviceId, currentReactionIndex);
        }
        setShowModal(false);
        setSearchQuery('');
        setCurrentReactionIndex(null);
    };

    const addNewReaction = () => {
        const newReaction: SelectedReaction = {
            serviceId: 0,
            serviceName: '',
            reactionName: null,
            reactionId: null,
            parameterValues: {},
            availableReactions: [],
            isLoading: false,
            loadError: false
        };
        setReactions(prev => [...prev, newReaction]);
        setCurrentReactionIndex(reactions.length);
        setModalMode('reaction');
        setShowModal(true);
    };

    const removeReaction = (index: number) => {
        setReactions(prev => prev.filter((_, i) => i !== index));
    };

    const updateReactionName = (index: number, reactionName: string) => {
        const reaction = reactions[index];
        const selectedReaction = reaction.availableReactions.find(r => r.name === reactionName);
        setReactions(prev => prev.map((r, i) => 
            i === index ? { 
                ...r, 
                reactionName, 
                reactionId: selectedReaction?.id || null,
                parameterValues: {} 
            } : r
        ));
    };

    const updateReactionParameterValues = (index: number, paramName: string, value: any) => {
        setReactions(prev => prev.map((r, i) => 
            i === index ? { 
                ...r, 
                parameterValues: { ...r.parameterValues, [paramName]: value } 
            } : r
        ));
    };

    const filteredServices = allServices.filter(service =>
        capitalize(service.name).toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleCreateAutomation = async (e: React.MouseEvent<HTMLElement>) => {
        e.preventDefault();

        // Check action is selected and connected
        if (!selectedActionServiceObject?.isConnected || !selectedActionName) {
            alert("Please ensure the action service is connected and an Action is selected.");
            return;
        }

        // Check all reactions are valid
        if (reactions.length === 0) {
            alert("Please add at least one reaction.");
            return;
        }

        for (let i = 0; i < reactions.length; i++) {
            const reaction = reactions[i];
            const reactionServiceObject = getServiceConnectionStatus(reaction.serviceName);
            if (!reactionServiceObject?.isConnected) {
                alert(`Please connect the service for reaction ${i + 1} (${reaction.serviceName}).`);
                return;
            }
            if (!reaction.reactionName || !reaction.reactionId) {
                alert(`Please select a reaction for reaction ${i + 1}.`);
                return;
            }
        }

        if (currentUserId === null) {
            alert("Error: User ID not found. Please reload the page.");
            return;
        }

        const selectedAction = availableActions.find(a => a.name === selectedActionName);

        if (!selectedAction) {
            alert("Error: Selected Action not found in available list.");
            return;
        }

        const actionId = selectedAction.id;

        // Build reactions array
        const reactionsPayload = reactions.map(r => ({
            reactionId: r.reactionId!,
            reactionConfig: r.parameterValues
        }));

        // Build name from action and all reactions
        const reactionNames = reactions.map(r => {
            const reactionData = r.availableReactions.find(ar => ar.name === r.reactionName);
            return reactionData?.displayName || r.reactionName;
        }).join(' + ');
        const reactionServices = [...new Set(reactions.map(r => r.serviceName))].join(', ');

        const newAreaPayload = {
            name: `${selectedAction.displayName} -> ${reactionNames}`,
            description: `Automation that connects ${selectedActionService} and ${reactionServices}.`,
            actionConfig: actionParameterValues,
            actionId: actionId,
            reactions: reactionsPayload
        };

        try {
            await Api.post("/user/areas", newAreaPayload);
            alert("Automation created successfully!");
            navigate('/myapplets');
        } catch (error: any) {
            console.error("Error creating automation:", error);
            alert(`Failed to create automation: ${error.response?.data?.message || 'Server error'}`);
        }
    };

    const getActionOptionsText = () => {
        if (!selectedActionServiceId) return "Select a Service first.";
        if (isActionsLoading) return "Loading Actions...";
        if (actionsLoadError) return "Error loading actions. Check API connection.";
        if (availableActions.length === 0) return "No Actions available for this service.";
        return "Choose an Action...";
    };

    const getReactionOptionsText = (reaction: SelectedReaction) => {
        if (!reaction.serviceId) return "Select a Service first.";
        if (reaction.isLoading) return "Loading Reactions...";
        if (reaction.loadError) return "Error loading reactions. Check API connection.";
        if (reaction.availableReactions.length === 0) return "No Reactions available for this service.";
        return "Choose a Reaction...";
    };

    const renderActionContent = () => {
        if (selectedActionService) {
            const isConnected = selectedActionServiceObject?.isConnected;

            return (
                <>
                    <div className="ServiceInfoFlex">
                        <div className="ServiceInfoGroup">
                            {ActionIcon && <ActionIcon size={50} color={actionServiceColor} />}
                            <h3 style={{ color: actionServiceColor}}>{actionServiceIconName}</h3>
                            {!isConnected && <span style={{ color: 'red', fontSize: 'small' }}>(Not Connected)</span>}
                        </div>
                        <button
                            className="ChangeServiceBtn"
                            onClick={() => {
                                setModalMode('action');
                                setShowModal(true);
                            }}
                        >
                            Change Service
                        </button>
                    </div>

                    {!isConnected && (
                        <div className="ConnectionRequiredCard" style={{ borderColor: actionServiceColor }}>
                            <p>You must connect your {actionServiceIconName} account to use its Actions.</p>
                            <button
                                className="ConnectServiceBtn"
                                style={{ background: actionServiceColor }}
                                onClick={() => handleConnectService(selectedActionServiceObject!)}
                            >
                                Connect {actionServiceIconName}
                            </button>
                        </div>
                    )}

                    <select
                        className="SelectBox"
                        style={{ borderColor: actionServiceColor }}
                        value={selectedActionName || ""}
                        onChange={(e) => {
                            setSelectedActionName(e.target.value);
                            setActionParameterValues({}); 
                        }}
                        disabled={!selectedActionServiceId || isActionsLoading || availableActions.length === 0 || actionsLoadError}
                    >
                        <option value="" disabled={true}>
                            {getActionOptionsText()}
                        </option>
                        {availableActions.map((action) => (
                            <option key={action.name} value={action.name}>
                                {action.displayName}
                            </option>
                        ))}
                    </select>

                    {selectedActionName && (() => {
                        const selectedAction = availableActions.find(a => a.name === selectedActionName);
                        if (selectedAction && selectedAction.parameters && selectedAction.parameters.length > 0) {
                            const mappedParameters = selectedAction.parameters.map(param => ({
                                ...param,
                                type: mapParameterType(param.type)
                            }));
                            return (
                                <ParameterForm
                                    parameters={mappedParameters}
                                    values={actionParameterValues}
                                    onChange={(name: string, value: any) => {
                                        setActionParameterValues(prev => ({
                                            ...prev,
                                            [name]: value
                                        }));
                                    }}
                                    color={actionServiceColor}
                                />
                            );
                        }
                        return null;
                    })()}
                </>
            );
        }

        return (
            <button
                className="SelectServiceBtn SelectServiceBtn-neutral"
                onClick={() => {
                    setModalMode('action');
                    setShowModal(true);
                }}
            >
                Choose an Action Service
            </button>
        );
    };

    const renderReactionCard = (reaction: SelectedReaction, index: number) => {
        const reactionServiceIconName = reaction.serviceName ? capitalize(reaction.serviceName) : null;
        const reactionColor = (reactionServiceIconName ? colorMap[reactionServiceIconName] : "#e5e7eb") || "#e5e7eb";
        const ReactionIcon = reactionServiceIconName ? (iconMap as any)[reactionServiceIconName] : null;
        const reactionServiceObject = getServiceConnectionStatus(reaction.serviceName);
        const isConnected = reactionServiceObject?.isConnected;

        if (reaction.serviceName) {
            return (
                <div className="ActionCard ReactionCard" style={{ borderColor: reactionColor }} key={index}>
                    <div className="ReactionCardHeader">
                        <span className="ReactionNumber" style={{ color: reactionColor }}>
                            Reaction {index + 1}
                        </span>
                        {reactions.length > 1 && (
                            <button 
                                className="RemoveReactionBtn" 
                                onClick={() => removeReaction(index)}
                                aria-label="Remove reaction"
                            >
                                <FaTrash />
                            </button>
                        )}
                    </div>
                    <div className="ServiceInfoFlex">
                        <div className="ServiceInfoGroup">
                            {ReactionIcon && <ReactionIcon size={50} color={reactionColor} />}
                            <h3 style={{ color: reactionColor }}>{reactionServiceIconName}</h3>
                            {!isConnected && <span style={{ color: 'red', fontSize: 'small' }}>(Not Connected)</span>}
                        </div>
                        <button
                            className="ChangeServiceBtn"
                            onClick={() => {
                                setCurrentReactionIndex(index);
                                setModalMode('reaction');
                                setShowModal(true);
                            }}
                        >
                            Change Service
                        </button>
                    </div>

                    {!isConnected && (
                        <div className="ConnectionRequiredCard" style={{ borderColor: reactionColor }}>
                            <p>You must connect your {reactionServiceIconName} account to use its Reactions.</p>
                            <button
                                className="ConnectServiceBtn"
                                style={{ background: reactionColor }}
                                onClick={() => handleConnectService(reactionServiceObject!)}
                            >
                                Connect {reactionServiceIconName}
                            </button>
                        </div>
                    )}

                    <select
                        className="SelectBox"
                        style={{ borderColor: reactionColor }}
                        value={reaction.reactionName || ""}
                        onChange={(e) => updateReactionName(index, e.target.value)}
                        disabled={!reaction.serviceId || reaction.isLoading || reaction.availableReactions.length === 0 || reaction.loadError}
                    >
                        <option value="" disabled={true}>
                            {getReactionOptionsText(reaction)}
                        </option>
                        {reaction.availableReactions.map((r) => (
                            <option key={r.name} value={r.name}>
                                {r.displayName}
                            </option>
                        ))}
                    </select>

                    {reaction.reactionName && (() => {
                        const selectedReaction = reaction.availableReactions.find(r => r.name === reaction.reactionName);
                        if (selectedReaction && selectedReaction.parameters && selectedReaction.parameters.length > 0) {
                            const mappedParameters = selectedReaction.parameters.map(param => ({
                                ...param,
                                type: mapParameterType(param.type)
                            }));
                            return (
                                <ParameterForm
                                    parameters={mappedParameters}
                                    values={reaction.parameterValues}
                                    onChange={(name: string, value: any) => {
                                        updateReactionParameterValues(index, name, value);
                                    }}
                                    color={reactionColor}
                                />
                            );
                        }
                        return null;
                    })()}
                </div>
            );
        }

        return null;
    };

    // Check if automation is ready (action selected and at least one complete reaction)
    const isAutomationReady = selectedActionServiceObject?.isConnected && 
        selectedActionName && 
        reactions.length > 0 && 
        reactions.every(r => {
            const reactionServiceObject = getServiceConnectionStatus(r.serviceName);
            return reactionServiceObject?.isConnected && r.reactionName && r.reactionId;
        });

    return (
        <div className="AreaPage">
            <div className="AreaHeader" style={{ background: actionServiceColor }}>
                <button className="BackBtn" onClick={() => navigate(-1)} aria-label="Back">
                    <FaArrowLeftLong />
                </button>
                <h1 className="AreaTitle">Create your Automation</h1>
                <p className="AreaSubtitle">Choose an Action and Reactions to connect your services</p>
            </div>
            <div className="AreaBody">
                <section className="AreaSection">
                    <h2 style={{ color: actionServiceColor }}>
                        <TbHexagonNumber1Filled /> IF: Choose your Action
                    </h2>
                    <div className="ActionCard" style={{ borderColor: actionServiceColor }}>
                        {renderActionContent()}
                    </div>
                </section>

                <section className="AreaSection">
                    <h2 style={{ color: reactions.length > 0 && reactions[0].serviceName ? 
                        (colorMap[capitalize(reactions[0].serviceName)] || "#10B981") : "#10B981" }}>
                        <TbHexagonNumber2Filled /> THEN: Choose your Reaction(s)
                    </h2>
                    
                    {reactions.map((reaction, index) => renderReactionCard(reaction, index))}
                    
                    <button
                        className="AddReactionBtn"
                        onClick={addNewReaction}
                    >
                        <FaPlus /> Add {reactions.length === 0 ? 'a' : 'another'} Reaction
                    </button>
                </section>

                <div className="AreaFooter">
                    <button
                        type="button"
                        className="ConfirmBtn"
                        style={{
                            background: confirmButtonColor,
                            opacity: isAutomationReady ? 1 : 0.6,
                            cursor: "pointer"
                        }}
                        onClick={handleCreateAutomation}
                    >
                        Create Automation
                    </button>
                </div>
            </div>
            {showModal && (
                <div className="ModalOverlay" onClick={() => { setShowModal(false); setCurrentReactionIndex(null); }}>
                    <div className="ModalContent" onClick={(e) => e.stopPropagation()}>
                        <h2>Select a Service for your {modalMode === 'action' ? 'Action' : 'Reaction'}</h2>
                        <input
                            type="text"
                            className="SearchInput"
                            placeholder="Search for a service..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        <div className="ModalGrid">
                            {isLoadingServices ? (
                                <p>Loading services...</p>
                            ) : filteredServices
                                .map((service) => {
                                    const capitalizedName = capitalize(service.name);
                                    const Icon = (iconMap as any)[capitalizedName] || FaArrowLeftLong;
                                    const color = (colorMap as any)[capitalizedName] || DEFAULT_COLOR;

                                    return (
                                        <button
                                            key={service.id}
                                            className="ServiceBtn"
                                            onClick={() => handleSelectService(service.name, service.id)}
                                            style={{ opacity: service.isConnected ? 1 : 0.6 }}
                                        >
                                            <Icon size={36} color={color} />
                                            <span>{capitalizedName}</span>
                                            {!service.isConnected && (
                                                <span className="ConnectionStatusTag" style={{ color: 'red', fontSize: 'small' }}>
                                                    (Not Connected)
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Area;