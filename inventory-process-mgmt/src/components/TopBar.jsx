import React from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import { Bell, LogOut, Search } from 'lucide-react';

export default function TopBar() {
  const { profile, tenant, signOut } = useAuth();
  const location = useLocation();

  // Simple breadcrumb logic based on pathname
  const pathParts = location.pathname.split('/').filter(Boolean);
  const currentPage = pathParts.length > 0 
    ? pathParts[pathParts.length - 1].split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
    : 'Dashboard';

  const initials = profile?.full_name 
    ? profile.full_name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
    : 'U';

  const dateStr = new Date().toLocaleDateString('en-GB', { 
    weekday: 'long', 
    day: 'numeric', 
    month: 'long', 
    year: 'numeric' 
  });

  return (
    <header 
      className="glass"
      style={{
        height: '80px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 2rem',
        borderBottom: '1px solid var(--color-border)',
        position: 'sticky',
        top: 0,
        zIndex: 90
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#fff', margin: 0 }}>
            {currentPage}
          </h1>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            {dateStr}
          </div>
        </div>

        {/* Optional Search Bar */}
        <div style={{ 
          position: 'relative', 
          display: 'none', // Hide on mobile, show on larger screens ideally
          marginLeft: '2rem'
        }} className="desktop-only">
          <Search size={16} color="var(--color-text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input 
            type="text" 
            placeholder="Search anything..." 
            style={{
              background: 'rgba(0,0,0,0.2)',
              border: '1px solid var(--color-border)',
              borderRadius: '20px',
              padding: '0.5rem 1rem 0.5rem 2.5rem',
              color: 'var(--color-text)',
              fontSize: '0.875rem',
              width: '250px'
            }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
        {tenant && (
          <div style={{ 
            fontSize: '0.875rem', 
            fontWeight: 500, 
            color: 'var(--color-text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <div className="status-dot green"></div>
            {tenant.name || 'Company Name'}
          </div>
        )}

        <button style={{ position: 'relative', color: 'var(--color-text-secondary)' }}>
          <Bell size={20} />
          <span style={{
            position: 'absolute',
            top: '-2px',
            right: '-2px',
            width: '8px',
            height: '8px',
            backgroundColor: 'var(--color-danger)',
            borderRadius: '50%',
            border: '2px solid var(--color-bg)'
          }}></span>
        </button>

        <div style={{ width: '1px', height: '24px', backgroundColor: 'var(--color-border)' }}></div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            backgroundColor: 'var(--color-primary)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 600,
            fontSize: '0.875rem'
          }}>
            {initials}
          </div>
          <button 
            onClick={signOut}
            title="Sign Out"
            style={{ color: 'var(--color-text-secondary)' }}
            onMouseEnter={(e) => e.currentTarget.style.color = 'var(--color-danger)'}
            onMouseLeave={(e) => e.currentTarget.style.color = 'var(--color-text-secondary)'}
          >
            <LogOut size={20} />
          </button>
        </div>
      </div>
    </header>
  );
}
