import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, PieChart, PlusCircle, User } from 'lucide-react';
import './BottomNav.css';

export default function BottomNav() {
    return (
        <nav className="bottom-nav">
            <div className="nav-items-container">

                <NavLink to="/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                    <Home size={24} />
                    <span>Home</span>
                </NavLink>

                <NavLink to="/analytics" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                    <PieChart size={24} />
                    <span>Analytics</span>
                </NavLink>

                <div className="fab-container">
                    <NavLink to="/add" className="fab-button">
                        <PlusCircle size={32} color="#fff" />
                    </NavLink>
                </div>

                <NavLink to="/profile" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                    <User size={24} />
                    <span>Profile</span>
                </NavLink>

            </div>
        </nav>
    );
}
