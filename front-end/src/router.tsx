import { createBrowserRouter, Outlet, Navigate, useMatches } from "react-router-dom"
import { useEffect } from 'react';

interface MyRouteHandle {
    title?: string;
}

import Login from "@/pages/Login"
import Register from "@/pages/Register"
import Explore from "@/pages/Explore"
import ServicePage from "@/pages/ServicePage"
import Area from "@/pages/Area"
import MyApplets from "@/pages/MyAppelets"
import MyServices from "@/pages/MyServices"
import ProfilePage from "@/pages/ProfilePage"
import AppletDetailPage from "@/pages/AppletDetailPage"

import Header from "@/components/Header"
import Footer from "@/components/Footer/Footer"
import AuthRedirect from "@/components/AuthRedirect" 
import ProtectedRoute from "@/components/ProtectedRoute"
import PublicOnlyRoute from "@/components/PublicOnlyRoute"


function Layer() {
    const matches = useMatches() as { handle: MyRouteHandle }[];
    
    const currentRoute = matches[matches.length - 1]; 
    const pageTitle = currentRoute?.handle?.title || "Home";

    useEffect(() => {
        document.title = `${pageTitle} - AREA`;
    }, [pageTitle]);

    return (
        <div>
            <header>
                <Header />
            </header>
            <main>
                <Outlet />
            </main>
            <footer>
                <Footer />
            </footer>
        </div>
    );
}

const router = createBrowserRouter([
    {
        path: "/",
        Component: Layer,
        children: [
            {
                index: true,
                element: <AuthRedirect />,
                handle: { title: "Home" }, 
            },
            { 
                path: "login", 
                element: <PublicOnlyRoute element={<Login />} />,
                handle: { title: "Login" },
            },
            { 
                path: "register", 
                element: <PublicOnlyRoute element={<Register />} />,
                handle: { title: "Register" },
            },
            { 
                path: "explore", 
                Component: Explore,
                handle: { title: "Explore" },
            },
            { 
                path: "servicepage", 
                Component: ServicePage,
                handle: { title: "Service" },
            },
            { 
                path: "applet-detail/:id", 
                Component: AppletDetailPage,
                handle: { title: "Applet" },
            },
            { 
                path: "area", 
                element: <ProtectedRoute element={<Area />} />,
                handle: { title: "Create" },
            },
            { 
                path: "myapplets", 
                element: <ProtectedRoute element={<MyApplets />} />, 
                handle: { title: "My Applets" },
            },
            { 
                path: "myservices", 
                element: <ProtectedRoute element={<MyServices />} />, 
                handle: { title: "My Services" },
            },
            { 
                path: "profile", 
                element: <ProtectedRoute element={<ProfilePage />} />, 
                handle: { title: "Profile" },
            },
            {
                path: "*",
                element: <Navigate to="/" replace />,
                handle: { title: "Error 404" },
            }
        ],
    },
]);

export default router;