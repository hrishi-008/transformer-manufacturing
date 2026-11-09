import React, { useState, useMemo } from 'react';
import { Search, ChevronUp, ChevronDown, Inbox, ChevronLeft, ChevronRight } from 'lucide-react';

// Columns may be written either way:
//   { key, label, render(value, row) }      — Dashboard
//   { header, accessor: 'field' | row => … } — Inward, Issue, Items Master
// Both used to be needed and only the first was read, so those three tables rendered blank.
const colKey = (col, i) => col.key ?? (typeof col.accessor === 'string' ? col.accessor : `__col${i}`);
const colLabel = col => col.label ?? col.header ?? '';
const cellValue = (col, row, i) => {
  if (col.render) return col.render(row[colKey(col, i)], row);
  if (typeof col.accessor === 'function') return col.accessor(row);
  return row[colKey(col, i)];
};

export default function DataTable({
  columns: rawColumns = [],
  data = [],
  loading: loadingProp = false,
  isLoading = false,
  emptyMessage = 'No data available',
  onRowClick,
  searchable = false,
  actions = []
}) {
  const loading = loadingProp || isLoading;
  // Function accessors can't be sorted by a field name, so they are not sortable.
  const columns = useMemo(() => rawColumns.map((c, i) => ({
    ...c,
    key: colKey(c, i),
    sortable: c.sortable ?? (typeof c.accessor === 'function' ? false : undefined),
  })), [rawColumns]);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const filteredData = useMemo(() => {
    if (!searchable || !searchTerm) return data;
    const lowerSearch = searchTerm.toLowerCase();
    return data.filter(item => 
      columns.some(col => {
        const val = item[col.key];
        return val && String(val).toLowerCase().includes(lowerSearch);
      })
    );
  }, [data, searchTerm, searchable, columns]);

  const sortedData = useMemo(() => {
    let sortableItems = [...filteredData];
    if (sortConfig.key !== null) {
      sortableItems.sort((a, b) => {
        if (a[sortConfig.key] < b[sortConfig.key]) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (a[sortConfig.key] > b[sortConfig.key]) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableItems;
  }, [filteredData, sortConfig]);

  const totalPages = Math.ceil(sortedData.length / rowsPerPage);
  const paginatedData = sortedData.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );

  return (
    <div className="card">
      {searchable && (
        <div className="card-header" style={{ padding: '1rem 1.5rem' }}>
          <div style={{ position: 'relative', width: '300px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '10px', color: 'var(--color-text-muted)' }} />
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="input"
              style={{ paddingLeft: '2.5rem' }}
            />
          </div>
        </div>
      )}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {columns.map((col, idx) => (
                <th 
                  key={idx} 
                  style={{ 
                    width: col.width || 'auto',
                    cursor: col.sortable !== false ? 'pointer' : 'default',
                    userSelect: 'none'
                  }}
                  onClick={() => col.sortable !== false && handleSort(col.key)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {colLabel(col)}
                    {col.sortable !== false && sortConfig.key === col.key && (
                      sortConfig.direction === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                    )}
                  </div>
                </th>
              ))}
              {actions.length > 0 && <th style={{ width: '100px', textAlign: 'right' }}>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx}>
                  {columns.map((col, cIdx) => (
                    <td key={cIdx}>
                      <div style={{ height: '20px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '4px', animation: 'pulse 1.5s infinite' }}></div>
                    </td>
                  ))}
                  {actions.length > 0 && <td></td>}
                </tr>
              ))
            ) : paginatedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (actions.length > 0 ? 1 : 0)} style={{ textAlign: 'center', padding: '3rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', color: 'var(--color-text-muted)' }}>
                    <Inbox size={48} style={{ marginBottom: '1rem', opacity: 0.5 }} />
                    <p>{emptyMessage}</p>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedData.map((row, rIdx) => (
                <tr 
                  key={rIdx} 
                  onClick={() => onRowClick && onRowClick(row)}
                  style={{ cursor: onRowClick ? 'pointer' : 'default' }}
                >
                  {columns.map((col, cIdx) => (
                    <td key={cIdx}>
                      {cellValue(col, row, cIdx)}
                    </td>
                  ))}
                  {actions.length > 0 && (
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                        {actions.map((action, aIdx) => {
                          const Icon = action.icon;
                          return (
                            <button
                              key={aIdx}
                              onClick={(e) => { e.stopPropagation(); action.onClick(row); }}
                              className={`btn btn-sm ${action.variant ? `btn-${action.variant}` : 'btn-secondary'}`}
                              title={action.label}
                            >
                              {Icon ? <Icon size={14} /> : action.label}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {!loading && sortedData.length > 0 && (
        <div className="card-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
            Showing {((currentPage - 1) * rowsPerPage) + 1} to {Math.min(currentPage * rowsPerPage, sortedData.length)} of {sortedData.length} entries
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button 
              className="btn btn-sm btn-secondary" 
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(p => p - 1)}
            >
              <ChevronLeft size={16} />
            </button>
            <span style={{ padding: '0.25rem 0.75rem', fontSize: '0.875rem', backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: '4px' }}>
              {currentPage} / {totalPages}
            </span>
            <button 
              className="btn btn-sm btn-secondary" 
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(p => p + 1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
