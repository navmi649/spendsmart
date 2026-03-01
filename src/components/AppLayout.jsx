import React from 'react';
import BottomNav from './BottomNav';

export default function AppLayout({ children }) {
    return (
        <div style={{ paddingBottom: '80px', minHeight: '100vh', width: '100%', display: 'flex', flexDirection: 'column' }}>
            <main style={{ flex: 1, padding: '20px' }}>
                {children}
            </main>
            <BottomNav />
        </div>
    );
}
