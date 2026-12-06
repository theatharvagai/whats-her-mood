import React, { useState } from 'react';
import { Pencil, Trash2, Check, X } from 'lucide-react';
import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { classifyGaps, normalizePeriods } from '../utils/engine';

function Row({ p, gap, onEdit, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [start, setStart] = useState(p.start);
  const [end, setEnd] = useState(p.end || '');
  const [confirm, setConfirm] = useState(false);

  if (editing) {
    return (
      <div className="stack" style={{ gap: 8, padding: 10, borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
        <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
          <input className="clay-input" type="date" value={start} onChange={(e) => setStart(e.target.value)} aria-label="Start" />
          <input className="clay-input" type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} aria-label="End" />
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button className="clay-button sm" onClick={() => { if (onEdit(p.id, { start, end: end || null })) setEditing(false); }}><Check size={14} /> Save</button>
          <button className="clay-button sm" onClick={() => setEditing(false)}><X size={14} /> Cancel</button>
        </div>
      </div>
    );
  }

  const days = p.end ? differenceInCalendarDays(parseISO(p.end), parseISO(p.start)) + 1 : null;
  return (
    <div className="row justify-between" style={{ padding: '10px 6px', borderBottom: '1px solid rgba(0,0,0,0.06)', flexWrap: 'nowrap' }}>
      <div style={{ minWidth: 0 }}>
        <div className="bold">{format(parseISO(p.start), 'MMM d, yyyy')}{p.end ? ` → ${format(parseISO(p.end), 'MMM d')}` : ' · ongoing'}</div>
        <div className="small muted">
          {days ? `${days} day${days > 1 ? 's' : ''}` : ''}
          {gap && gap.kind === 'cycle' && ` · ${gap.length}-day cycle`}
          {gap && gap.kind === 'missed' && ` · ${gap.length} days later, probably a missed log (ignored)`}
          {gap && gap.kind === 'outlier' && ` · ${gap.length}-day gap (ignored)`}
        </div>
      </div>
      {confirm ? (
        <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
          <button className="clay-button sm danger" onClick={() => onDelete(p.id)}>Delete</button>
          <button className="clay-button sm" onClick={() => setConfirm(false)}>Keep</button>
        </div>
      ) : (
        <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
          <button className="clay-button icon sm" aria-label="Edit" onClick={() => setEditing(true)}><Pencil size={14} /></button>
          <button className="clay-button icon sm" aria-label="Delete" onClick={() => setConfirm(true)}><Trash2 size={14} /></button>
        </div>
      )}
    </div>
  );
}

export default function PeriodHistory({ periods, onEdit, onDelete }) {
  if (!periods.length) return null;
  const gaps = classifyGaps(normalizePeriods(periods));
  // newest first; gap[i-1] is the gap ending at period i
  const rows = periods.map((p, i) => ({ p, gap: i > 0 ? gaps[i - 1] : null })).reverse();

  return (
    <div className="clay-card">
      <h4 className="mb-4" style={{ fontSize: 20 }}>Logged periods ({periods.length})</h4>
      <div style={{ maxHeight: 360, overflowY: 'auto', background: 'rgba(255,255,255,0.45)', borderRadius: 12, padding: '0 8px' }}>
        {rows.map(({ p, gap }) => <Row key={p.id + p.start + (p.end || '')} p={p} gap={gap} onEdit={onEdit} onDelete={onDelete} />)}
      </div>
    </div>
  );
}
