import React from 'react';
import { format, startOfDay } from 'date-fns';
import { summarize, fmtRange } from '../lib/summary';

export default function TodayCard({ profile, periods, ongoing, onStartToday, onEndToday }) {
  const s = summarize({ ...profile, periods });
  const { pred, info } = s;
  const color = info?.colorClass || 'bg-grey';
  const today0 = startOfDay(new Date());
  const nextOv = pred && (pred.upcoming.map((u) => u.ovulation).find((o) => o >= today0) ?? pred.next.ovulation);

  return (
    <section className={`clay-card ${color} stack`} style={{ gap: 18 }}>
      <div className="row justify-between today-head" style={{ alignItems: 'flex-start' }}>
        <div>
          <div className="muted" style={{ color: '#555' }}>Today · {format(new Date(), 'EEEE, MMM d')}</div>
          <h2 className="today-title">{info && info.phase !== 'Unknown' ? `${info.emoji} ${info.phase} phase` : 'Getting started'}</h2>
          <div className="bold" style={{ fontSize: 18 }}>{s.headline}</div>
          <div className="small" style={{ color: '#555' }}>{s.detail}</div>
        </div>
        <div className="row today-action">
          {ongoing ? (
            <button className="clay-button bg-mint" onClick={onEndToday}>✅ Period ended today</button>
          ) : (
            <button className="clay-button" style={{ background: '#fff' }} onClick={onStartToday}>🩸 Period started today</button>
          )}
        </div>
      </div>

      {pred && (
        <div className="stat-grid">
          <div className="stat">
            <span className="label">Cycle day</span>
            <span className="value">{pred.cycleDay ?? '—'}</span>
            <span className="sub">of ~{Math.round(pred.model.cycleLength)}</span>
          </div>
          <div className="stat">
            <span className="label">Next period</span>
            <span className="value">{pred.daysLate > 0 ? 'Late' : format(pred.next.start, 'MMM d')}</span>
            <span className="sub">{pred.daysLate > 0 ? `by ${pred.daysLate} day${pred.daysLate > 1 ? 's' : ''}` : `80% range ${fmtRange(pred.next.earliest, pred.next.latest)}`}</span>
          </div>
          <div className="stat">
            <span className="label">Next ovulation</span>
            <span className="value">{format(nextOv, 'MMM d')}</span>
            <span className="sub">fertile window ±2 days</span>
          </div>
          <div className="stat">
            <span className="label">Regularity</span>
            <span className="value" style={{ fontSize: 18, textTransform: 'capitalize' }}>{pred.model.regularity}</span>
            <span className="sub">{pred.model.cyclesUsed < 3 ? `${3 - pred.model.cyclesUsed} more cycle${pred.model.cyclesUsed === 2 ? '' : 's'} to learn` : `±${pred.model.withinSD.toFixed(1)} days`}</span>
          </div>
        </div>
      )}
    </section>
  );
}
