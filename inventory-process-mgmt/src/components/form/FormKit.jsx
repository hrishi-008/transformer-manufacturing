/**
 * FormKit — the building blocks every entry form in the app is made from, so that recording
 * production, a rod receipt, an inspection or a material issue all look and behave the same:
 *
 *   • short choices are big buttons, not dropdowns
 *   • dates have "Today" and "Yesterday" buttons
 *   • quantities per kVA sit in one row of boxes; Enter moves to the next box, like Excel
 *   • optional fields are folded away under "More details"
 *   • problems are shown in plain words next to the Save button
 */
import React, { useMemo, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, ChevronRight, Info, Search, X } from 'lucide-react';
import { todayISO, daysFromToday, friendlyDate } from '../../lib/dates';

// ─── Layout pieces ───────────────────────────────────────────────────────────

/** A numbered section: "1  What happened?" */
export function Step({ n, title, hint, right, children }) {
  return (
    <section className="fk-step">
      <div className="fk-step-head">
        <div className="fk-step-title">
          {n != null && <span className="fk-step-num">{n}</span>}
          {title}
        </div>
        {right}
      </div>
      {hint && <div className="fk-hint">{hint}</div>}
      {children}
    </section>
  );
}

/** A labelled field with optional help text. */
export function Field({ label, hint, optional, required, htmlFor, children }) {
  return (
    <div>
      {label && (
        <label className="fk-label" htmlFor={htmlFor}>
          {label}
          {required && <span className="fk-req" aria-hidden>*</span>}
          {optional && <span className="fk-opt">(optional)</span>}
        </label>
      )}
      {children}
      {hint && <div className="fk-hint" style={{ marginTop: '0.3rem' }}>{hint}</div>}
    </div>
  );
}

/** Folded section for fields most people skip. */
export function MoreDetails({ title = 'More details', filled = 0, defaultOpen = false, children }) {
  return (
    <details className="fk-more" open={defaultOpen || undefined}>
      <summary>
        <ChevronRight size={16} className="fk-more-chevron" />
        {title} <span className="fk-opt" style={{ color: 'var(--color-text-muted)', fontSize: '0.78rem' }}>(optional)</span>
        {filled > 0 && <span className="fk-more-filled">{filled} filled</span>}
      </summary>
      <div className="fk-more-body">{children}</div>
    </details>
  );
}

/** Inline message. tone: info | warn | error | success */
export function FormMessage({ tone = 'info', children }) {
  if (!children) return null;
  const Icon = { info: Info, warn: AlertTriangle, error: AlertCircle, success: CheckCircle2 }[tone] || Info;
  return (
    <div className={`fk-msg fk-msg-${tone}`} role={tone === 'error' ? 'alert' : undefined}>
      <Icon size={16} />
      <div>{children}</div>
    </div>
  );
}

/** Save bar: a one-line summary of what will be saved, any problem, and the buttons. */
export function FormActions({ summary, error, onCancel, saving, saveLabel = 'Save', saveTone = 'primary', disabled }) {
  return (
    <div className="fk-actions">
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <div className="fk-actions-row" style={{ alignItems: 'center' }}>
        {summary && <div className="fk-summary" style={{ marginRight: 'auto' }}>{summary}</div>}
        {onCancel && <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>}
        <button type="submit" className={`btn btn-${saveTone}`} disabled={saving || disabled}>
          {saving ? 'Saving…' : saveLabel}
        </button>
      </div>
    </div>
  );
}

// ─── Choices ─────────────────────────────────────────────────────────────────

const norm = o => (typeof o === 'object' && o !== null ? o : { value: o, label: String(o) });

/** Row of big buttons for a short list of choices (kVA, DISCOM, unit…). */
export function ChoiceChips({ options, value, onChange, columns, small, ariaLabel, allowNone }) {
  const opts = options.map(norm);
  return (
    <div
      className={`fk-chips${columns ? ' fk-cols' : ''}`}
      style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}
      role="radiogroup"
      aria-label={ariaLabel}
    >
      {opts.map(o => {
        const active = String(value) === String(o.value);
        const Icon = o.icon;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={active}
            title={o.hint}
            disabled={o.disabled}
            className={`fk-chip${small ? ' fk-chip-sm' : ''}${active ? ' active' : ''}`}
            onClick={() => onChange(allowNone && active ? '' : o.value)}
          >
            {Icon && <Icon size={15} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Large cards with an icon and one line of explanation — for "What happened?". */
export function ChoiceCards({ options, value, onChange, ariaLabel }) {
  return (
    <div className="fk-cards" role="radiogroup" aria-label={ariaLabel}>
      {options.map(o => {
        const active = value === o.value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            className={`fk-card${active ? ' active' : ''}`}
            onClick={() => onChange(o.value)}
          >
            {Icon && <span className="fk-card-icon"><Icon size={18} /></span>}
            <span>
              <div className="fk-card-title">{o.label}</div>
              {o.description && <div className="fk-card-desc">{o.description}</div>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ─── Date ────────────────────────────────────────────────────────────────────

/** "Today" · "Yesterday" · a calendar box, and the chosen date said in words. */
export function DateQuick({ value, onChange, min, max, id }) {
  const today = todayISO();
  const yesterday = daysFromToday(-1);
  return (
    <div>
      <div className="fk-date">
        <button type="button" className={`fk-chip${value === today ? ' active' : ''}`} onClick={() => onChange(today)}>Today</button>
        <button type="button" className={`fk-chip${value === yesterday ? ' active' : ''}`} onClick={() => onChange(yesterday)}>Yesterday</button>
        <input
          id={id}
          type="date"
          className="input"
          aria-label="Pick another date"
          value={value || ''}
          min={min}
          max={max}
          onChange={e => onChange(e.target.value)}
        />
      </div>
      {value && <div className="fk-date-said" style={{ marginTop: '0.35rem' }}>{friendlyDate(value)}</div>}
    </div>
  );
}

// ─── Numbers ─────────────────────────────────────────────────────────────────

/**
 * Enter in a quantity box jumps to the next box inside the nearest [data-cell-scope],
 * the way Enter moves down a column in Excel. It never submits the form by accident.
 */
export function focusNextCell(e) {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const scope = e.currentTarget.closest('[data-cell-scope]');
  if (!scope) return;
  const cells = [...scope.querySelectorAll('input[data-cell]:not(:disabled)')];
  const i = cells.indexOf(e.currentTarget);
  const next = cells[i + 1];
  if (next) { next.focus(); next.select?.(); }
}

const numberProps = {
  type: 'number',
  inputMode: 'decimal',
  step: 'any',
  // A mouse wheel over a focused number box silently changes it — stop that.
  onWheel: e => e.currentTarget.blur(),
  onFocus: e => e.currentTarget.select(),
};

/** One number box with its unit written inside it. */
export function NumberInput({ value, onChange, unit, large, min = 0, id, placeholder = '0', autoFocus, ...rest }) {
  return (
    <div className={`fk-num${unit ? ' has-unit' : ''}${large ? ' fk-num-lg' : ''}`}>
      <input
        {...numberProps}
        id={id}
        className="input"
        min={min}
        value={value}
        placeholder={placeholder}
        autoFocus={autoFocus}
        onChange={e => onChange(e.target.value)}
        {...rest}
      />
      {unit && <span className="fk-num-unit">{unit}</span>}
    </div>
  );
}

const fmt = n => (Number.isInteger(n) ? String(n) : (+n).toFixed(2));

/**
 * A row of boxes, one per kVA rating. Shows the running total so people can check
 * against their paper slip before saving.
 *   sub(kva)      → small text under a box (e.g. "= 9.5 jobs")
 *   isOff(kva)    → disable a box (e.g. no kg factor known)
 *   unit          → "jobs", "kg", "nos"…
 */
export function KvaQuantities({ ratings, values, onChange, unit, sub, isOff, totalLabel = 'Total', sign = '', placeholder = '0' }) {
  const total = ratings.reduce((s, k) => s + (parseFloat(values[k]) || 0), 0);
  return (
    <div data-cell-scope>
      <div className="fk-kva">
        {ratings.map(kva => {
          const off = isOff?.(kva);
          const v = values[kva] ?? '';
          const subText = sub?.(kva);
          return (
            <label key={kva} className={`fk-kva-cell${v !== '' && +v ? ' filled' : ''}${off ? ' off' : ''}`}>
              <span className="fk-kva-name">{kva} kVA</span>
              <input
                {...numberProps}
                data-cell
                min={0}
                className="input"
                value={v}
                disabled={off}
                placeholder={off ? '—' : placeholder}
                aria-label={`${kva} kVA${unit ? ` in ${unit}` : ''}`}
                onKeyDown={focusNextCell}
                onChange={e => onChange({ ...values, [kva]: e.target.value })}
              />
              <span className={`fk-kva-sub${subText?.warn ? ' warn' : ''}`}>{subText?.text ?? subText ?? ''}</span>
            </label>
          );
        })}
      </div>
      {total > 0 && (
        <div className="fk-total" style={{ marginTop: '0.5rem' }}>
          {totalLabel}: <strong>{sign}{fmt(total)}{unit ? ` ${unit}` : ''}</strong>
        </div>
      )}
    </div>
  );
}

// ─── Text with suggestions ───────────────────────────────────────────────────

/** A text box with one-click suggestions underneath (vendors used before, common reasons…). */
export function SuggestInput({ value, onChange, suggestions = [], placeholder, id, label = 'Recent:', max = 6 }) {
  const q = (value || '').trim().toLowerCase();
  const shown = suggestions
    .filter(s => s.toLowerCase() !== q && (!q || s.toLowerCase().includes(q)))
    .slice(0, max);
  return (
    <div>
      <input id={id} type="text" className="input" value={value} placeholder={placeholder}
        autoComplete="off" onChange={e => onChange(e.target.value)} />
      {shown.length > 0 && (
        <div className="fk-suggest">
          <span className="fk-suggest-label">{label}</span>
          {shown.map(s => (
            <button key={s} type="button" className="fk-chip fk-chip-sm" onClick={() => onChange(s)}>{s}</button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Item picker ─────────────────────────────────────────────────────────────

/**
 * Search-as-you-type item chooser. A long dropdown of 100+ store items is hard to use;
 * typing two or three letters is not. Recently used items are listed first.
 */
export function ItemPicker({ items, value, onChange, recentIds = [], extra }) {
  const [q, setQ] = useState('');
  const [hl, setHl] = useState(0);
  const inputRef = useRef(null);
  const selected = items.find(i => String(i.id) === String(value));

  const matches = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const rank = id => { const r = recentIds.indexOf(String(id)); return r === -1 ? 999 : r; };
    const list = needle
      ? items.filter(i => `${i.name} ${i.description || ''} ${i.category || ''}`.toLowerCase().includes(needle))
      : [...items].sort((a, b) => rank(a.id) - rank(b.id));
    return list.slice(0, 8);
  }, [items, q, recentIds]);

  if (selected) {
    return (
      <div className="fk-picked">
        <div>
          <div className="fk-picked-name">{selected.name}</div>
          <div className="fk-picked-meta">Unit: {selected.unit || '—'}{extra ? ` · ${extra(selected)}` : ''}</div>
        </div>
        <button type="button" className="btn btn-secondary btn-sm"
          onClick={() => { onChange(''); setQ(''); setTimeout(() => inputRef.current?.focus(), 0); }}>
          <X size={14} /> Change
        </button>
      </div>
    );
  }

  const choose = it => { onChange(it.id); setQ(''); };

  return (
    <div className="fk-picker">
      <div style={{ position: 'relative' }}>
        <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
        <input
          ref={inputRef}
          type="text"
          className="input"
          style={{ paddingLeft: '2.4rem', minHeight: 42 }}
          placeholder={items.length ? 'Type a few letters of the item name…' : 'No items yet — add them in Items Master'}
          value={q}
          autoComplete="off"
          onChange={e => { setQ(e.target.value); setHl(0); }}
          onKeyDown={e => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setHl(h => Math.min(h + 1, matches.length - 1)); }
            if (e.key === 'ArrowUp')   { e.preventDefault(); setHl(h => Math.max(h - 1, 0)); }
            if (e.key === 'Enter')     { e.preventDefault(); if (matches[hl]) choose(matches[hl]); }
          }}
        />
      </div>
      {items.length > 0 && (
        <div className="fk-picker-list" role="listbox">
          {!q && recentIds.length > 0 && <div className="fk-hint" style={{ padding: '0.4rem 0.75rem' }}>Recently used first</div>}
          {matches.map((it, i) => (
            <button key={it.id} type="button" role="option" aria-selected={i === hl}
              className={`fk-picker-opt${i === hl ? ' hl' : ''}`} onClick={() => choose(it)}>
              <span>{it.name}</span>
              <small>{it.unit}</small>
            </button>
          ))}
          {matches.length === 0 && <div className="fk-hint" style={{ padding: '0.75rem' }}>No item matches “{q}”.</div>}
        </div>
      )}
    </div>
  );
}
