import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import { ToastProvider } from './form/Toast';

export default function Layout({ children }) {
  // Try to load collapsed state from localStorage, default to false
  const [collapsed, setCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebar_collapsed');
    return saved ? JSON.parse(saved) : false;
  });

  useEffect(() => {
    localStorage.setItem('sidebar_collapsed', JSON.stringify(collapsed));
  }, [collapsed]);

  const toggleSidebar = () => setCollapsed(!collapsed);

  const sidebarWidth = collapsed ? 80 : 280;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--color-bg)' }}>
      <Sidebar collapsed={collapsed} onToggle={toggleSidebar} />
      
      <div style={{ 
        flex: 1,
        minWidth: 0, // let wide tables scroll inside their card instead of stretching the page
        marginLeft: `${sidebarWidth}px`,
        transition: 'margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        display: 'flex',
        flexDirection: 'column'
      }}>
        <TopBar />
        
        <main className="page-container" style={{ flex: 1, width: '100%' }}>
          <ToastProvider>
            <div className="animate-fade-in">
              {children}
            </div>
          </ToastProvider>
        </main>
      </div>
    </div>
  );
}
