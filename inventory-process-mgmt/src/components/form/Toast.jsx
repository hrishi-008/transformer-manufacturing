/**
 * Small "Saved ✓" / "Could not save" messages in the corner of the screen. They replace
 * browser alert() boxes (which block the page) and the silent failures some forms had.
 */
import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback(id => setToasts(t => t.filter(x => x.id !== id)), []);

  const push = useCallback((tone, message, ms) => {
    const id = nextId.current++;
    setToasts(t => [...t.slice(-3), { id, tone, message }]);
    setTimeout(() => dismiss(id), ms);
  }, [dismiss]);

  const api = useMemo(() => ({
    success: msg => push('success', msg, 4000),
    error:   msg => push('error', msg, 8000),
  }), [push]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      {createPortal(<div className="fk-toasts" aria-live="polite">
        {toasts.map(t => (
          <div key={t.id} className={`fk-toast fk-toast-${t.tone}`} role={t.tone === 'error' ? 'alert' : 'status'}>
            {t.tone === 'success'
              ? <CheckCircle2 size={18} color="var(--color-success)" />
              : <AlertCircle size={18} color="var(--color-danger)" />}
            <div>{t.message}</div>
            <button type="button" aria-label="Close" onClick={() => dismiss(t.id)}><X size={16} /></button>
          </div>
        ))}
      </div>, document.body)}
    </ToastContext.Provider>
  );
}

const fallback = {
  success: msg => console.info(msg),
  error:   msg => window.alert(msg),
};

export function useToast() {
  return useContext(ToastContext) || fallback;
}

/** Turn a database error into words a shop-floor user can act on. */
export function friendlyError(err) {
  const msg = String(err?.message || err || '');
  if (/relation .* does not exist|could not find the table/i.test(msg)) {
    return 'The database is not set up for this yet. Please tell your admin (setup step not run).';
  }
  if (/row-level security|violates row-level/i.test(msg)) {
    return 'Your login is not linked to the company yet, so the save was blocked. Please tell your admin.';
  }
  if (/failed to fetch|network/i.test(msg)) {
    return 'No internet connection to the server. Check the connection and press Save again — nothing was lost.';
  }
  return msg || 'Something went wrong while saving.';
}
