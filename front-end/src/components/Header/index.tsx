import { Link, useLocation, useNavigate } from "react-router-dom";
import React, { useState, useEffect, useRef } from "react";
import "./style.css";
import { useAuth } from "@/contexts/AuthContext";
import Logo from "@/assets/Logo_Area_White.png";
import { FaUserCircle } from "react-icons/fa";

const Header: React.FC = () => {
    const [menuOpen, setMenuOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();
    const { isAuthenticated, logout } = useAuth();

    const profileRef = useRef<HTMLDivElement>(null);

    const isAuthPage =
        location.pathname === "/login" || location.pathname === "/register";

    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth >= 768) {
                setMenuOpen(false);
            }
        };

        const handleClickOutside = (e: MouseEvent) => {
            if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
                setProfileOpen(false);
            }
        };

        window.addEventListener("resize", handleResize);
        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            window.removeEventListener("resize", handleResize);
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const handleLogout = async () => {
        await logout();
        navigate("/");
    };

    return (
        <header className="header">
            <Link to="/">
                <img src={Logo} alt="Logo" className="logo" />
            </Link>
            {!isAuthenticated && !isAuthPage && (
                <nav className="nav desktop-nav">
                    <Link to="/explore" className="nav-link">Explore</Link>
                    <Link to="/login" className="nav-link">Log in</Link>
                    <Link to="/register" className="primary-btn">Get started</Link>
                </nav>
            )}
            {isAuthenticated && (
                <nav className="nav desktop-nav">
                    <div className="profile-container" ref={profileRef}>
                        <button
                            className="profile-icon"
                            onClick={() => setProfileOpen(!profileOpen)}
                            aria-label="User menu"
                        >
                            <FaUserCircle size={36} />
                        </button>

                        {profileOpen && (
                            <div className="profile-menu">
                                <Link to="/profile" className="profile-item">Profile</Link>
                                <Link to="/area" className="profile-item">Create</Link>
                                <Link to="/myservices" className="profile-item">Services</Link>
                                <Link to="/myapplets" className="profile-item">Applets</Link>
                                <button onClick={handleLogout} className="profile-item logout">
                                    Log out
                                </button>
                            </div>
                        )}
                    </div>
                </nav>
            )}
            {!isAuthenticated && !isAuthPage && (
                <>
                    <button
                        className="hamburger"
                        onClick={() => setMenuOpen(!menuOpen)}
                        aria-label="Toggle menu"
                    >
                        ☰
                    </button>
                    {menuOpen && (
                        <div className="mobile-menu">
                            <div className="mobile-links">
                                <Link to="/explore" onClick={() => setMenuOpen(false)} className="nav-link">Explore</Link>
                                <Link to="/login" onClick={() => setMenuOpen(false)} className="nav-link">Log in</Link>
                                <Link to="/register" className="primary-btn" onClick={() => setMenuOpen(false)}>Get started</Link>
                            </div>
                        </div>
                    )}
                </>
            )}

            {isAuthenticated && (
                <>
                    <button
                        className="hamburger"
                        onClick={() => setMenuOpen(!menuOpen)}
                        aria-label="Toggle menu"
                    >
                        ☰
                    </button>
                    {menuOpen && (
                        <div className="mobile-menu">
                            <div className="mobile-links">
                                <Link to="/profile" onClick={() => setMenuOpen(false)} className="nav-link">Profile</Link>
                                <Link to="/area" onClick={() => setMenuOpen(false)} className="nav-link">Create</Link>
                                <Link to="/myservices" onClick={() => setMenuOpen(false)} className="nav-link">Services</Link>
                                <Link to="/myapplets" onClick={() => setMenuOpen(false)} className="nav-link">Applets</Link>
                                <button onClick={handleLogout} className="primary-btn" style={{ marginTop: "10px" }}>
                                    Log out
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </header>
    );
};

export default Header;