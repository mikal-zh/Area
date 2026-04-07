import { createContext, useContext, useState, useEffect, type ReactNode, useCallback } from 'react';
import Api from '@/components/Api';

interface ServiceConnection {
    id: number;
    serviceId: number;
    provider: string;
}

interface OauthConnection {
    id: number;
    name: string;
}

interface User {
    id: number;
    email: string;
    oauth?: OauthConnection[];
    service?: ServiceConnection[];
    createdAt?: string;
    updatedAt?: string;
}

interface AuthContextType {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    error: string | null;
    checkAuth: () => Promise<void>;
    logout: () => Promise<void>;
    refreshUserServices: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

let authCheckInProgress = false;

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const checkAuth = useCallback(async () => {
        if (authCheckInProgress) {
            return;
        }

        authCheckInProgress = true;
        setIsLoading(true);
        setError(null);

        try {
            const response = await Api.get<User>('/user/me');
            if (response.data && response.data.id) {
                setUser(response.data);
            } else {
                setUser(null);
            }
        } catch (err: any) {
            if (err?.response?.status !== 401) {
                console.error('Auth check failed:', err);
                setError('Failed to verify authentication');
            }
            setUser(null);
        } finally {
            setIsLoading(false);
            authCheckInProgress = false;
        }
    }, []);

    const logout = useCallback(async () => {
        setIsLoading(true);
        try {
            await Api.post('/logout');
        } catch (err) {
            console.error('Logout error:', err);
        } finally {
            setUser(null);
            setError(null);
            setIsLoading(false);
        }
    }, []);

    const refreshUserServices = useCallback(async () => {
        if (!user) return;

        try {
            const response = await Api.get<User>('/user/me');
            if (response.data && response.data.id) {
                setUser(response.data);
            }
        } catch (err) {
            console.error('Failed to refresh user services:', err);
        }
    }, [user]);

    useEffect(() => {
        checkAuth();
    }, [checkAuth]);

    const value: AuthContextType = {
        user,
        isAuthenticated: !!user,
        isLoading,
        error,
        checkAuth,
        logout,
        refreshUserServices,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
