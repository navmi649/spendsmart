import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getUserProfile, getExpenses, deleteExpense } from '../firebase/firestore';
import { signOut } from '../firebase/auth';
import { PieChart, List, Trash2, TrendingUp, AlertCircle, ShoppingBag, Coffee, Bus, Printer, CreditCard, LogOut } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import './Dashboard.css';

const CATEGORY_ICONS = {
    'Canteen': <Coffee size={20} />,
    'Travel': <Bus size={20} />,
    'Printouts': <Printer size={20} />,
    'Shopping': <ShoppingBag size={20} />,
    'Subscriptions': <CreditCard size={20} />,
    'Others': <List size={20} />
};

export default function Dashboard() {
    const { currentUser } = useAuth();
    const [profile, setProfile] = useState(null);
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            if (currentUser?.uid) {
                try {
                    const userProfile = await getUserProfile(currentUser.uid);
                    const userExpenses = await getExpenses(currentUser.uid);
                    setProfile(userProfile);
                    setExpenses(userExpenses);
                } catch (err) {
                    console.error("Firestore Error:", err);
                    alert("Database Error: Ensure Firestore is created in your Firebase project and rules are correctly set to allow read/write.");
                }
            }
            setLoading(false);
        };
        fetchData();
    }, [currentUser]);

    const handleDelete = async (id) => {
        if (window.confirm('Delete this expense?')) {
            await deleteExpense(currentUser.uid, id);
            setExpenses(expenses.filter(e => e.id !== id));
        }
    };

    const handleLogout = async () => {
        if (window.confirm("Are you sure you want to log out?")) {
            await signOut();
        }
    };

    if (loading) {
        return <AppLayout><div className="loading">Loading...</div></AppLayout>;
    }

    // Calculations
    const totalSpent = expenses.reduce((sum, exp) => sum + Number(exp.amount), 0);
    const budget = profile?.monthlyBudget || 0;
    const remaining = budget - totalSpent;
    const progressPercent = Math.min((totalSpent / budget) * 100, 100) || 0;

    let progressColor = 'var(--status-green)';
    if (progressPercent > 70) progressColor = 'var(--status-orange)';
    if (progressPercent > 90) progressColor = 'var(--status-red)';

    const today = new Date().toISOString().split('T')[0];
    const todaySpent = expenses
        .filter(e => e.date === today)
        .reduce((sum, e) => sum + Number(e.amount), 0);

    const dailyLimit = budget / 30;
    const isOverDailyLimit = budget > 0 && todaySpent > dailyLimit;

    return (
        <AppLayout>
            <div className="dashboard-header">
                <div>
                    <h1 className="greeting">Hi {profile?.name || currentUser?.displayName?.split(' ')[0]} 👋</h1>
                    <p className="subtitle">Here's your spending so far</p>
                </div>
                <div className="header-right">
                    <img src={currentUser?.photoURL || 'https://via.placeholder.com/40'} alt="Profile" className="profile-pic" />
                    <button className="logout-icon-btn" onClick={handleLogout} title="Log Out">
                        <LogOut size={22} />
                    </button>
                </div>
            </div>

            <div className="glass-panel budget-card">
                <div className="budget-top">
                    <div className="budget-labels">
                        <span className="label">Remaining Balance</span>
                        <span className="amount">₹{remaining.toLocaleString()}</span>
                    </div>
                    <div className="budget-labels align-right">
                        <span className="label">Monthly Budget</span>
                        <span className="amount small">₹{budget.toLocaleString()}</span>
                    </div>
                </div>

                <div className="progress-container">
                    <div
                        className="progress-bar"
                        style={{ width: `${progressPercent}%`, backgroundColor: progressColor }}
                    ></div>
                </div>

                <div className="budget-bottom">
                    <div className={`stat ${isOverDailyLimit ? 'danger' : ''}`}>
                        {isOverDailyLimit ? (
                            <AlertCircle size={16} color="var(--status-red)" />
                        ) : (
                            <TrendingUp size={16} color="var(--status-orange)" />
                        )}
                        <span style={isOverDailyLimit ? { color: 'var(--status-red)' } : {}}>
                            Today: ₹{todaySpent} {isOverDailyLimit && `(Over Limit of ₹${Math.round(dailyLimit)})`}
                        </span>
                    </div>
                    {progressPercent > 80 && (
                        <div className="stat warning">
                            <AlertCircle size={16} />
                            <span>{progressPercent.toFixed(0)}% used</span>
                        </div>
                    )}
                </div>
            </div>

            <div className="section-header">
                <h2>Recent Transactions</h2>
                <button className="view-all-btn">View All</button>
            </div>

            <div className="transactions-list">
                {expenses.length === 0 ? (
                    <div className="empty-state">
                        <List size={40} color="var(--text-secondary)" />
                        <p>No expenses yet. Add one!</p>
                    </div>
                ) : (
                    expenses.slice(0, 5).map(expense => (
                        <div key={expense.id} className="glass-panel transaction-item">
                            <div className="tx-icon">
                                {CATEGORY_ICONS[expense.category] || <List size={20} />}
                            </div>
                            <div className="tx-details">
                                <span className="tx-category">{expense.category}</span>
                                <span className="tx-note">{expense.note || expense.paymentMode} • {new Date(expense.date).toLocaleDateString()}</span>
                            </div>
                            <div className="tx-actions">
                                <span className="tx-amount">-₹{expense.amount}</span>
                                <button className="delete-btn" onClick={() => handleDelete(expense.id)}>
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>

        </AppLayout>
    );
}
