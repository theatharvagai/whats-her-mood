import React, { useMemo, useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { startOfMonth, endOfMonth, eachDayOfInterval, format, getDay, addMonths, isSameDay } from 'date-fns';
import { getDayInfo, makeCache, toKey } from '../utils/engine';

function MonthView({ month, selectedDate, onSelect, periods, moods, cache, today }) {
  const days = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) });
  const blanks = getDay(days[0]);

  return (
    <div className="clay-card cal-month">
      <h4 className="text-center mb-4" style={{ fontSize: 20 }}>{format(month, 'MMMM yyyy')}</h4>
      <div className="cal-grid">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => <div key={d} className="cal-dow">{d}</div>)}
        {Array.from({ length: blanks }, (_, i) => <div key={`b${i}`} />)}
        {days.map((day) => {
          const info = getDayInfo(day, periods, today, cache);
          const cls = ['cal-day', info.colorClass];
          if (info.predicted) cls.push('predicted');
          if (isSameDay(day, today)) cls.push('today');
          if (isSameDay(day, selectedDate)) cls.push('selected');
          return (
            <button key={day.toISOString()} className={cls.join(' ')} onClick={() => onSelect(day)}
                    title={`${format(day, 'MMM d')}: ${info.phase}${info.predicted ? ' (predicted)' : ''}`}>
              {format(day, 'd')}
              {moods[toKey(day)] && <span className="dot" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function Calendar({ periods, moods, selectedDate, onSelect }) {
  const [anchor, setAnchor] = useState(() => startOfMonth(new Date()));
  const cache = useMemo(() => makeCache(periods), [periods]);
  const today = new Date();
  const wrap = useRef();

  // on phones, scroll to the middle (current) month
  useEffect(() => {
    const el = wrap.current;
    if (el && el.scrollWidth > el.clientWidth * 1.5) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, [anchor]);

  const months = [-1, 0, 1].map((o) => addMonths(anchor, o));

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="row justify-center" style={{ fontSize: 15, fontWeight: 500, gap: 14 }}>
        <span className="row" style={{ gap: 6 }}><span className="legend-dot bg-pink" /> Menstrual</span>
        <span className="row" style={{ gap: 6 }}><span className="legend-dot bg-mint" /> Follicular</span>
        <span className="row" style={{ gap: 6 }}><span className="legend-dot bg-purple" /> Ovulation</span>
        <span className="row" style={{ gap: 6 }}><span className="legend-dot bg-blue" /> Luteal</span>
        <span className="row" style={{ gap: 6 }}><span className="legend-dot" style={{ border: '2px dashed #aaa' }} /> Predicted</span>
        <span className="row" style={{ gap: 6 }}><span className="legend-dot" style={{ width: 6, height: 6, background: '#333' }} /> Mood logged</span>
      </div>
      <div className="row justify-center">
        <button className="clay-button sm" onClick={() => setAnchor(addMonths(anchor, -1))} aria-label="Previous month"><ChevronLeft size={16} /></button>
        <button className="clay-button sm" onClick={() => { setAnchor(startOfMonth(new Date())); onSelect(new Date()); }}>Today</button>
        <button className="clay-button sm" onClick={() => setAnchor(addMonths(anchor, 1))} aria-label="Next month"><ChevronRight size={16} /></button>
      </div>
      <div className="cal-wrap" ref={wrap}>
        {months.map((m) => (
          <MonthView key={m.toISOString()} month={m} selectedDate={selectedDate} onSelect={onSelect}
                     periods={periods} moods={moods} cache={cache} today={today} />
        ))}
      </div>
    </div>
  );
}
