// Returns a translation key pair for a relative age, e.g. { key: 'queue.minutes', count: 12 }.
export function ageParts(minutes) {
  if (minutes == null) return null;
  if (minutes < 1) return { justNow: true };
  if (minutes < 60) return { count: Math.round(minutes), unit: 'min' };
  const hours = Math.round(minutes / 60);
  return { count: hours, unit: 'h' };
}

export function kmLabel(km) {
  return km.toFixed(1);
}

// Keys used by Confidence badges and queue status chips.
export const STATUS_CLASS = { no_queue: 'status-short', short: 'status-short', moderate: 'status-moderate', long: 'status-long', unknown: 'status-unknown' };
export const CONFIDENCE_CLASS = { low: 'conf-low', medium: 'conf-medium', high: 'conf-high' };
