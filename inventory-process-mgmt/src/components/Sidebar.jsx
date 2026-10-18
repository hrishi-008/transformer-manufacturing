import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Package, 
  ArrowDownCircle, 
  ArrowUpCircle, 
  Factory, 
  Zap, 
  ClipboardCheck, 
  FileSpreadsheet,
  FileText, 
  BarChart2, 
  Settings,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

export default function Sidebar({ collapsed, onToggle }) {
  const location = useLocation();
  
  const navItems = [
    { section: 'Overview', items: [
      { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard }
    ]},
    { section: 'Inventory', items: [
      { name: 'Items Master', path: '/items', icon: Package },
      { name: 'Inward / Receipts', path: '/inventory/inward', icon: ArrowDownCircle },
      { name: 'Issue / Consumption', path: '/inventory/issue', icon: ArrowUpCircle }
    ]},
    { section: 'Production', items: [
      { name: 'Production Tracker', path: '/production/tracker', icon: Factory },
      { name: 'Al Rod Tracker', path: '/production/al-rod', icon: Zap },
      { name: 'Check against sheet', path: '/production/check', icon: FileSpreadsheet }
    ]},
    { section: 'Quality', items: [
      { name: 'Inspection & Dispatch', path: '/inspection', icon: ClipboardCheck }
    ]},
    { section: 'Orders', items: [
      { name: 'Tenders', path: '/tenders', icon: FileText }
    ]},
    { section: 'Reports', items: [
      { name: 'Reports', path: '/reports', icon: BarChart2 }
    ]}
  ];

  return (
    <aside 
      className="glass-dark"
      style={{
        width: collapsed ? '80px' : '280px',
        height: '100vh',
        position: 'fixed',
        left: 0,
        top: 0,
        display: 'flex',
        flexDirection: 'column',
        transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        zIndex: 100,
        overflowY: 'auto',
        borderRight: '1px solid var(--color-border)'
      }}
    >
      {/* Logo Area */}
      <div style={{
        padding: '1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: collapsed ? 'center' : 'space-between',
        borderBottom: '1px solid var(--color-border)',
        minHeight: '80px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', overflow: 'hidden' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--color-primary), #9d96ff)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Zap size={20} color="white" fill="white" />
          </div>
          {!collapsed && (
            <span style={{ 
              fontWeight: 700, 
              fontSize: '1.25rem',
              background: 'linear-gradient(to right, #fff, #a5b4fc)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              whiteSpace: 'nowrap'
            }}>
              TransformaERP
            </span>
          )}
        </div>
      </div>

      {/* Nav Links */}
      <nav style={{ flex: 1, padding: '1rem 0' }}>
        {navItems.map((group, idx) => (
          <div key={idx} style={{ marginBottom: '1.5rem' }}>
            {!collapsed && (
              <div style={{
                padding: '0 1.5rem',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--color-text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginBottom: '0.5rem'
              }}>
                {group.section}
              </div>
            )}
            <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', padding: '0 0.75rem' }}>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname.startsWith(item.path) && (item.path !== '/' || location.pathname === '/');
                
                return (
                  <li key={item.path} title={collapsed ? item.name : ''}>
                    <Link
                      to={item.path}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: collapsed ? 'center' : 'flex-start',
                        gap: '1rem',
                        padding: '0.75rem',
                        borderRadius: 'var(--radius-md)',
                        color: isActive ? '#fff' : 'var(--color-text-secondary)',
                        backgroundColor: isActive ? 'rgba(108, 99, 255, 0.15)' : 'transparent',
                        position: 'relative',
                        textDecoration: 'none'
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                        e.currentTarget.style.color = '#fff';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = isActive ? 'rgba(108, 99, 255, 0.15)' : 'transparent';
                        e.currentTarget.style.color = isActive ? '#fff' : 'var(--color-text-secondary)';
                      }}
                    >
                      {isActive && (
                        <div style={{
                          position: 'absolute',
                          left: 0,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          height: '20px',
                          width: '3px',
                          backgroundColor: 'var(--color-primary)',
                          borderRadius: '0 4px 4px 0'
                        }} />
                      )}
                      <Icon size={20} color={isActive ? 'var(--color-primary)' : 'currentColor'} />
                      {!collapsed && (
                        <span style={{ fontWeight: isActive ? 600 : 500, whiteSpace: 'nowrap' }}>
                          {item.name}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Settings & Toggle */}
      <div style={{ padding: '1rem', borderTop: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <Link
          to="/settings"
          title={collapsed ? 'Settings' : ''}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'flex-start',
            gap: '1rem',
            padding: '0.75rem',
            borderRadius: 'var(--radius-md)',
            color: location.pathname === '/settings' ? '#fff' : 'var(--color-text-secondary)',
            backgroundColor: location.pathname === '/settings' ? 'rgba(108, 99, 255, 0.15)' : 'transparent',
            textDecoration: 'none'
          }}
          onMouseEnter={(e) => { e.currentTarget.style.color = '#fff'; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = location.pathname === '/settings' ? '#fff' : 'var(--color-text-secondary)'; }}
        >
          <Settings size={20} />
          {!collapsed && <span style={{ fontWeight: 500 }}>Settings</span>}
        </Link>

        <button
          onClick={onToggle}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
            padding: '0.75rem',
            borderRadius: 'var(--radius-md)',
            color: 'var(--color-text-secondary)',
            backgroundColor: 'rgba(255,255,255,0.02)',
            border: '1px solid var(--color-border)',
            marginTop: '0.5rem'
          }}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = '#fff'; }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.02)'; e.currentTarget.style.color = 'var(--color-text-secondary)'; }}
        >
          {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>
    </aside>
  );
}
