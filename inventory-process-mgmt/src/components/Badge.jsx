import React from 'react';

export default function Badge({ label, variant = 'neutral', size = 'md' }) {
  const baseClasses = 'inline-flex items-center justify-center font-medium rounded-full';
  
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-sm'
  };
  
  // As this uses vanilla CSS primarily via index.css, we map variants to index.css badge classes or style them inline if needed.
  // We'll use CSS classes assuming they exist in a standard framework or we can just apply our theme colors.
  const variantClasses = {
    success: 'badge-success',
    warning: 'badge-warning',
    danger: 'badge-danger',
    info: 'badge-info',
    neutral: 'badge-neutral'
  };

  const inlineStyles = {
    success: { backgroundColor: 'rgba(0, 212, 170, 0.15)', color: 'var(--color-success)', border: '1px solid rgba(0, 212, 170, 0.3)' },
    warning: { backgroundColor: 'rgba(245, 158, 11, 0.15)', color: 'var(--color-warning)', border: '1px solid rgba(245, 158, 11, 0.3)' },
    danger: { backgroundColor: 'rgba(255, 107, 107, 0.15)', color: 'var(--color-danger)', border: '1px solid rgba(255, 107, 107, 0.3)' },
    info: { backgroundColor: 'rgba(59, 130, 246, 0.15)', color: 'var(--color-info)', border: '1px solid rgba(59, 130, 246, 0.3)' },
    neutral: { backgroundColor: 'rgba(255, 255, 255, 0.05)', color: 'var(--color-text-secondary)', border: '1px solid rgba(255, 255, 255, 0.1)' }
  };

  return (
    <span 
      className={`badge ${sizeClasses[size]}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: '500',
        borderRadius: '9999px',
        padding: size === 'sm' ? '0.125rem 0.5rem' : '0.25rem 0.75rem',
        fontSize: size === 'sm' ? '0.75rem' : '0.875rem',
        ...inlineStyles[variant]
      }}
    >
      {label}
    </span>
  );
}
