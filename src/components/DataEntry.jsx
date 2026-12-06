import React, { useState } from 'react';
import { toKey } from '../utils/engine';

export default function DataEntry({ onAdd }) {
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const today = toKey(new Date());

  const submit = (e) => {
    e.preventDefault();
    if (!start) return;
    if (onAdd({ start, end: end || null })) { setStart(''); setEnd(''); }
  };

  return (
    <div className="clay-card">
      <h3 className="mb-4">Log a period</h3>
      <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
        <label className="field">Start date
          <input className="clay-input" type="date" value={start} max={today} onChange={(e) => setStart(e.target.value)} required />
        </label>
        <label className="field">End date <span className="small">(optional, leave empty if it's still going)</span>
          <input className="clay-input" type="date" value={end} min={start || undefined} max={today} onChange={(e) => setEnd(e.target.value)} />
        </label>
        <button type="submit" className="clay-button bg-pink w-full">Save period</button>
      </form>
    </div>
  );
}
