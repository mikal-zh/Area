import { useState } from "react";
import { Link } from "react-router-dom";

import "./style.css";
import Api from "@/components/Api";

export default function Register() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");

    const handleRegister = async (e: React.MouseEvent<HTMLButtonElement> | React.FormEvent<HTMLFormElement>) => {
        if (e && 'preventDefault' in e) {
            e.preventDefault();
        }

        setError("");
        if (password !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }
        try {
            const response = await Api.post("/register", {
                email: email,
                password: password,
            });
            if (response.status === 201) {
                return window.location.href = "/login";
            } else {
                setError(response.data.message);
            }
        } catch (err) {
            console.error(err);
            setError("Registration failed. Try again.");
        }
    };

    const handleOauthLogin = (provider: string) => {
        const backendUrl = import.meta.env.VITE_BACKEND_ADDRESS;
        window.open(`${backendUrl}/${provider}/auth`, "OAuth");
    };

    return (
        <div className="register-page">
            <div className="register-container">
                <h1 className="register-title">
                    Register
                </h1>
                <input
                    type="email"
                    placeholder="Email"
                    className="register-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
                <input
                    type="password"
                    placeholder="Password"
                    className="register-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
                <input
                    type="password"
                    placeholder="Confirm Password"
                    className="register-input"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                />
                {
                    error && (
                    <p style={{ color: "red", marginBottom: "1rem" }}>
                        {error}
                    </p>
                    )
                }
                <button className="register-button" onClick={handleRegister}>
                    Register
                </button>
                <p className="register-separator">
                    or continue with
                </p>
                <div className="social-buttons">
                    <button className="social-button google" onClick={() => handleOauthLogin("google")}>
                        Google
                    </button>
                    <button className="social-button discord" onClick={() => handleOauthLogin("discord")}>
                        Discord
                    </button>
                    <button className="social-button github" onClick={() => handleOauthLogin("github")}>
                        Github
                    </button>
                    <button className="social-button twitch" onClick={() => handleOauthLogin("twitch")}>
                        Twitch
                    </button>
                    <button className="social-button reddit" onClick={() => handleOauthLogin("reddit")}>
                        Reddit
                    </button>
                </div>
                <p className="register-text">
                    Already have an account ?
                    <Link to="/login">
                        <button className="signin-button">
                            Login
                        </button>
                    </Link>
                </p>
            </div>
        </div>
    );
}