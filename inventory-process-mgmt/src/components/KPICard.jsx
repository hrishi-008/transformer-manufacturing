import React from 'react';

export default function KPICard({ 
  title, 
  value, 
  unit = '', 
  icon: Icon, 
  trend, 
  color = 'primary',
  loading = false,
  onClick
}) {
  const colorMap = {
    primary: { bg: 'rgba(108, 99, 255, 0.1)', fg: 'var(--color-primary)' },
    success: { bg: 'rgba(0, 212, 170, 0.1)', fg: 'var(--color-success)' },
    warning: { bg: 'rgba(245, 158, 11, 0.1)', fg: 'var(--color-warning)' },
    danger: { bg: 'rgba(255, 107, 107, 0.1)', fg: 'var(--color-danger)' }
  };

  const currentColors = colorMap[color];

  return (
    <div 
      className="card animate-slide-up"
      onClick={onClick}
      style={{ 
        cursor: onClick ? 'pointer' : 'default',
        transition: 'transform 0.2s, box-shadow 0.2s',
        position: 'relative',
        overflow: 'hidden'
      }}
      onMouseEnter={(e) => {
        if (onClick) {
          e.currentTarget.style.transform = 'translateY(-4px)';
          e.currentTarget.style.boxShadow = 'var(--shadow-lg)';
        }
      }}
      onMouseLeave={(e) => {
        if (onClick) {
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.boxShadow = 'none';
        }
      }}
    >
      {/* Decorative gradient blur in background */}
      <div style={{
        position: 'absolute',
        top: '-50%',
        right: '-10%',
        width: '100px',
        height: '100px',
        background: currentColors.fg,
        opacity: 0.1,
        filter: 'blur(40px)',
        borderRadius: '50%',
        zIndex: 0
      }}></div>

      <div className="card-body" style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--color-text-secondary)', margin: 0 }}>
            {title}
          </h3>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            backgroundColor: currentColors.bg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            {Icon && <Icon size={20} color={currentColors.fg} />}
          </div>
        </div>
        
        <div>
          {loading ? (
            <div style={{ height: '36px', width: '60%', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '4px', animation: 'pulse 1.5s infinite' }}></div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
              <span style={{ fontSize: '2rem', fontWeight: 700, color: '#fff' }}>
                {value}
              </span>
              {unit && <span style={{ fontSize: '1rem', color: 'var(--color-text-muted)' }}>{unit}</span>}
            </div>
          )}
        </div>

        {trend !== undefined && !loading && (
          <div style={{ 
            fontSize: '0.75rem', 
            fontWeight: 500, 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.25rem',
            color: trend > 0 ? 'var(--color-success)' : trend < 0 ? 'var(--color-danger)' : 'var(--color-text-muted)'
          }}>
            <span>{trend > 0 ? '↑' : trend < 0 ? '↓' : '−'}</span>
            <span>{Math.abs(trend)}% from last month</span>
          </div>
        )}
      </div>
    </div>
  );
}
