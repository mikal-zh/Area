import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import Api from '@/components/Api';
import { useNavigate } from 'react-router-dom';
import { RiMailLine, RiLogoutBoxRLine, RiLockPasswordLine, RiSave3Line } from 'react-icons/ri';

import './style.css';

const ProfilePage: React.FC = () => {
    const { user, isLoading, logout } = useAuth();
    const navigate = useNavigate();
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmNewPassword, setConfirmNewPassword] = useState('');
    const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
    const [isEditingPassword, setIsEditingPassword] = useState(false);


    const handleLogout = async () => {
        const isConfirmed = window.confirm("Are you sure you want to log out?");

        if (isConfirmed) {
            await logout();
            window.location.href = '/';
        }
    };

    const handlePasswordUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        setPasswordMessage(null);

        if (newPassword !== confirmNewPassword) {
            setPasswordMessage('Error: New passwords do not match.');
            return;
        }

        if (newPassword.length < 8) {
            setPasswordMessage('Error: New password must be at least 8 characters long.');
            return;
        }

        try {
            await Api.post(`/users/change_password`, {
                old_password: oldPassword,
                new_password: newPassword,
            });

            setOldPassword('');
            setNewPassword('');
            setConfirmNewPassword('');
            setPasswordMessage('Password updated successfully! Please log in again to confirm. ✅');
            setIsEditingPassword(false);

        } catch (error: any) {
            const errorMessage = error.response?.data?.message || 'Failed to update password. Check your old password.';
            setPasswordMessage(`Error: ${errorMessage}`);
        }
    };

    if (isLoading) {
        return (
            <div className="profile-page-container">
                <div className="profile-loading-card">Loading user data...</div>
            </div>
        );
    }

    if (!user) {
        navigate('/login');
        return null;
    }

    return (
        <div className="profile-page-container">
            <div className="profile-header-background">
                <div className="profile-header-content">
                    <div className="profile-avatar">
                        {user.email ? user.email[0].toUpperCase() : 'U'}
                    </div>
                    <h1 className="profile-name">{user.email || 'User Profile'}</h1>
                </div>
            </div>

            <div className="profile-body-content">
                <div className="profile-info-section">
                    <h2 className="profile-section-title">
                        Account Information
                    </h2>
                    <div className="profile-info-card">
                        <RiMailLine className="info-icon" />
                        <div className="info-details">
                            <span className="info-label">Email Address</span>
                            <span className="info-value">{user.email || 'N/A'}</span>
                        </div>
                    </div>
                </div>

                <hr className="profile-divider" />

                <div className="profile-info-section">
                    <h2 className="profile-section-title">
                        Change Password
                        <button
                            className="edit-toggle-button"
                            onClick={() => setIsEditingPassword(!isEditingPassword)}
                        >
                            <RiLockPasswordLine /> {isEditingPassword ? 'Cancel' : 'Change'}
                        </button>
                    </h2>

                    {passwordMessage && <p className={`message ${passwordMessage.startsWith('Error') ? 'error' : 'success'}`}>{passwordMessage}</p>}

                    {isEditingPassword && (
                        <form onSubmit={handlePasswordUpdate} className="profile-form">
                            <div className="form-group">
                                <label htmlFor="old-password">Old Password</label>
                                <input
                                    id="old-password"
                                    type="password"
                                    value={oldPassword}
                                    onChange={(e) => setOldPassword(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="new-password">New Password</label>
                                <input
                                    id="new-password"
                                    type="password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="confirm-new-password">Confirm New Password</label>
                                <input
                                    id="confirm-new-password"
                                    type="password"
                                    value={confirmNewPassword}
                                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                                    required
                                />
                            </div>
                            <button type="submit" className="form-submit-button">
                                <RiSave3Line /> Update Password
                            </button>
                        </form>
                    )}
                </div>

                <hr className="profile-divider" />

                <div className="profile-actions-section">
                    <h2 className="profile-section-title">Session Actions</h2>
                    <button className="profile-action-button logout" onClick={handleLogout}>
                        <RiLogoutBoxRLine />
                        Log Out
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ProfilePage;