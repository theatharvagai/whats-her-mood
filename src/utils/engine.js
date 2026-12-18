/**
 * Cycle prediction engine (v2).
 *
 * A small Bayesian model that starts from population statistics and shrinks
 * toward the individual's own history as cycles accumulate.
 *
 * Research basis:
 *  - Bull et al. 2019, npj Digital Medicine 2:83 (612,613 ovulatory cycles):
 *    cycle length 29.3 ± 5.2 d, bleed 4.0 ± 1.5 d, luteal phase 12.4 ± 2.4 d.
 *  - Li, Urteaga, Elhadad et al. 2021 (JAMIA; arXiv:2102.12439): self-tracked
 *    data contains forgotten logs, which show up as gaps of ~2x the usual
 *    cycle. Treating those as real cycles badly skews predictions.
 *  - Fehring et al. 2006: most cycle-length variability comes from the
 *    follicular phase; the luteal phase is comparatively stable, so ovulation
 *    is best estimated by counting back from the next period.
 *
 * Calendar-only predictions cannot confirm ovulation. Never use for contraception.
 *
 * Dates are handled as 'yyyy-MM-dd' strings at the edges and local Date
 * objects (start of day) internally.
 */
import { addDays, differenceInCalendarDays, format, parseISO, startOfDay } from 'date-fns';
import { RETIRED_TAGS } from '../lib/constants';

// ---- Population priors -----------------------------------------------------
export const PRIOR = {
  cycleMean: 29.3,     // Bull 2019
  betweenSD: 3.0,      // spread of individual mean cycle lengths around the population mean
  withinSD: 3.0,       // typical cycle-to-cycle SD for one person
  withinWeight: 4,     // pseudo-observations backing withinSD
  bleedMean: 4.5,      // Bull 2019 reports 4.0 (bleeding only); logs usually include light days
  bleedWeight: 1,
  lutealLength: 13,    // days from ovulation to next period (Bull: 12.4 ± 2.4)
  halfLife: 6,         // recency weighting: a cycle 6 cycles ago counts half
};

const Z80 = 1.2816;   // two-sided 80% interval
const MIN_CYCLE = 15;
const MAX_CYCLE = 90;

const toDate = (d) => startOfDay(typeof d === 'string' ? parseISO(d) : d);
export const toKey = (d) => format(d, 'yyyy-MM-dd');

const median = (arr) => {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Sort periods and normalise to Date objects. Drops malformed entries. */
export const normalizePeriods = (periods = []) =>
  periods
    .filter((p) => p && p.start)
    .map((p) => ({ ...p, startDate: toDate(p.start), endDate: p.end ? toDate(p.end) : null }))
    .filter((p) => !isNaN(p.startDate))
    .sort((a, b) => a.startDate - b.startDate);

/**
 * Classify each gap between consecutive period starts.
 * kind: 'cycle' (used), 'missed' (likely forgotten log), 'outlier' (ignored).
 */
export const classifyGaps = (sorted) => {
  const gaps = [];
  for (let i = 1; i < sorted.length; i++) {
    gaps.push(differenceInCalendarDays(sorted[i].startDate, sorted[i - 1].startDate));
  }
  const plausible = gaps.filter((g) => g >= MIN_CYCLE && g <= 45);
  const typical = median(plausible) ?? PRIOR.cycleMean;

  return gaps.map((g) => {
    if (g < MIN_CYCLE || g > MAX_CYCLE * 2) return { length: g, kind: 'outlier' };
    const k = Math.round(g / typical);
    if (k >= 2 && Math.abs(g - k * typical) <= Math.max(5, 0.15 * k * typical)) {
      return { length: g, kind: 'missed', cyclesSpanned: k };
    }
    if (g > MAX_CYCLE) return { length: g, kind: 'outlier' };
    return { length: g, kind: 'cycle' };
  });
};

/** Recency-weighted mean / variance with effective sample size. */
const weightedStats = (values, halfLife) => {
  const n = values.length;
  const w = values.map((_, i) => Math.pow(0.5, (n - 1 - i) / halfLife));
  const sw = w.reduce((a, b) => a + b, 0);
  const sw2 = w.reduce((a, b) => a + b * b, 0);
  const mean = values.reduce((a, v, i) => a + v * w[i], 0) / sw;
  const nEff = (sw * sw) / sw2;
  const ss = values.reduce((a, v, i) => a + w[i] * (v - mean) ** 2, 0) / sw;
  // unbiased-ish correction for weighted variance
  const variance = nEff > 1 ? (ss * nEff) / (nEff - 1) : 0;
  return { mean, variance, nEff };
};

/**
 * Learn the individual's cycle model from logged periods.
 * Returns posterior mean cycle length, predictive SD, typical bleed length, etc.
 */
export const learnModel = (periods) => {
  const sorted = normalizePeriods(periods);
  const gaps = classifyGaps(sorted);
  const cycles = gaps.filter((g) => g.kind === 'cycle').map((g) => g.length);

  // --- cycle length: normal-normal shrinkage toward population mean ---
  let withinVar = PRIOR.withinSD ** 2;
  let postMean = PRIOR.cycleMean;
  let postVar = PRIOR.betweenSD ** 2;
  let nEff = 0;

  if (cycles.length) {
    const st = weightedStats(cycles, PRIOR.halfLife);
    nEff = st.nEff;
    if (nEff > 1) {
      withinVar = (PRIOR.withinWeight * PRIOR.withinSD ** 2 + (nEff - 1) * st.variance) /
                  (PRIOR.withinWeight + nEff - 1);
    }
    const priorPrec = 1 / PRIOR.betweenSD ** 2;
    const dataPrec = nEff / withinVar;
    postVar = 1 / (priorPrec + dataPrec);
    postMean = postVar * (PRIOR.cycleMean * priorPrec + st.mean * dataPrec);
  }

  const predictiveSD = Math.sqrt(withinVar + postVar);
  const withinSD = Math.sqrt(withinVar);

  // --- bleed length: weighted mean with a weak prior ---
  const bleeds = sorted
    .filter((p) => p.endDate)
    .map((p) => differenceInCalendarDays(p.endDate, p.startDate) + 1)
    .filter((d) => d >= 1 && d <= 14);
  let bleedLength = PRIOR.bleedMean;
  if (bleeds.length) {
    const st = weightedStats(bleeds, PRIOR.halfLife);
    bleedLength = (PRIOR.bleedMean * PRIOR.bleedWeight + st.mean * st.nEff) / (PRIOR.bleedWeight + st.nEff);
  }

  let regularity;
  if (cycles.length < 3) regularity = 'learning';
  else if (withinSD <= 2.5) regularity = 'very regular';
  else if (withinSD <= 4) regularity = 'regular';
  else if (withinSD <= 7) regularity = 'somewhat irregular';
  else regularity = 'irregular';

  return {
    cycleLength: postMean,
    predictiveSD,
    withinSD,
    bleedLength: Math.max(1, Math.round(bleedLength)),
    cyclesUsed: cycles.length,
    missedLogs: gaps.filter((g) => g.kind === 'missed').length,
    outliers: gaps.filter((g) => g.kind === 'outlier').length,
    regularity,
    // how much of the estimate comes from her own data vs population (0..1)
    personalWeight: cycles.length ? 1 - postVar / PRIOR.betweenSD ** 2 : 0,
  };
};

/** Bleed end for a logged period (open-ended periods use the learned bleed length, capped at today). */
const periodEnd = (p, bleedLength, today) => {
  if (p.endDate) return p.endDate;
  const est = addDays(p.startDate, bleedLength - 1);
  return today && est > today && p.startDate <= today ? today : est;
};

/**
 * Predict the next period(s) from today.
 * Returns null if there is no data.
 */
export const predict = (periods, todayInput = new Date(), horizon = 6) => {
  const sorted = normalizePeriods(periods);
  if (!sorted.length) return null;
  const today = toDate(todayInput);
  const model = learnModel(periods);
  const last = sorted[sorted.length - 1];

  const L = model.cycleLength;
  const upcoming = [];
  for (let k = 1; k <= horizon; k++) {
    const center = addDays(last.startDate, Math.round(L * k));
    // uncertainty in the mean grows linearly with k, cycle noise with sqrt(k)
    const sd = Math.sqrt(k * model.withinSD ** 2 + k * k * (model.predictiveSD ** 2 - model.withinSD ** 2));
    const half = Math.max(1, Math.round(Z80 * sd));
    upcoming.push({
      start: center,
      end: addDays(center, model.bleedLength - 1),
      earliest: addDays(center, -half),
      latest: addDays(center, half),
      ovulation: addDays(center, -PRIOR.lutealLength),
    });
  }

  const lastEnd = periodEnd(last, model.bleedLength, today);
  const onPeriod = today >= last.startDate && today <= lastEnd;
  const next = upcoming.find((u) => u.start >= today) || upcoming[0];
  const daysLate = !onPeriod && today > upcoming[0].start ? differenceInCalendarDays(today, upcoming[0].start) : 0;
  const cycleDay = differenceInCalendarDays(today, last.startDate) + 1;

  return {
    model,
    lastStart: last.startDate,
    cycleDay: cycleDay > 0 ? cycleDay : null,
    onPeriod,
    daysLate,
    // if late, the next period is "any day now"; otherwise the next predicted one
    next: daysLate > 0 ? upcoming[0] : next,
    daysUntilNext: daysLate > 0 ? 0 : differenceInCalendarDays(next.start, today),
    upcoming,
  };
};

// ---- Phase content ----------------------------------------------------------
// Tendencies commonly reported in studies; individual experience varies widely
// (Romans et al. 2012 found no single universal premenstrual mood pattern).
export const PHASES = {
  Menstrual: {
    colorClass: 'bg-pink',
    emoji: '🩸',
    tendencies: ['Low energy', 'Cramps', 'Wants comfort'],
    sentence: 'She might be dealing with cramps and low energy. Warmth, snacks and patience go a long way.',
  },
  Follicular: {
    colorClass: 'bg-mint',
    emoji: '🌱',
    tendencies: ['Rising energy', 'Upbeat', 'Social'],
    sentence: 'Estrogen is rising. Many people feel more energetic and upbeat now. Great time to plan something fun.',
  },
  Ovulation: {
    colorClass: 'bg-purple',
    emoji: '✨',
    tendencies: ['Confident', 'Affectionate', 'Higher libido'],
    sentence: 'Fertile window. Often a confident, affectionate, high-energy stretch.',
  },
  Luteal: {
    colorClass: 'bg-blue',
    emoji: '🌙',
    tendencies: ['Calmer', 'Possible PMS late', 'Cravings'],
    sentence: 'Progesterone phase. Toward the end PMS can show up (bloating, irritability, tiredness), so be extra patient.',
  },
};

const UNKNOWN = {
  phase: 'Unknown',
  colorClass: '',
  emoji: '❔',
  tendencies: [],
  sentence: 'Not enough data for this date yet.',
  predicted: false,
};

/**
 * Phase information for any date.
 * Past dates use the actual recorded cycles; future dates use projections.
 */
export const getDayInfo = (dateInput, periods, todayInput = new Date(), cache) => {
  const sorted = cache?.sorted ?? normalizePeriods(periods);
  if (!sorted.length) return UNKNOWN;
  const d = toDate(dateInput);
  const today = toDate(todayInput);
  const model = cache?.model ?? learnModel(periods);
  if (d < sorted[0].startDate) return UNKNOWN;

  // find the recorded cycle containing d
  let idx = sorted.length - 1;
  while (idx > 0 && sorted[idx].startDate > d) idx--;
  const rec = sorted[idx];
  const nextRec = sorted[idx + 1];

  const L = model.cycleLength;
  let cycleStart = rec.startDate;
  let shapeLen; // cycle length used to place ovulation
  // open-ended period: assume the usual length (future days show as predicted)
  let bleedEnd = periodEnd(rec, model.bleedLength, null);
  let recorded = true;

  if (nextRec) {
    const gap = differenceInCalendarDays(nextRec.startDate, rec.startDate);
    shapeLen = gap;
    const k = Math.round(gap / L);
    if (k >= 2) {
      // probable forgotten log(s): split the gap into k sub-cycles
      const sub = gap / k;
      const j = Math.min(k - 1, Math.floor(differenceInCalendarDays(d, cycleStart) / sub));
      shapeLen = Math.round(sub);
      if (j > 0) {
        cycleStart = addDays(rec.startDate, Math.round(j * sub));
        bleedEnd = addDays(cycleStart, model.bleedLength - 1);
        recorded = false;
      }
    }
  } else {
    // current (open) cycle; if the period is late it stretches up to today
    const sinceToday = differenceInCalendarDays(today, rec.startDate) + 1;
    const current = Math.max(Math.round(L), sinceToday);
    shapeLen = Math.round(L);
    const offset = differenceInCalendarDays(d, rec.startDate);
    if (offset >= current) {
      const firstProjected = addDays(rec.startDate, current);
      const j = Math.floor(differenceInCalendarDays(d, firstProjected) / L);
      cycleStart = addDays(firstProjected, Math.round(j * L));
      bleedEnd = addDays(cycleStart, model.bleedLength - 1);
      recorded = false;
    }
  }
  const predicted = d > today;

  const day = differenceInCalendarDays(d, cycleStart); // 0-based
  const ovDay = shapeLen - PRIOR.lutealLength;
  let phase;
  if (d <= bleedEnd && d >= cycleStart) phase = 'Menstrual';
  else if (day >= ovDay - 3 && day <= ovDay + 1) phase = 'Ovulation';
  else if (day < ovDay - 3) phase = 'Follicular';
  else phase = 'Luteal';

  return {
    phase,
    ...PHASES[phase],
    cycleDay: day + 1,
    predicted,
    recordedPeriod: phase === 'Menstrual' && recorded && !predicted,
  };
};

/** Build a cache object so calendar rendering doesn't re-learn the model per cell. */
export const makeCache = (periods) => ({ sorted: normalizePeriods(periods), model: learnModel(periods) });

/**
 * Aggregate her logged moods/symptoms by phase.
 * moods: { 'yyyy-MM-dd': { moods: [..], symptoms: [..], note } }
 */
export const moodPatterns = (periods, moods = {}, today = new Date()) => {
  const cache = makeCache(periods);
  const out = {};
  for (const [key, entry] of Object.entries(moods)) {
    const info = getDayInfo(key, periods, today, cache);
    if (info.phase === 'Unknown') continue;
    const bucket = (out[info.phase] ??= { days: 0, counts: {} });
    bucket.days++;
    for (const tag of [...(entry.moods || []), ...(entry.symptoms || [])]) {
      if (RETIRED_TAGS.includes(tag)) continue;
      bucket.counts[tag] = (bucket.counts[tag] || 0) + 1;
    }
  }
  for (const b of Object.values(out)) {
    b.top = Object.entries(b.counts)
      .map(([tag, c]) => ({ tag, pct: Math.round((100 * c) / b.days) }))
      .sort((a, b2) => b2.pct - a.pct)
      .slice(0, 5);
  }
  return out;
};
