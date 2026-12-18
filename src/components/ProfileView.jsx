import React, { useMemo, useState } from 'react';
import { ArrowLeft, Pencil } from 'lucide-react';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { go } from '../lib/useHashRoute';
import { newId } from '../lib/store';
import { toKey } from '../utils/engine';
import ProfileEditor from './ProfileEditor';
import TodayCard from './TodayCard';
import DataEntry from './DataEntry';
import PeriodHistory from './PeriodHistory';
import MoodDetail from './MoodDetail';
import Calendar from './Calendar';
import Insights from './Insights';
import Guide from './Guide';

const sortPeriods = (list) => [...list].sort((a, b) => a.start.localeCompare(b.start));

/** Returns an error message if the new period clashes with existing ones. */
const validate = (periods, p, ignoreId) => {
  if (p.end && p.end < p.start) return 'End date must be on or after the start date.';
  if (p.start > toKey(new Date())) return "Start date can't be in the future.";
  const s = parseISO(p.start);
  for (const q of periods) {
    if (q.id === ignoreId) continue;
    const qs = parseISO(q.start);
    if (Math.abs(differenceInCalendarDays(s, qs)) < 10) return `Too close to the period starting ${q.start}. Edit that one instead.`;
  }
  return null;
};

export default function ProfileView({ profile, onSave, onDelete, notify }) {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [editing, setEditing] = useState(false);
  const periods = useMemo(() => sortPeriods(profile.periods || []), [profile.periods]);
  const moods = profile.moods || {};

  const update = (patch, msg) => onSave({ ...profile, ...patch }, msg);

  const addPeriod = (p) => {
    const err = validate(periods, p);
    if (err) { notify(err); return false; }
    update({ periods: sortPeriods([...periods, { id: newId(), ...p }]) }, 'Period saved');
    return true;
  };

  const editPeriod = (id, p) => {
    const err = validate(periods, p, id);
    if (err) { notify(err); return false; }
    update({ periods: sortPeriods(periods.map((q) => (q.id === id ? { ...q, ...p } : q))) }, 'Period updated');
    return true;
  };

  const deletePeriod = (id) => update({ periods: periods.filter((q) => q.id !== id) }, 'Period removed');

  const ongoing = periods.length && !periods[periods.length - 1].end ? periods[periods.length - 1] : null;
  const startToday = () => addPeriod({ start: toKey(new Date()), end: null });
  const endToday = () => ongoing && editPeriod(ongoing.id, { start: ongoing.start, end: toKey(new Date()) });

  const setMood = (key, entry) => {
    const next = { ...moods };
    if (entry && (entry.moods?.length || entry.symptoms?.length || entry.note)) next[key] = entry;
    else delete next[key];
    update({ moods: next }, 'Mood log saved');
  };

  return (
    <div className="page">
      <header className="topbar sticky-mobile">
        <div className="row" style={{ flexWrap: 'nowrap', minWidth: 0 }}>
          <button className="clay-button icon" onClick={() => go('/')} aria-label="Back to profiles"><ArrowLeft size={20} /></button>
          <div className={`avatar bg-${profile.color || 'pink'}`}>{profile.emoji || '🌸'}</div>
          <h1 className="brand" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profile.name}</h1>
        </div>
        <button className="clay-button sm" onClick={() => setEditing(true)}><Pencil size={16} /><span className="hide-mobile">Edit</span></button>
      </header>

      <div className="o-today">
        <TodayCard profile={profile} periods={periods} ongoing={ongoing} onStartToday={startToday} onEndToday={endToday} />
      </div>

      <div className="grid-main">
        <div className="stack">
          <div className="o-log"><DataEntry onAdd={addPeriod} /></div>
          <div className="o-history"><PeriodHistory periods={periods} onEdit={editPeriod} onDelete={deletePeriod} /></div>
        </div>
        <div className="o-mood">
          <MoodDetail
            selectedDate={selectedDate}
            periods={periods}
            moods={moods}
            onSaveMood={setMood}
            name={profile.name}
          />
        </div>
      </div>

      <section className="stack o-calendar">
        <h3 className="section-title text-center">Calendar</h3>
        <Calendar periods={periods} moods={moods} selectedDate={selectedDate} onSelect={setSelectedDate} />
      </section>

      <div className="o-insights"><Insights periods={periods} moods={moods} name={profile.name} /></div>
      <div className="o-guide"><Guide /></div>

      <p className="small text-center o-foot">Predictions are estimates from logged dates and cannot confirm ovulation. Not for birth control.</p>

      {editing && (
        <ProfileEditor
          initial={profile}
          onClose={() => setEditing(false)}
          onSubmit={(d) => { update(d, 'Profile updated'); setEditing(false); }}
          onDelete={() => onDelete(profile.id)}
        />
      )}
    </div>
  );
}
