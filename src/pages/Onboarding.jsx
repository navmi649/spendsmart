import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { saveUserProfile } from '../firebase/firestore';
import './Onboarding.css';

export default function Onboarding() {
    const [budget, setBudget] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();
    const { currentUser } = useAuth();

    const handleSave = async () => {
        if (!budget || isNaN(budget) || Number(budget) <= 0) {
            setError('Please enter a valid amount');
            return;
        }

        setLoading(true);
        setError('');

        try {
            await saveUserProfile(currentUser.uid, {
                name: currentUser.displayName,
                email: currentUser.email,
                monthlyBudget: Number(budget),
                dailyLimit: Number(budget) / 30, // Simplified daily limit
                createdAt: new Date().toISOString()
            });
            navigate('/dashboard');
        } catch (err) {
            console.error(err);
            setError('Failed to save. Try again.');
            setLoading(false);
        }
    };

    return (
        <div className="onboarding-container">
            <div className="glass-card onboarding-card">

                <h2>Welcome to SpendSmart! 🎉</h2>
                <p className="subtitle">Let's set up your monthly budget to start tracking.</p>

                {error && <div className="error-message">{error}</div>}

                <div className="input-group budget-input-group">
                    <span className="currency-symbol">₹</span>
                    <input
                        type="number"
                        className="input-field budget-input"
                        placeholder="0"
                        value={budget}
                        onChange={(e) => setBudget(e.target.value)}
                        disabled={loading}
                        autoFocus
                    />
                </div>

                <button onClick={handleSave} className="primary-btn" disabled={loading}>
                    {loading ? 'Saving...' : 'Set Budget'}
                </button>

            </div>
        </div>
    );
}
