import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, LoaderCircle, Lock, RefreshCw, Search } from 'lucide-react';
import { actionLabel, fetchAuditLog, type AuditPage } from '../../services/auditApi';
import { C, buttonStyle, cardStyle, selectStyle } from '../misuse/misuseTheme';

const PAGE_SIZE = 50;

const formatWhen = (iso: string) => {
  const d = new Date(iso.endsWith('Z') || iso.includes('+') ? iso : `${iso}Z`);
  return {
    day: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
    time: d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
  };
};

const ENTITY_LABELS: Record<string, string> = {
  SimCard: 'SIM card', Application: 'Application', Employee: 'Employee', MisuseAlert: 'Misuse alerts', CdrImport: 'Usage data',
};

/** Read-only list of administrator actions. Entries cannot be edited or deleted (the database rejects it). */
export const AuditLogView: React.FC = () => {
  const [action, setAction] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [result, setResult] = useState<{ key: string; data: AuditPage | null; error: string } | null>(null);

  // Search runs 300 ms after typing stops
  useEffect(() => {
    const next = searchInput.trim();
    if (next === search) return;
    const t = setTimeout(() => { setSearch(next); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [searchInput, search]);

  const requestKey = JSON.stringify({ action, search, from, to, page, refreshKey });
  useEffect(() => {
    let current = true;
    fetchAuditLog({ action, q: search, from, to, page, pageSize: PAGE_SIZE })
      .then((data) => { if (current) setResult({ key: requestKey, data, error: '' }); })
      .catch((e: Error) => { if (current) setResult({ key: requestKey, data: null, error: e.message }); });
    return () => { current = false; };
  }, [action, search, from, to, page, requestKey]);

  const loading = result?.key !== requestKey;
  const data = result?.data;
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const filtered = Boolean(action || search || from || to);

  const th: React.CSSProperties = { padding: '12px 18px' };
  const td: React.CSSProperties = { padding: '13px 18px', verticalAlign: 'top' };
  const dateInput: React.CSSProperties = { ...selectStyle, padding: '8px 10px', colorScheme: 'light dark' };
  const labelStyle: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: C.muted };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 700, color: C.text, letterSpacing: '-0.5px', margin: 0 }}>Audit Log</h1>
          <p style={{ fontSize: '14px', color: C.muted, margin: '4px 0 0 0', maxWidth: '680px' }}>
            Every administrator action: approvals and rejections, SIM changes, imports, scoring runs and alert reviews.
          </p>
          <p style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: C.faint, margin: '6px 0 0 0' }}>
            <Lock size={13} /> Entries are append-only: they cannot be edited or deleted.
          </p>
        </div>
        <button onClick={() => setRefreshKey((k) => k + 1)} disabled={loading} style={buttonStyle('secondary', loading)} aria-label="Refresh">
          {loading ? <LoaderCircle size={16} /> : <RefreshCw size={16} />}
        </button>
      </div>

      {/* Filters, one row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: '340px' }}>
          <Search size={16} color={C.faint} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input type="text" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} aria-label="Search the audit log"
            placeholder="Search name, number, reason"
            style={{ ...selectStyle, width: '100%', boxSizing: 'border-box', padding: '9px 14px 9px 36px', cursor: 'text', color: C.text }} />
        </div>
        <select value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} aria-label="Action" style={selectStyle}>
          <option value="">All actions</option>
          {(data?.actions ?? []).map((a) => <option key={a} value={a}>{actionLabel(a)}</option>)}
        </select>
        <label style={labelStyle}>
          From <input type="date" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPage(1); }} style={dateInput} />
        </label>
        <label style={labelStyle}>
          To <input type="date" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPage(1); }} style={dateInput} />
        </label>
        {filtered && (
          <button onClick={() => { setAction(''); setSearchInput(''); setSearch(''); setFrom(''); setTo(''); setPage(1); }}
            style={{ ...buttonStyle('secondary'), padding: '8px 14px' }}>
            Clear
          </button>
        )}
        <span style={{ marginLeft: 'auto', fontSize: '13px', color: C.muted, fontVariantNumeric: 'tabular-nums' }}>
          {data ? `${data.total.toLocaleString()} entr${data.total === 1 ? 'y' : 'ies'}` : ''}
        </span>
      </div>

      {result?.error && <div style={{ ...cardStyle, padding: '16px', color: 'var(--danger)' }}>{result.error}</div>}

      <div style={{ ...cardStyle, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13.5px' }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${C.rowBorder}`, backgroundColor: C.headRow, color: C.faint, fontSize: '11px', fontWeight: 700, letterSpacing: '0.8px', textTransform: 'uppercase' }}>
                <th style={th}>When</th>
                <th style={th}>Administrator</th>
                <th style={th}>Action</th>
                <th style={th}>What happened</th>
              </tr>
            </thead>
            <tbody>
              {!data && loading ? (
                <tr><td colSpan={4} style={{ padding: '40px 20px', textAlign: 'center', color: C.faint }}>Loading the audit log…</td></tr>
              ) : !data || data.items.length === 0 ? (
                <tr><td colSpan={4} style={{ padding: '40px 20px', textAlign: 'center', color: C.faint }}>
                  {filtered ? 'No entries match these filters.' : 'No administrator actions have been recorded yet.'}
                </td></tr>
              ) : data.items.map((e, i) => {
                const w = formatWhen(e.occurredAt);
                const context = typeof e.details?.context === 'string' ? e.details.context : null;
                return (
                  <tr key={e.auditId} style={{ borderBottom: i < data.items.length - 1 ? `1px solid ${C.rowBorder}` : 'none', opacity: loading ? 0.6 : 1 }}>
                    <td style={{ ...td, whiteSpace: 'nowrap' }}>
                      <div style={{ color: C.text }}>{w.day}</div>
                      <div style={{ color: C.faint, fontSize: '12px', marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>{w.time}</div>
                    </td>
                    <td style={{ ...td, color: e.actorName ? C.text : C.faint, whiteSpace: 'nowrap' }}>
                      {e.actorName ?? 'System'}
                    </td>
                    <td style={{ ...td, whiteSpace: 'nowrap' }}>
                      <div style={{ color: C.text, fontWeight: 600 }}>{actionLabel(e.action)}</div>
                      <div style={{ color: C.faint, fontSize: '12px', marginTop: '2px' }}>{ENTITY_LABELS[e.entityType] ?? e.entityType}</div>
                    </td>
                    <td style={{ ...td, minWidth: '320px' }}>
                      <div style={{ color: C.textSoft, lineHeight: 1.5 }}>{e.summary}</div>
                      {e.reason && <div style={{ color: C.text, marginTop: '4px', lineHeight: 1.5 }}>Reason: “{e.reason}”</div>}
                      {context && <div style={{ color: C.faint, fontSize: '12px', marginTop: '4px' }}>From: {context}</div>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {data && data.total > PAGE_SIZE && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px' }}>
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1 || loading} style={buttonStyle('secondary', page <= 1 || loading)}>
            <ChevronLeft size={15} /> Newer
          </button>
          <span style={{ fontSize: '13px', color: C.muted, fontVariantNumeric: 'tabular-nums' }}>Page {page} of {pages}</span>
          <button onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page >= pages || loading} style={buttonStyle('secondary', page >= pages || loading)}>
            Older <ChevronRight size={15} />
          </button>
        </div>
      )}
    </div>
  );
};
