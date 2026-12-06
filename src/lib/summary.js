import { format, isSameMonth } from 'date-fns';
import { predict, getDayInfo } from '../utils/engine';

export const fmtRange = (a, b) =>
  isSameMonth(a, b) ? `${format(a, 'MMM d')}–${format(b, 'd')}` : `${format(a, 'MMM d')} – ${format(b, 'MMM d')}`;

/** One-glance status for a profile today. */
export function summarize(profile, today = new Date()) {
  const periods = profile.periods || [];
  const pred = predict(periods, today);
  if (!pred) return { pred: null, info: null, headline: 'No periods logged yet', detail: 'Log her first period to start predictions.' };
  const info = getDayInfo(today, periods, today);

  let headline;
  if (pred.onPeriod) headline = `On her period · day ${pred.cycleDay}`;
  else if (pred.daysLate > 0) headline = `Period ${pred.daysLate} day${pred.daysLate > 1 ? 's' : ''} late`;
  else if (pred.daysUntilNext === 1) headline = 'Period likely tomorrow';
  else headline = `Next period in ${pred.daysUntilNext} days`;

  const detail = pred.daysLate > 0
    ? 'Could start any day now. Log it when it does.'
    : `Likely ${fmtRange(pred.next.earliest, pred.next.latest)} · best guess ${format(pred.next.start, 'EEE, MMM d')}`;

  return { pred, info, headline, detail };
}
