import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithGoogle, signInWithEmail, registerWithEmail } from '../firebase/auth';
import { useAuth } from '../context/AuthContext';
import { getUserProfile, saveUserProfile } from '../firebase/firestore';
import './Login.css';

export default function Login() {
    const [isLogin, setIsLogin] = useState(true);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();
    const { currentUser } = useAuth();

    if (currentUser) {
        navigate('/dashboard');
        return null;
    }

    const handlePostLogin = async (user) => {
        try {
            const profile = await getUserProfile(user.uid);
            if (!profile || !profile.monthlyBudget) {
                navigate('/onboarding');
            } else {
                navigate('/dashboard');
            }
        } catch (err) {
            console.error("Login Fetch Error:", err);
            alert("Database Error! Your Firebase project does not have Firestore initialized or its rules are blocking access. Please create a Firestore database in test mode.");
            navigate('/dashboard'); // Dashboard will also show the error and stop loading.
        }
    };

    const handleAuthAction = async (e) => {
        e.preventDefault();
        if (!email || !password || (!isLogin && !name)) {
            setError('Please fill all fields');
            return;
        }

        setLoading(true);
        setError('');

        try {
            let userResult;
            if (isLogin) {
                userResult = await signInWithEmail(email, password);
            } else {
                userResult = await registerWithEmail(name, email, password);
            }
            await handlePostLogin(userResult.user);
        } catch (err) {
            setError(isLogin ? 'Failed to log in. Try again.' : 'Failed to register. Try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        setLoading(true);
        setError('');

        try {
            const { user } = await signInWithGoogle();
            await handlePostLogin(user);
        } catch (err) {
            setError('Failed to login with Google.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-container">
            <div className="glass-card">

                <div className="logo-container">
                    <h1 className="logo-title">SpendSmart</h1>
                    <p className="logo-subtitle">Student Expense Intelligence</p>
                </div>

                {error && <div style={{ color: 'var(--status-red)', marginBottom: '16px', fontSize: '14px' }}>{error}</div>}

                <div className="auth-wrapper">
                    {!isLogin && (
                        <div className="input-group">
                            <input
                                type="text"
                                className="input-field"
                                placeholder="Full Name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                disabled={loading}
                                autoComplete="name"
                            />
                        </div>
                    )}

                    <div className="input-group">
                        <input
                            type="email"
                            className="input-field"
                            placeholder="Email address"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            disabled={loading}
                            autoComplete="email"
                        />
                    </div>

                    <div className="input-group">
                        <input
                            type="password"
                            className="input-field"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={loading}
                            autoComplete={isLogin ? "current-password" : "new-password"}
                        />
                    </div>

                    <button onClick={handleAuthAction} className="primary-btn" disabled={loading}>
                        {loading ? (isLogin ? 'Logging in...' : 'Registering...') : (isLogin ? 'Log In' : 'Register')}
                    </button>
                </div>

                <div className="auth-toggle">
                    {isLogin ? "Don't have an account?" : "Already have an account?"}
                    <span onClick={() => { setIsLogin(!isLogin); setError(''); }}>
                        {isLogin ? 'Sign up' : 'Log in'}
                    </span>
                </div>

                <div className="divider">
                    <span>OR</span>
                </div>

                <button onClick={handleGoogleLogin} className="google-btn" disabled={loading}>
                    <svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                    </svg>
                    Continue with Google
                </button>

            </div>
        </div>
    );
}
