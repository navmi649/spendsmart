import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { signOut } from '../firebase/auth';
import { getUserProfile, getExpenses } from '../firebase/firestore';
import AppLayout from '../components/AppLayout';
import { LogOut, Link, Download, Award, Shield, Settings, ChevronRight, Moon, Sun, TrendingUp } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import './Profile.css';

export default function Profile() {
    const { currentUser } = useAuth();
    const [profile, setProfile] = useState(null);
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const [isDarkMode, setIsDarkMode] = useState(() => {
        return localStorage.getItem('theme') !== 'light';
    });

    useEffect(() => {
        const handleBeforeInstallPrompt = (e) => {
            e.preventDefault();
            setDeferredPrompt(e);
        };
        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        };
    }, []);

    useEffect(() => {
        if (!isDarkMode) {
            document.documentElement.classList.add('light-mode');
        } else {
            document.documentElement.classList.remove('light-mode');
        }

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
    }, [currentUser, isDarkMode]);

    const handleLogout = async () => {
        await signOut();
    };

    const toggleTheme = () => {
        const newTheme = !isDarkMode;
        setIsDarkMode(newTheme);
        localStorage.setItem('theme', newTheme ? 'dark' : 'light');
    };

    const handleInstallClick = async () => {
        if (deferredPrompt) {
            deferredPrompt.prompt();
            const { outcome } = await deferredPrompt.userChoice;
            if (outcome === 'accepted') {
                console.log('User accepted the install prompt');
                setDeferredPrompt(null);
            }
        } else {
            alert("App is either already installed, or your browser doesn't support automatic installation. Try 'Add to Home Screen' from your browser's menu.");
        }
    };

    const exportPDF = async () => {
        setExporting(true);
        try {
            const reportDiv = document.createElement('div');
            reportDiv.style.padding = '40px';
            reportDiv.style.background = '#ffffff';
            reportDiv.style.color = '#000000';
            reportDiv.style.width = '800px';
            reportDiv.innerHTML = `
        <h1 style="color: #0f2027; margin-bottom: 5px;">SpendSmart Monthly Report</h1>
        <p style="color: #666; margin-bottom: 20px;">Generated for ${profile?.name || currentUser.email}</p>
        
        <div style="display: flex; justify-content: space-between; margin-bottom: 30px; font-size: 18px;">
          <div><strong>Monthly Budget:</strong> ₹${profile?.monthlyBudget || 0}</div>
          <div><strong>Total Spent:</strong> ₹${expenses.reduce((s, e) => s + Number(e.amount), 0)}</div>
        </div>
        
        <table style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="background: #f0f0f0;">
              <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Date</th>
              <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Category</th>
              <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Note</th>
              <th style="padding: 10px; text-align: right; border-bottom: 1px solid #ddd;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${expenses.map(e => `
              <tr>
                <td style="padding: 10px; border-bottom: 1px solid #eee;">${new Date(e.date).toLocaleDateString()}</td>
                <td style="padding: 10px; border-bottom: 1px solid #eee;">${e.category}</td>
                <td style="padding: 10px; border-bottom: 1px solid #eee;">${e.note || '-'}</td>
                <td style="padding: 10px; text-align: right; border-bottom: 1px solid #eee;">₹${e.amount}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
            document.body.appendChild(reportDiv);

            const canvas = await html2canvas(reportDiv);
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`SpendSmart_Report_${new Date().toISOString().split('T')[0]}.pdf`);

            document.body.removeChild(reportDiv);
        } catch (err) {
            console.error('PDF Export Failed', err);
            alert('Failed to generate PDF');
        } finally {
            setExporting(false);
        }
    };

    // Gamification Logic: Real Streak Calculation
    let streakDays = 0;

    if (expenses.length > 0 && profile?.monthlyBudget) {
        const dailyBudgetMax = profile.monthlyBudget / 30; // approx daily limit

        // Group expenses by date string
        const expensesByDate = expenses.reduce((acc, exp) => {
            acc[exp.date] = (acc[exp.date] || 0) + Number(exp.amount);
            return acc;
        }, {});

        // Start checking backwards from today
        let checkDate = new Date();

        while (true) {
            const dateStr = checkDate.toISOString().split('T')[0];
            const spentOnDay = expensesByDate[dateStr] || 0;

            // If they stayed under daily limit, add to streak
            if (spentOnDay <= dailyBudgetMax) {
                streakDays++;
                // Move backwards 1 day
                checkDate.setDate(checkDate.getDate() - 1);
            } else {
                // Break streak if over budget
                break;
            }
        }
    }

    const savingsMilestone = profile?.monthlyBudget
        ? Math.max(0, profile.monthlyBudget - expenses.reduce((s, e) => s + Number(e.amount), 0))
        : 0;

    if (loading) return <AppLayout><div className="loading">Loading...</div></AppLayout>;

    return (
        <AppLayout>
            <div className="profile-header">
                <h2 className="page-title">Profile</h2>
            </div>

            <div className="glass-panel profile-card">
                <img src={currentUser?.photoURL || 'https://via.placeholder.com/80'} alt="User" />
                <div className="profile-info">
                    <h3>{profile?.name || currentUser?.displayName || 'Student User'}</h3>
                    <p>{currentUser?.email}</p>
                    <div className="badge-tag">
                        <Shield size={14} /> Basic Plan
                    </div>
                </div>
            </div>

            <div className="gamification-grid">
                <div className="glass-panel gamestat-card">
                    <Award size={28} color="var(--accent-teal)" className="mb-2" />
                    <div className="gamestat-val">{streakDays} Days</div>
                    <div className="gamestat-label">Budget Streak</div>
                </div>
                <div className="glass-panel gamestat-card">
                    <TrendingUp size={28} color="var(--status-green)" className="mb-2" />
                    <div className="gamestat-val">₹{savingsMilestone}</div>
                    <div className="gamestat-label">Saved so far</div>
                </div>
            </div>

            <div className="settings-list">
                <button className="settings-item" onClick={exportPDF} disabled={exporting}>
                    <div className="settings-icon blue">
                        <Download size={20} />
                    </div>
                    <span>{exporting ? 'Generating PDF...' : 'Export Monthly Report'}</span>
                    <ChevronRight size={20} className="chevron" />
                </button>

                <button className="settings-item" onClick={toggleTheme}>
                    <div className="settings-icon gray">
                        {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
                    </div>
                    <span>{isDarkMode ? 'Light Mode' : 'Dark Mode'}</span>
                </button>

                <button className="settings-item" onClick={handleInstallClick}>
                    <div className="settings-icon pwa">
                        <Link size={20} />
                    </div>
                    <span>Install SpendSmart App</span>
                    <ChevronRight size={20} className="chevron" />
                </button>

                <button className="settings-item logout" onClick={handleLogout}>
                    <div className="settings-icon hide-bg">
                        <LogOut size={20} />
                    </div>
                    <span>Log Out</span>
                </button>
            </div>

        </AppLayout>
    );
}
