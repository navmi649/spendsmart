import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { addExpense } from '../firebase/firestore';
import { ArrowLeft, Coffee, Bus, Printer, ShoppingBag, CreditCard, List, Check } from 'lucide-react';
import './AddExpense.css';

const CATEGORY_ICONS = {
    'Canteen': <Coffee size={24} />,
    'Travel': <Bus size={24} />,
    'Printouts': <Printer size={24} />,
    'Shopping': <ShoppingBag size={24} />,
    'Subscriptions': <CreditCard size={24} />,
    'Others': <List size={24} />
};

const KEYWORDS = {
    'canteen': 'Canteen', 'cafe': 'Canteen', 'food': 'Canteen', 'lunch': 'Canteen',
    'bus': 'Travel', 'train': 'Travel', 'uber': 'Travel', 'auto': 'Travel', 'cab': 'Travel',
    'print': 'Printouts', 'xerox': 'Printouts', 'copy': 'Printouts',
    'shop': 'Shopping', 'mall': 'Shopping', 'amazon': 'Shopping',
    'netflix': 'Subscriptions', 'spotify': 'Subscriptions', 'sub': 'Subscriptions'
};

export default function AddExpense() {
    const [amount, setAmount] = useState('0');
    const [category, setCategory] = useState('Others');
    const [note, setNote] = useState('');
    const [paymentMode, setPaymentMode] = useState('UPI');
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();
    const { currentUser } = useAuth();

    // Auto Category Suggestion Engine
    useEffect(() => {
        if (note.trim().length > 2) {
            const lowerNote = note.toLowerCase();
            for (const [key, cat] of Object.entries(KEYWORDS)) {
                if (lowerNote.includes(key)) {
                    setCategory(cat);
                    break;
                }
            }
        }
    }, [note]);

    const handleKeypad = (num) => {
        if (amount === '0' && num !== '.') {
            setAmount(num);
        } else if (num === '.' && amount.includes('.')) {
            return;
        } else {
            // Limit to 2 decimal places
            if (amount.includes('.')) {
                const [, dec] = amount.split('.');
                if (dec && dec.length >= 2) return;
            }
            // Limit total length to 7 digits
            if (amount.length >= 7) return;
            setAmount(prev => prev + num);
        }
    };

    const handleDelete = () => {
        setAmount(prev => prev.length > 1 ? prev.slice(0, -1) : '0');
    };

    const handleSave = async () => {
        if (Number(amount) <= 0) return;
        setLoading(true);

        try {
            await addExpense(currentUser.uid, {
                amount: Number(amount),
                category,
                note,
                paymentMode,
                date: new Date().toISOString().split('T')[0] // auto date today
            });
            navigate('/dashboard');
        } catch (err) {
            console.error(err);
            setLoading(false);
        }
    };

    return (
        <div className="add-expense-container">
            <div className="top-bar">
                <button className="back-btn" onClick={() => navigate(-1)}>
                    <ArrowLeft size={24} color="#fff" />
                </button>
                <h2>Add Expense</h2>
                <div style={{ width: 24 }}></div>
            </div>

            <div className="amount-display-area">
                <span className="currency">₹</span>
                <span className={`amount-val ${amount === '0' ? 'dim' : ''}`}>{amount}</span>
            </div>

            <div className="input-section glass-panel">

                {/* Category Selector */}
                <div className="categories-grid">
                    {Object.entries(CATEGORY_ICONS).map(([catName, icon]) => (
                        <div
                            key={catName}
                            className={`cat-item ${category === catName ? 'active' : ''}`}
                            onClick={() => setCategory(catName)}
                        >
                            <div className="cat-icon">{icon}</div>
                            <span>{catName}</span>
                        </div>
                    ))}
                </div>

                {/* Note & Payment Mode */}
                <div className="form-group row-group">
                    <input
                        type="text"
                        placeholder="Add a note... (e.g. Cafe)"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        className="note-input"
                    />
                    <select
                        className="payment-select"
                        value={paymentMode}
                        onChange={(e) => setPaymentMode(e.target.value)}
                    >
                        <option value="UPI">UPI</option>
                        <option value="Cash">Cash</option>
                        <option value="Card">Card</option>
                    </select>
                </div>

                {/* Custom Keypad */}
                <div className="keypad">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, '.', 0].map(key => (
                        <button key={key} className="key-btn" onClick={() => handleKeypad(key.toString())}>
                            {key}
                        </button>
                    ))}
                    <button className="key-btn delete" onClick={handleDelete}>⌫</button>
                </div>

                {/* Save Button */}
                <button
                    className="save-action-btn"
                    onClick={handleSave}
                    disabled={loading || Number(amount) <= 0}
                >
                    {loading ? 'Saving...' : (
                        <>
                            <Check size={24} />
                            <span>Save Expense</span>
                        </>
                    )}
                </button>

            </div>
        </div>
    );
}
