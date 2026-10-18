import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { FileSpreadsheet, CheckCircle, AlertTriangle, Upload } from 'lucide-react';
import SEED_DATA from '../../lib/seedData.js';
import { checkWorkbook, stageLabel, wipLabel } from '../../lib/sheetCheck';

// Upload the latest production workbook; see how the app's figures compare, day by day.
// Nothing is saved: the file is read in the browser and thrown away.

const fmt = (v) => (v === null || v === undefined ? '—' : Number.isInteger(v) ? v : (+v).toFixed(2));

const th = { padding: '0.5rem 0.75rem', textAlign: 'left', background: 'var(--color-elevated)', color: 'var(--color-text-muted)', fontSize: '0.68rem', textTransform: 'uppercase' };
const td = { padding: '0.45rem 0.75rem', borderBottom: '1px solid var(--color-border)', fontSize: '0.8rem' };

export default function SheetCheck() {
  const [live, setLive] = useState(null);
  const [report, setReport] = useState(null);
  const [fileName, setFileName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const all = async (table, dateField, line = true) => {
      try {
        let q = supabase.from(table).select('*');
        if (line) q = q.eq('production_line_name', 'Chintamani');
        const { data, error: err } = await q.order(dateField, { ascending: true });
        return err ? [] : (data || []);
      } catch {
        return [];
      }
    };
    Promise.all([
      all('production_entries', 'entry_date'),
      all('vendor_receipts', 'receipt_date'),
      all('stock_adjustments', 'adjustment_date'),
      all('al_rod_entries', 'date', false),
    ]).then(([entries, receipts, adjustments, alRod]) => setLive({ entries, receipts, adjustments, alRod }));
  }, []);

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true); setError(''); setReport(null); setFileName(file.name);
    try {
      const XLSX = await import('xlsx');
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      const rep = checkWorkbook(wb, SEED_DATA, live || {});
      if (rep.error) setError(rep.error); else setReport(rep);
    } catch (err) {
      setError('Could not read that file: ' + err.message);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const appRowCount = live ? live.entries.length + live.receipts.length + live.adjustments.length + live.alRod.length : 0;
  const shownDays = report ? report.withDiffs : [];
  const trialDays = report ? report.days.filter(d => !d.fromImport) : [];
  const clean = report && report.withDiffs.length === 0 && report.alRod.length === 0;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileSpreadsheet size={24} color="var(--color-primary)" /> Check against sheet
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            Upload your latest production workbook. The app compares its figures with the sheet&apos;s, day by day.
          </p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
          <div>
            The app holds the sheet&apos;s history from <strong>{SEED_DATA.chintamani.opening_date}</strong> to{' '}
            <strong>{SEED_DATA.chintamani.last_real_date}</strong>. Days after that come only from what is keyed in the app
            {live ? <> — <strong>{appRowCount}</strong> row{appRowCount === 1 ? '' : 's'} so far.</> : <> (loading…)</>}
          </div>
          <div>
            For each day the check looks at three things: <strong>entries</strong> (each stage and rating),{' '}
            <strong>hand-typed +N / −N</strong> on a balance (bought in, sent out, stock counts), and the{' '}
            <strong>closing balances</strong>. The first day a balance differs is where to look.
          </div>
          <label className="btn btn-primary" style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', cursor: live ? 'pointer' : 'wait' }}>
            <Upload size={16} /> {busy ? 'Reading…' : 'Choose workbook (.xlsx)'}
            <input type="file" accept=".xlsx,.xlsm" onChange={onFile} disabled={!live || busy} style={{ display: 'none' }} />
          </label>
          <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
            Save the workbook in Excel before uploading, so its formulas carry their latest results. The file stays on this computer.
          </div>
        </div>
      </div>

      {error && (
        <div className="card" style={{ padding: '1rem', borderLeft: '3px solid var(--color-danger)', color: 'var(--color-danger)', marginBottom: '1rem' }}>{error}</div>
      )}

      {report && (
        <>
          <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1.25rem', borderLeft: `3px solid ${clean ? 'var(--color-success)' : 'var(--color-warning)'}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '1rem', color: clean ? 'var(--color-success)' : 'var(--color-warning)' }}>
              {clean ? <CheckCircle size={20} /> : <AlertTriangle size={20} />}
              {clean ? 'The app matches the sheet on every day.' : `${report.withDiffs.length} day(s) differ${report.alRod.length ? `, plus ${report.alRod.length} Al rod day(s)` : ''}.`}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', marginTop: '0.5rem', lineHeight: 1.6 }}>
              {fileName} · tab <strong>{report.tab}</strong> · sheet runs {report.opening} → <strong>{report.lastDate}</strong> · {report.cellsChecked.toLocaleString()} cells compared
              <br />
              Days after the import ({SEED_DATA.chintamani.last_real_date}): <strong>{trialDays.length}</strong>, of which{' '}
              <strong>{trialDays.filter(d => d.entries.length || d.movements.length || d.balances.length).length}</strong> differ.
              {report.firstBalanceDiff && <> First balance difference: <strong>{report.firstBalanceDiff}</strong>.</>}
              {report.alTab && <> Al rod tab <strong>{report.alTab}</strong>: {report.alRod.length ? `${report.alRod.length} day(s) differ, first ${report.alRod[0].date}` : 'matches'}.</>}
            </div>
            {report.notes.map((n, i) => <div key={i} style={{ fontSize: '0.8rem', color: 'var(--color-warning)', marginTop: '0.4rem' }}>{n}</div>)}
          </div>

          {shownDays.map(d => (
            <div key={d.date} className="card" style={{ marginBottom: '1rem' }}>
              <div className="card-header">
                <h3 style={{ margin: 0, fontWeight: 600, fontSize: '0.95rem' }}>
                  {d.date} <span style={{ fontWeight: 400, fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>sheet row {d.row}{d.fromImport ? ' · inside the imported history — an app entry on this date, or the sheet was edited since' : ''}</span>
                </h3>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead><tr>{['What', 'Stage', 'kVA', 'Sheet', 'App', 'Cell'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
                  <tbody>
                    {d.entries.map((x, i) => (
                      <tr key={`e${i}`}><td style={td}>Entry</td><td style={td}>{stageLabel(x.stage)}</td><td style={td}>{x.kva}</td>
                        <td style={td}>{fmt(x.sheet)}</td><td style={td}>{fmt(x.app)}</td><td style={{ ...td, fontFamily: 'monospace' }}>{x.cell}</td></tr>
                    ))}
                    {d.movements.map((x, i) => (
                      <tr key={`m${i}`}><td style={td}>+N / −N</td><td style={td}>{wipLabel(x.wipKey)}</td><td style={td}>{x.kva}</td>
                        <td style={td}>{fmt(x.sheet)}</td><td style={td}>{fmt(x.app)}</td><td style={{ ...td, fontFamily: 'monospace' }} title={x.formula ? `=${x.formula}` : ''}>{x.cell}</td></tr>
                    ))}
                    {d.balances.map((x, i) => (
                      <tr key={`b${i}`} style={{ opacity: d.entries.length || d.movements.length ? 0.7 : 1 }}>
                        <td style={td}>Balance</td><td style={td}>{wipLabel(x.wipKey)}</td><td style={td}>{x.kva}</td>
                        <td style={td}>{fmt(x.sheet)}</td><td style={{ ...td, color: 'var(--color-warning)' }}>{fmt(x.app)}</td><td style={{ ...td, fontFamily: 'monospace' }}>{x.cell}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}

          {report.alRod.length > 0 && (
            <div className="card">
              <div className="card-header"><h3 style={{ margin: 0, fontWeight: 600, fontSize: '0.95rem' }}>Al rod stock — days that differ</h3></div>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr>{['Date', 'Sheet (kg)', 'App (kg)', 'Difference'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
                <tbody>
                  {report.alRod.slice(0, 60).map(x => (
                    <tr key={x.date}><td style={td}>{x.date}</td><td style={td}>{fmt(x.sheet)}</td><td style={td}>{fmt(x.app)}</td><td style={td}>{fmt(x.app - x.sheet)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
