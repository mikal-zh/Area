import React from 'react';
import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

interface PublicOnlyRouteProps {
    element: ReactNode;
}

const PublicOnlyRoute: React.FC<PublicOnlyRouteProps> = ({ element }) => {
    const { isAuthenticated } = useAuth();

    if (isAuthenticated) {
        return <Navigate to="/" replace />;
    }

    return <>{element}</>;
};

export default PublicOnlyRoute;