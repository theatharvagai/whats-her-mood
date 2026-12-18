import React, { useMemo, useState } from 'react';
import { format, isAfter, startOfDay } from 'date-fns';
import { getDayInfo, moodPatterns, toKey } from '../utils/engine';
import { MOOD_TAGS, SYMPTOM_TAGS, RETIRED_TAGS } from '../lib/constants';

const MIN_DAYS_FOR_PATTERN = 3;

function TagPicker({ tags, value, onToggle }) {
  return (
    <div className="row" style={{ gap: 8 }}>
      {tags.map((t) => (
        <button type="button" key={t} className={`chip ${value.includes(t) ? 'on' : ''}`} onClick={() => onToggle(t)}>{t}</button>
      ))}
    </div>
  );
}

function MoodLogger({ dateKey, saved, onSave }) {
  const initial = { moods: saved?.moods || [], symptoms: (saved?.symptoms || []).filter((t) => !RETIRED_TAGS.includes(t)), note: saved?.note || '' };
  const [sel, setSel] = useState(initial);
  const toggle = (field) => (t) =>
    setSel((s) => ({ ...s, [field]: s[field].includes(t) ? s[field].filter((x) => x !== t) : [...s[field], t] }));
  const dirty = JSON.stringify(sel) !== JSON.stringify(initial);
  const key = dateKey;
  const onSaveMood = onSave;
  return (
    <div className="stack" style={{ gap: 12, background: 'rgba(255,255,255,0.45)', borderRadius: 16, padding: 16 }}>
      <div className="bold">How was she {toKey(new Date()) === key ? 'today' : 'this day'}?</div>
      <TagPicker tags={MOOD_TAGS} value={sel.moods} onToggle={toggle('moods')} />
      <div className="small bold" style={{ color: '#555' }}>Symptoms</div>
      <TagPicker tags={SYMPTOM_TAGS} value={sel.symptoms} onToggle={toggle('symptoms')} />
      <textarea className="clay-input" rows={2} maxLength={500} placeholder="Note (optional)" value={sel.note}
                onChange={(e) => setSel((s) => ({ ...s, note: e.target.value }))} />
      <div className="row">
        <button className="clay-button sm" disabled={!dirty} onClick={() => onSaveMood(key, sel)}>Save log</button>
        {saved && <button className="clay-button sm danger" onClick={() => onSaveMood(key, null)}>Clear</button>}
      </div>
    </div>
  );
}

export default function MoodDetail({ selectedDate, periods, moods, onSaveMood, name }) {
  const info = getDayInfo(selectedDate, periods);
  const key = toKey(selectedDate);
  const saved = moods[key];
  const isFuture = isAfter(startOfDay(selectedDate), startOfDay(new Date()));
  const patterns = useMemo(() => moodPatterns(periods, moods), [periods, moods]);
  const mine = patterns[info.phase];

  return (
    <div key={key} className={`clay-card animate-blink ${info.colorClass || 'bg-grey'} stack`} style={{ gap: 18 }}>
      <div className="text-center stack" style={{ gap: 10, alignItems: 'center' }}>
        <h2 style={{ fontSize: 24, margin: 0 }}>{format(selectedDate, 'EEEE, MMMM d, yyyy')}</h2>
        <div className="row justify-center">
          <span className="pill-phase">{info.emoji} {info.phase}{info.cycleDay ? ` · day ${info.cycleDay}` : ''}</span>
          {info.predicted && <span className="chip small">Predicted</span>}
          {info.recordedPeriod && <span className="chip small">Logged</span>}
        </div>
        <p style={{ fontSize: 20, fontWeight: 500, color: '#444', fontStyle: 'italic', margin: '8px 0' }}>"{info.sentence}"</p>
      </div>

      {info.tendencies.length > 0 && (
        <div className="stack" style={{ gap: 8 }}>
          <div className="small bold" style={{ color: '#555' }}>Commonly reported in this phase</div>
          <div className="row" style={{ gap: 8 }}>{info.tendencies.map((t) => <span key={t} className="chip">{t}</span>)}</div>
        </div>
      )}

      {info.phase !== 'Unknown' && (
        <div className="stack" style={{ gap: 10 }}>
          <div className="small bold" style={{ color: '#555' }}>{name}'s own pattern in {info.phase.toLowerCase()} phase</div>
          {mine && mine.days >= MIN_DAYS_FOR_PATTERN ? (
            <div className="stat-grid">
              {mine.top.map(({ tag, pct }) => (
                <div className="stat" key={tag}>
                  <span className="label">{tag}</span>
                  <span className="value">{pct}%</span>
                  <div className="bar"><span style={{ width: `${pct}%` }} /></div>
                </div>
              ))}
            </div>
          ) : (
            <p className="small" style={{ color: '#555' }}>
              Log her mood on {MIN_DAYS_FOR_PATTERN - (mine?.days || 0)} more {info.phase.toLowerCase()} day{MIN_DAYS_FOR_PATTERN - (mine?.days || 0) > 1 ? 's' : ''} and her real pattern shows up here.
            </p>
          )}
        </div>
      )}

      {!isFuture && info.phase !== 'Unknown' && (
        <MoodLogger key={key} dateKey={key} saved={saved} onSave={onSaveMood} />
      )}
    </div>
  );
}
