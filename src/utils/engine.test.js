import { describe, it, expect } from 'vitest';
import { addDays, format } from 'date-fns';
import { learnModel, predict, getDayInfo, classifyGaps, normalizePeriods, moodPatterns, toKey } from './engine';

const day = (s) => new Date(s + 'T00:00:00');
const k = (d) => format(d, 'yyyy-MM-dd');

// build periods every `len` days starting at `from`
const series = (from, lens, bleed = 5) => {
  const out = [];
  let cur = day(from);
  out.push({ start: k(cur), end: k(addDays(cur, bleed - 1)) });
  for (const L of lens) {
    cur = addDays(cur, L);
    out.push({ start: k(cur), end: k(addDays(cur, bleed - 1)) });
  }
  return out;
};

describe('learnModel', () => {
  it('falls back to population prior with no cycles', () => {
    const m = learnModel([{ start: '2026-01-01', end: '2026-01-05' }]);
    expect(m.cycleLength).toBeCloseTo(29.3, 1);
    expect(m.cyclesUsed).toBe(0);
    expect(m.regularity).toBe('learning');
  });

  it('converges to her own length with enough data', () => {
    const m = learnModel(series('2025-01-01', Array(10).fill(26)));
    expect(m.cycleLength).toBeGreaterThan(26);
    expect(m.cycleLength).toBeLessThan(26.6);
    expect(m.regularity).toBe('very regular');
    expect(m.personalWeight).toBeGreaterThan(0.8);
  });

  it('shrinks a single short cycle toward the prior', () => {
    const m = learnModel(series('2026-01-01', [24]));
    expect(m.cycleLength).toBeGreaterThan(24);
    expect(m.cycleLength).toBeLessThan(29.3);
  });

  it('is not thrown off by one odd cycle', () => {
    const m = learnModel(series('2025-01-01', [28, 28, 28, 28, 28, 38]));
    expect(m.cycleLength).toBeLessThan(31);
  });

  it('learns bleed length', () => {
    const m = learnModel(series('2025-01-01', [28, 28, 28, 28, 28], 7));
    expect(m.bleedLength).toBe(7);
  });

  it('flags irregular cycles', () => {
    const m = learnModel(series('2025-01-01', [22, 35, 24, 38, 21, 33]));
    expect(['somewhat irregular', 'irregular']).toContain(m.regularity);
  });
});

describe('classifyGaps (missed logs)', () => {
  it('detects a forgotten period as a missed log, not a 56-day cycle', () => {
    const p = normalizePeriods(series('2025-01-01', [28, 28, 56, 28]));
    const g = classifyGaps(p);
    expect(g.map((x) => x.kind)).toEqual(['cycle', 'cycle', 'missed', 'cycle']);
    const m = learnModel(series('2025-01-01', [28, 28, 56, 28]));
    expect(m.cycleLength).toBeLessThan(29.5);
    expect(m.missedLogs).toBe(1);
  });

  it('drops impossible gaps', () => {
    const g = classifyGaps(normalizePeriods(series('2025-01-01', [5, 28])));
    expect(g[0].kind).toBe('outlier');
  });
});

describe('predict', () => {
  it('returns null without data', () => {
    expect(predict([])).toBeNull();
  });

  it('predicts next start with a widening range', () => {
    const periods = series('2026-01-01', [28, 28, 28, 28, 28]);
    const today = day('2026-05-25');
    const p = predict(periods, today);
    // last start = 2026-05-21; next ~ 2026-06-18
    expect(Math.abs(p.next.start - day('2026-06-18')) / 864e5).toBeLessThanOrEqual(1);
    expect(p.next.earliest < p.next.start).toBe(true);
    const w1 = p.upcoming[0].latest - p.upcoming[0].earliest;
    const w3 = p.upcoming[2].latest - p.upcoming[2].earliest;
    expect(w3).toBeGreaterThan(w1);
    expect(p.cycleDay).toBe(5);
    expect(p.onPeriod).toBe(true);
  });

  it('reports a late period', () => {
    const periods = series('2026-01-01', [28, 28, 28, 28]);
    const p = predict(periods, day('2026-05-30')); // last 2026-04-23, due ~05-21
    expect(p.daysLate).toBeGreaterThan(5);
    expect(p.daysUntilNext).toBe(0);
  });

  it('treats an open-ended period as ongoing', () => {
    const p = predict([...series('2026-01-01', [28, 28]), { start: '2026-03-28', end: null }], day('2026-03-29'));
    expect(p.onPeriod).toBe(true);
  });
});

describe('getDayInfo', () => {
  const periods = series('2026-01-01', [28, 28, 28]); // starts Jan1, Jan29, Feb26, Mar26
  const today = day('2026-03-30');

  it('unknown before first record', () => {
    expect(getDayInfo(day('2025-12-20'), periods, today).phase).toBe('Unknown');
  });

  it('uses actual recorded cycles for past days', () => {
    expect(getDayInfo(day('2026-01-03'), periods, today).phase).toBe('Menstrual');
    expect(getDayInfo(day('2026-01-03'), periods, today).recordedPeriod).toBe(true);
    expect(getDayInfo(day('2026-01-08'), periods, today).phase).toBe('Follicular');
    // cycle 28 -> ovulation ~ day index 15 (Jan 16)
    expect(getDayInfo(day('2026-01-16'), periods, today).phase).toBe('Ovulation');
    expect(getDayInfo(day('2026-01-25'), periods, today).phase).toBe('Luteal');
  });

  it('projects future cycles', () => {
    const info = getDayInfo(day('2026-04-24'), periods, today);
    expect(info.predicted).toBe(true);
    expect(info.phase).toBe('Menstrual');
    expect(info.recordedPeriod).toBe(false);
  });

  it('keeps luteal (not a phantom period) while late', () => {
    const late = day('2026-04-28'); // due ~04-23
    expect(getDayInfo(day('2026-04-25'), periods, late).phase).toBe('Luteal');
  });

  it('extends an ongoing period into predicted days', () => {
    const p = [{ start: '2026-12-06', end: null }];
    const t = day('2026-12-06');
    expect(getDayInfo(day('2026-12-08'), p, t).phase).toBe('Menstrual');
    expect(getDayInfo(day('2026-12-08'), p, t).predicted).toBe(true);
    expect(getDayInfo(day('2026-12-13'), p, t).phase).toBe('Follicular');
  });

  it('handles a missed log inside history', () => {
    const p = series('2026-01-01', [28, 56, 28]); // Jan1, Jan29, Mar26, Apr23
    const info = getDayInfo(day('2026-02-27'), p, day('2026-05-01'));
    expect(info.phase).toBe('Menstrual');
    expect(info.recordedPeriod).toBe(false);
  });
});

describe('moodPatterns', () => {
  it('aggregates logged moods by phase', () => {
    const periods = series('2026-01-01', [28, 28, 28]);
    const moods = {
      '2026-01-02': { moods: ['Tired'], symptoms: ['Cramps'] },
      '2026-01-30': { moods: ['Tired'], symptoms: [] },
      '2026-01-08': { moods: ['Happy'] },
    };
    const res = moodPatterns(periods, moods, day('2026-03-30'));
    expect(res.Menstrual.days).toBe(2);
    expect(res.Menstrual.top[0]).toEqual({ tag: 'Tired', pct: 100 });
    expect(res.Follicular.top[0].tag).toBe('Happy');
  });
});

it('toKey formats local dates', () => {
  expect(toKey(day('2026-02-03'))).toBe('2026-02-03');
});
