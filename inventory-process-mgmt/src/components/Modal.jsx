import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ isOpen, onClose, title, children, size = 'md', footer }) {
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizeWidths = {
    sm: '400px',
    md: '600px',
    lg: '800px',
    xl: '1140px'
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="modal-content animate-slide-up" 
        style={{ width: sizeWidths[size], maxWidth: '100%' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="card-header" style={{ padding: '1rem 1.5rem', backgroundColor: 'rgba(255,255,255,0.02)' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#fff', margin: 0 }}>{title}</h2>
          <button 
            onClick={onClose}
            style={{ color: 'var(--color-text-secondary)', padding: '0.25rem' }}
            onMouseEnter={e => e.currentTarget.style.color = '#fff'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--color-text-secondary)'}
          >
            <X size={20} />
          </button>
        </div>
        
        <div className="card-body" style={{ overflowY: 'auto' }}>
          {children}
        </div>

        {footer && (
          <div className="card-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
