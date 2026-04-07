import React, { useEffect } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import App from "@/App";

const AuthRedirect: React.FC = () => {
    const { isAuthenticated, checkAuth } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();

    useEffect(() => {
        const success = searchParams.get('success');
        if (success === 'true') {
            console.log('🔄 OAuth success detected, refreshing auth...');
            setSearchParams(new URLSearchParams());
            checkAuth();
        }
    }, [searchParams, setSearchParams, checkAuth]);

    if (isAuthenticated) {
        return <Navigate to="/explore" replace />;
    }

    return <App />;
};

export default AuthRedirect;