import { useState } from "react"
import { Link } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"

import "./style.css"
import Api from "@/components/Api"

export default function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const { checkAuth } = useAuth();

    const handleLogin = async (e: React.MouseEvent<HTMLButtonElement> | React.FormEvent<HTMLFormElement>) => {
        if (e && 'preventDefault' in e) {
            e.preventDefault();
        }

        setError("");
        try {
            const response = await Api.post("/login", {
                email: email,
                password: password,
            });

            if (response.status === 200) {
                await checkAuth();
                return window.location.href = "/";
            } else {
                setError(response.data.message);
            }
        } catch (err) {
            console.error(err);
            setError("Email or Password incorrect");
        }
    };

    const handleOauthLogin = (provider: string) => {
        const backendUrl = import.meta.env.VITE_BACKEND_ADDRESS;
        const oauthWindow = window.open(`${backendUrl}/${provider}/auth`, "OAuth", "width=500,height=600");

        const checkClosed = setInterval(() => {
            if (oauthWindow?.closed) {
                clearInterval(checkClosed);
                checkAuth().then(() => {
                    window.location.href = "/";
                });
            }
        }, 1000);
    };

    return (
        <div className="login-page">
            <div className="login-container">
                <h1 className="login-title">
                    Log in
                </h1>
                <input
                    type="email"
                    placeholder="Email"
                    className="login-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
                <input
                    type="password"
                    placeholder="Password"
                    className="login-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
                {
                    error &&
                    <p style={{ color: "red", marginBottom: "1rem" }}>
                        {error}
                    </p>
                }
                <button className="login-button" onClick={handleLogin}>
                    Login
                </button>
                <p className="login-separator">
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
                <p className="signup-text">
                    Don't have an account?
                    <Link to="/register">
                        <button className="signup-button">
                            Sign up
                        </button>
                    </Link>
                </p>
            </div>
        </div>
    );
}