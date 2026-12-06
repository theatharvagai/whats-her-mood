import React, { useMemo } from 'react';
import { format } from 'date-fns';
import { predict, moodPatterns, PHASES } from '../utils/engine';
import { fmtRange } from '../lib/summary';

export default function Insights({ periods, moods, name }) {
  const pred = useMemo(() => predict(periods), [periods]);
  const patterns = useMemo(() => moodPatterns(periods, moods), [periods, moods]);
  if (!pred) return null;
  const m = pred.model;
  const personal = Math.round(m.personalWeight * 100);

  return (
    <section className="clay-card stack">
      <h3 style={{ fontSize: 26, margin: 0 }}>🧠 What the algorithm has learned</h3>

      <div className="stat-grid">
        <div className="stat"><span className="label">Typical cycle</span><span className="value">{m.cycleLength.toFixed(1)} d</span><span className="sub">population avg 29.3</span></div>
        <div className="stat"><span className="label">Cycle variation</span><span className="value">±{m.withinSD.toFixed(1)} d</span><span className="sub">{m.regularity}</span></div>
        <div className="stat"><span className="label">Period length</span><span className="value">{m.bleedLength} d</span><span className="sub">learned from logs</span></div>
        <div className="stat"><span className="label">Based on her data</span><span className="value">{personal}%</span><span className="sub">{m.cyclesUsed} cycle{m.cyclesUsed === 1 ? '' : 's'} used</span></div>
      </div>

      <div className="stack" style={{ gap: 6 }}>
        <div className="small bold">Personalisation</div>
        <div className="bar"><span style={{ width: `${personal}%` }} /></div>
        <p className="small">
          With few logs, predictions lean on population averages (Bull et al. 2019, 600k+ cycles).
          Each logged cycle shifts them toward {name}'s own rhythm.
          {m.missedLogs > 0 && ` ${m.missedLogs} gap${m.missedLogs > 1 ? 's look' : ' looks'} like a forgotten log and ${m.missedLogs > 1 ? 'were' : 'was'} left out.`}
          {m.outliers > 0 && ` ${m.outliers} unusual gap${m.outliers > 1 ? 's were' : ' was'} ignored.`}
        </p>
      </div>

      <div className="stack" style={{ gap: 8 }}>
        <div className="small bold">Upcoming periods</div>
        <div className="row" style={{ gap: 8 }}>
          {pred.upcoming.slice(0, 4).map((u) => (
            <span key={u.start.toISOString()} className="chip bg-pink" title={`Likely ${fmtRange(u.earliest, u.latest)}`}>
              {format(u.start, 'MMM d')} <span className="small" style={{ fontWeight: 400 }}>({fmtRange(u.earliest, u.latest)})</span>
            </span>
          ))}
        </div>
        <p className="small">Ranges widen further out because uncertainty adds up month to month.</p>
      </div>

      {Object.keys(patterns).length > 0 && (
        <div className="stack" style={{ gap: 8 }}>
          <div className="small bold">{name}'s logged moods by phase</div>
          <div className="profile-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
            {Object.keys(PHASES).filter((p) => patterns[p]).map((p) => (
              <div key={p} className={`stat ${PHASES[p].colorClass}`}>
                <span className="label">{PHASES[p].emoji} {p} · {patterns[p].days} day{patterns[p].days > 1 ? 's' : ''}</span>
                <span className="sub" style={{ color: '#333' }}>{patterns[p].top.map((t) => `${t.tag} ${t.pct}%`).join(' · ') || '—'}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
