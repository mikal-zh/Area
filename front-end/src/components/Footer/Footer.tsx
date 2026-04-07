import { Link } from "react-router-dom";
import React, { useState } from "react";
import { IoLogoAndroid } from "react-icons/io";

import "./style.css";
import ApkModal from "@/components/ApkModal";
import LogoWhite from "@/assets/Logo_Area_White.png";
import { useAuth } from "@/contexts/AuthContext";

const Footer: React.FC = () => {
    const [apkModalOpen, setApkModalOpen] = useState(false);
    const { isAuthenticated } = useAuth();

    return (
        <>
            <ApkModal isOpen={apkModalOpen} onClose={() => setApkModalOpen(false)} />
            <footer className="Fullfooter">
                <div className="Footer">
                    <div className="footer_left">
                        <img src={LogoWhite} alt="Area Logo" className="logoFooter" />
                        <p className="footer_description">
                            Automate your actions easily with Area.
                        </p>
                    </div>
                    <div className="footer_middle">
                        <div className="footer_column">
                            <div className="FooterTitle">Navigation</div>
                            <ul className="ProjectUL">
                                <li>
                                    <Link to="/" className="LinkFooter">Home</Link>
                                </li>
                                <li>
                                    <Link to="/explore" className="LinkFooter">Explore</Link>
                                </li>
                            </ul>
                        </div>
                        <div className="footer_column">
                            <div className="FooterTitle">Account</div>
                            <ul className="ProjectUL">
                                {isAuthenticated ? (
                                    <>
                                        <li>
                                            <Link to="/profile" className="LinkFooter">Profile</Link>
                                        </li>
                                        <li>
                                            <Link to="/myapplets" className="LinkFooter">My Applets</Link>
                                        </li>
                                    </>
                                ) : (
                                    <>
                                        <li>
                                            <Link to="/login" className="LinkFooter">Login</Link>
                                        </li>
                                        <li>
                                            <Link to="/register" className="LinkFooter">Register</Link>
                                        </li>
                                    </>
                                )}
                            </ul>
                        </div>
                        <div className="footer_column">
                            <div className="FooterTitle">Information</div>
                            <ul className="ProjectUL">
                                <li>
                                    <Link to="/" className="LinkFooter">Legal Notice</Link>
                                </li>
                                <li>
                                    <Link to="/" className="LinkFooter">Privacy Policy</Link>
                                </li>
                                <li>
                                    <Link to="/" className="LinkFooter">Terms of Use</Link>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
                <div className="footer_bottom_button">
                    <button
                        className="mobile-version-btn"
                        onClick={() => setApkModalOpen(true)}
                    >
                        <span className="btn-icon"><IoLogoAndroid /></span>
                        <span className="btn-text">Install Application</span>
                    </button>
                </div>
                <div className="endfooter">
                    © {new Date().getFullYear()} Area. All rights reserved.
                </div>
            </footer>
        </>
    );
};

export default Footer;