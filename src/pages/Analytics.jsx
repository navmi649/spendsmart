import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { getUserProfile, getExpenses } from '../firebase/firestore';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title } from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';
import AppLayout from '../components/AppLayout';
import { Lightbulb, TrendingUp, AlertTriangle, Calendar, Repeat, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import './Analytics.css';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

const CATEGORY_COLORS = {
    'Canteen': '#fb923c',     // Orange
    'Travel': '#49c6e5',      // Teal
    'Printouts': '#a78bfa',   // Purple
    'Shopping': '#f43f5e',    // Rose Red
    'Subscriptions': '#4ade80',// Green
    'Others': '#94a3b8'       // Slate Gray
};

export default function Analytics() {
    const { currentUser } = useAuth();
    const [profile, setProfile] = useState(null);
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(true);

    // Comparison State
    const [activeTab, setActiveTab] = useState('overview');
    const [monthA, setMonthA] = useState('');
    const [monthB, setMonthB] = useState('');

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
                }
            }
            setLoading(false);
        };
        fetchData();
    }, [currentUser]);

    // Extract unique format YYYY-MM from expenses
    const availableMonths = useMemo(() => {
        const months = new Set();
        expenses.forEach(e => {
            if (e.date) {
                // date is typically YYYY-MM-DD
                months.add(e.date.substring(0, 7));
            }
        });
        // Sort descending (newest first)
        return Array.from(months).sort().reverse();
    }, [expenses]);

    // Set default months once loaded
    useEffect(() => {
        if (availableMonths.length > 0 && !monthA && !monthB) {
            setMonthA(availableMonths[0]);
            if (availableMonths.length > 1) {
                setMonthB(availableMonths[1]);
            } else {
                setMonthB(availableMonths[0]);
            }
        }
    }, [availableMonths, monthA, monthB]);

    const renderOverview = () => {
        // --- Smart Insights Logic ---
        const totalSpent = expenses.reduce((sum, exp) => sum + Number(exp.amount), 0);
        const budget = profile?.monthlyBudget || 0;

        // Group by Category
        const categoryTotals = expenses.reduce((acc, exp) => {
            acc[exp.category] = (acc[exp.category] || 0) + Number(exp.amount);
            return acc;
        }, {});

        const sortedCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
        const maxCategory = sortedCategories.length > 0 ? sortedCategories[0] : null;

        // Days calculations projection
        const now = new Date();
        const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
        const daysPassed = now.getDate() || 1; // avoid division by 0

        const projectedSpend = Math.round((totalSpent / daysPassed) * daysInMonth);
        const projectedDifference = projectedSpend - budget;

        // Generate Insights
        const insights = [];

        if (budget > 0) {
            if (projectedDifference > 0) {
                insights.push({
                    type: 'danger',
                    icon: <AlertTriangle size={20} color="var(--status-red)" />,
                    text: `At this rate, you will exceed budget by ₹${projectedDifference}.`
                });
            } else {
                insights.push({
                    type: 'success',
                    icon: <TrendingUp size={20} color="var(--status-green)" />,
                    text: `Great job! You are projected to save ₹${Math.abs(projectedDifference)} this month.`
                });
            }
        }

        if (maxCategory && totalSpent > 0) {
            const percent = Math.round((maxCategory[1] / totalSpent) * 100);
            insights.push({
                type: 'info',
                icon: <Lightbulb size={20} color="var(--accent-teal)" />,
                text: `Most Expensive Category: ${maxCategory[0]} makes up ${percent}% of your spending.`
            });
        }

        // Day of week analysis
        const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const dayTotals = {};
        let weekendTotal = 0;

        expenses.forEach(exp => {
            const date = new Date(exp.date);
            const dayName = daysOfWeek[date.getDay()];
            const amt = Number(exp.amount);

            dayTotals[dayName] = (dayTotals[dayName] || 0) + amt;

            // 0 is Sunday, 6 is Saturday
            if (date.getDay() === 0 || date.getDay() === 6) {
                weekendTotal += amt;
            }
        });

        let highestDay = '';
        let highestDayAmount = 0;
        Object.entries(dayTotals).forEach(([day, amt]) => {
            if (amt > highestDayAmount) {
                highestDayAmount = amt;
                highestDay = day;
            }
        });

        if (highestDay && highestDayAmount > 0) {
            insights.push({
                type: 'info',
                icon: <Calendar size={20} color="#a78bfa" />,
                text: `Highest Spending Day: You spend the most on ${highestDay}s (₹${highestDayAmount}).`
            });
        }

        // Weekend spike
        if (totalSpent > 0 && weekendTotal > 0) {
            const weekendPercent = Math.round((weekendTotal / totalSpent) * 100);
            if (weekendPercent > 40) {
                insights.push({
                    type: 'warning',
                    icon: <AlertTriangle size={20} color="var(--status-orange)" />,
                    text: `Weekend Spike: ${weekendPercent}% of your spending happens on weekends!`
                });
            }
        }

        // Recurring payments detection
        const recurringMap = {};
        expenses.forEach(exp => {
            const key = `${exp.amount}-${exp.category}`;
            recurringMap[key] = (recurringMap[key] || 0) + 1;
        });

        let recurringCount = 0;
        Object.entries(recurringMap).forEach(([_, count]) => {
            if (count >= 2) recurringCount++;
        });

        if (recurringCount > 0) {
            insights.push({
                type: 'info',
                icon: <Repeat size={20} color="#4ade80" />,
                text: `Recurring Payments: Detected ${recurringCount} likely recurring expenses.`
            });
        }

        const doughnutData = {
            labels: Object.keys(categoryTotals),
            datasets: [{
                data: Object.values(categoryTotals),
                backgroundColor: Object.keys(categoryTotals).map(cat => CATEGORY_COLORS[cat] || '#cbd5e1'),
                borderWidth: 0,
                hoverOffset: 4
            }]
        };

        // --- Financial Buffer Logic ---
        const currentMonthPrefix = now.toISOString().substring(0, 7); // YYYY-MM
        const currentMonthExpenses = expenses.filter(e => e.date && e.date.startsWith(currentMonthPrefix));
        const currentMonthTotalSpent = currentMonthExpenses.reduce((sum, e) => sum + Number(e.amount), 0);

        const remainingBudget = budget - currentMonthTotalSpent;
        const daysRemaining = daysInMonth - daysPassed;

        // Prevent infinity or negative days
        const safeDaysRemaining = Math.max(daysRemaining, 1);
        const recommendedDailySpend = remainingBudget / safeDaysRemaining;
        const averageDailySpend = currentMonthTotalSpent / daysPassed;

        const bufferAmount = remainingBudget - (averageDailySpend * safeDaysRemaining);

        let bufferStatus = 'risk';
        let bufferBadgeText = 'At Risk';
        if (bufferAmount > (budget * 0.1)) {
            bufferStatus = 'safe';
            bufferBadgeText = 'Safe Zone';
        } else if (bufferAmount > 0) {
            bufferStatus = 'tight';
            bufferBadgeText = 'Tight Control';
        }

        // Gauge mapping logic (60% safe, 25% tight, 15% risk)
        let gaugePosition = 0;
        if (bufferStatus === 'safe') {
            // Map buffer amount between (10% of budget) and (100% of budget) to 0-60% on track
            const maxBuffer = budget;
            let safeRatio = (bufferAmount - (budget * 0.1)) / (maxBuffer - (budget * 0.1));
            safeRatio = Math.min(Math.max(safeRatio, 0), 1);
            // Invert so high buffer = low position (left side of green)
            gaugePosition = (1 - safeRatio) * 60;
        } else if (bufferStatus === 'tight') {
            // Map between 0 and 10% of budget to 60-85% on track
            let tightRatio = bufferAmount / (budget * 0.1);
            tightRatio = Math.min(Math.max(tightRatio, 0), 1);
            // Invert so higher buffer = closer to 60, lower = closer to 85
            gaugePosition = 60 + ((1 - tightRatio) * 25);
        } else {
            // Risk zone: Map negative buffer to 85-100%
            // Cap the worst case at -budget for ratio purposes
            let riskRatio = Math.abs(bufferAmount) / budget;
            riskRatio = Math.min(riskRatio, 1);
            gaugePosition = 85 + (riskRatio * 15);
        }

        return (
            <>
                {insights.length > 0 && (
                    <div className="insights-container" style={{ marginTop: '20px' }}>
                        <h3 className="section-title">AI Insights</h3>
                        <div className="insights-list">
                            {insights.map((insight, idx) => (
                                <div key={idx} className={`glass-panel insight-card ${insight.type}`}>
                                    <div className="insight-icon">{insight.icon}</div>
                                    <p>{insight.text}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {budget > 0 && (
                    <div className="glass-panel buffer-card" style={{ marginTop: '20px' }}>
                        <div className="buffer-header">
                            <h3 className="section-title" style={{ marginBottom: 0 }}>Financial Health</h3>
                            <span className={`buffer-badge ${bufferStatus}`}>{bufferBadgeText}</span>
                        </div>

                        <div className="buffer-main">
                            <div className="buffer-stat">
                                <span className="label">Buffer </span>
                                <span className={`amount ${bufferAmount < 0 ? 'red' : 'green'}`}>
                                    {bufferAmount < 0 ? '-' : ''}₹{Math.abs(Math.round(bufferAmount)).toLocaleString()}
                                </span>
                            </div>
                            <div className="buffer-stat align-right">
                                <span className="label">Safe Daily Spend</span>
                                <span className="amount">₹{Math.max(Math.round(recommendedDailySpend), 0).toLocaleString()}</span>
                            </div>
                        </div>

                        <div className="gauge-container">
                            <div className="gauge-track">
                                <div className="gauge-segment safe"></div>
                                <div className="gauge-segment tight"></div>
                                <div className="gauge-segment risk"></div>
                            </div>
                            <div className="gauge-marker" style={{ left: `${gaugePosition}%` }}>▼</div>
                        </div>

                        <p className="buffer-insight">
                            {bufferAmount < 0
                                ? `You need ₹${Math.abs(Math.round(bufferAmount)).toLocaleString()} extra to comfortably finish the month at your current spending rate.`
                                : `Your current spending pattern is sustainable. Maintain a daily average under ₹${Math.round(recommendedDailySpend)}.`}
                        </p>
                    </div>
                )}

                {expenses.length === 0 ? (
                    <div className="empty-state glass-panel" style={{ marginTop: '20px' }}>
                        <p>Not enough data for charts yet.</p>
                    </div>
                ) : (
                    <div className="charts-container">
                        <div className="glass-panel chart-card">
                            <h3 className="chart-title">Spending by Category</h3>
                            <div className="doughnut-wrapper">
                                <Doughnut
                                    data={doughnutData}
                                    options={{
                                        cutout: '70%',
                                        plugins: { legend: { position: 'bottom', labels: { color: '#fff' } } }
                                    }}
                                />
                                <div className="doughnut-center">
                                    <span>Total</span>
                                    <strong>₹{totalSpent.toLocaleString()}</strong>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </>
        );
    };

    const renderComparison = () => {
        if (!monthA || !monthB) {
            return (
                <div className="empty-state glass-panel" style={{ marginTop: '20px' }}>
                    <p>Not enough history to compare.</p>
                </div>
            );
        }

        const expA = expenses.filter(e => e.date && e.date.startsWith(monthA));
        const expB = expenses.filter(e => e.date && e.date.startsWith(monthB));

        const totalA = expA.reduce((s, e) => s + Number(e.amount), 0);
        const totalB = expB.reduce((s, e) => s + Number(e.amount), 0);

        const diff = totalA - totalB;
        let percentChange = 0;
        if (totalB > 0) {
            percentChange = ((diff / totalB) * 100).toFixed(1);
        } else if (totalA > 0) {
            percentChange = 100; // If previous month was 0 and now we have spending
        }
        const isIncrease = diff > 0;

        // Category comparisons
        const catMap = {};
        expA.forEach(e => {
            if (!catMap[e.category]) catMap[e.category] = { a: 0, b: 0 };
            catMap[e.category].a += Number(e.amount);
        });
        expB.forEach(e => {
            if (!catMap[e.category]) catMap[e.category] = { a: 0, b: 0 };
            catMap[e.category].b += Number(e.amount);
        });

        const categories = Object.keys(catMap).sort();
        const dataA = categories.map(c => catMap[c].a);
        const dataB = categories.map(c => catMap[c].b);

        const barData = {
            labels: categories,
            datasets: [
                {
                    label: monthA,
                    data: dataA,
                    backgroundColor: 'rgba(73, 198, 229, 0.8)',
                    borderRadius: 4
                },
                {
                    label: monthB,
                    data: dataB,
                    backgroundColor: 'rgba(255, 255, 255, 0.3)',
                    borderRadius: 4
                }
            ]
        };

        const barOptions = {
            responsive: true,
            plugins: {
                legend: { position: 'top', labels: { color: '#fff' } }
            },
            scales: {
                y: { grid: { color: 'rgba(255,255,255,0.1)' }, ticks: { color: '#aaa' } },
                x: { grid: { display: false }, ticks: { color: '#aaa' } }
            }
        };

        // Insight generation
        let maxSpikeCat = '';
        let maxSpikePercent = 0;
        categories.forEach(c => {
            if (catMap[c].b > 0 && catMap[c].a > catMap[c].b) {
                const perc = ((catMap[c].a - catMap[c].b) / catMap[c].b) * 100;
                if (perc > maxSpikePercent) {
                    maxSpikePercent = perc;
                    maxSpikeCat = c;
                }
            }
        });

        return (
            <div className="comparison-container">
                <div className="month-selectors">
                    <select value={monthA} onChange={(e) => setMonthA(e.target.value)} className="glass-select">
                        {availableMonths.map(m => <option key={`a-${m}`} value={m}>{m}</option>)}
                    </select>
                    <span className="vs-text">vs</span>
                    <select value={monthB} onChange={(e) => setMonthB(e.target.value)} className="glass-select">
                        {availableMonths.map(m => <option key={`b-${m}`} value={m}>{m}</option>)}
                    </select>
                </div>

                <div className="glass-panel stat-card">
                    <div className="stat-header">Total Spending ({monthA})</div>
                    <div className="stat-main">
                        <span className="stat-large">₹{totalA.toLocaleString()}</span>
                        <div className={`stat-badge ${isIncrease ? 'red' : 'green'}`}>
                            {isIncrease ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                            {Math.abs(percentChange)}%
                        </div>
                    </div>
                    <div className="stat-sub">vs ₹{totalB.toLocaleString()} in {monthB}</div>
                </div>

                {maxSpikeCat && (
                    <div className="glass-panel insight-card warning">
                        <div className="insight-icon"><AlertTriangle size={20} color="var(--status-orange)" /></div>
                        <p><strong>{maxSpikeCat}</strong> expenses increased by {maxSpikePercent.toFixed(0)}% compared to {monthB}.</p>
                    </div>
                )}

                {profile?.monthlyBudget && totalA <= profile.monthlyBudget && totalB > profile.monthlyBudget && (
                    <div className="glass-panel insight-card success">
                        <div className="insight-icon"><TrendingUp size={20} color="var(--status-green)" /></div>
                        <p>Awesome! You reeled in your spending and stayed <strong>under budget</strong> this month.</p>
                    </div>
                )}

                <div className="glass-panel chart-card" style={{ marginTop: '20px' }}>
                    <h3 className="chart-title">Category Breakdown</h3>
                    <Bar data={barData} options={barOptions} />
                </div>
            </div>
        );
    };

    if (loading) {
        return <AppLayout><div className="loading">Loading...</div></AppLayout>;
    }

    return (
        <AppLayout>
            <div className="analytics-header">
                <h2>Smart Analytics</h2>
                <div className="segmented-control">
                    <button
                        className={`segment-btn ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >Overview</button>
                    <button
                        className={`segment-btn ${activeTab === 'comparison' ? 'active' : ''}`}
                        onClick={() => setActiveTab('comparison')}
                    >Comparison</button>
                </div>
            </div>

            {activeTab === 'overview' ? renderOverview() : renderComparison()}
        </AppLayout>
    );
}
