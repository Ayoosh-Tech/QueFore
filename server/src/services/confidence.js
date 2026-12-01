// QueFore Trust engine.
// Pure functions only (no database access) so the logic is easy to test and explain.
// See docs/TRUST_MODEL.md for the plain-language version shown to users.


export const LEVELS = ['no_queue', 'short', 'moderate', 'long'];
export const FRESH_WINDOW_MIN = 360;   // reports older than 6 hours expire completely
export const HALF_LIFE_MIN = 90;       // a report loses half its influence every 90 minutes
export const ANON_WEIGHT = 0.5;        // anonymous reports count for half as much as registered ones
export const DUPLICATE_WINDOW_MIN = 30;


const effectiveReportDate = (report) => report.updatedAt || report.createdAt;
const ageMinutes = (createdAt, now) => (now - new Date(createdAt).getTime()) / 60000;

export function reportWeight(report, now = Date.now()) {
  const age = ageMinutes(effectiveReportDate(report), now);
  if (age < 0 || age > FRESH_WINDOW_MIN) return 0;
  const decay = Math.pow(0.5, age / HALF_LIFE_MIN);
  return decay * (report.isAnonymous ? ANON_WEIGHT : 1);
}

/**
 * Evaluate a location's queue from its raw reports.
 * Returns a summary that the UI can explain in plain language.
 */
export function evaluateLocation(reports, now = Date.now()) {
  const fresh = reports
    .filter((r) => reportWeight(r, now) > 0)

    .sort((a, b) => new Date(effectiveReportDate(b)) - new Date(effectiveReportDate(a)));

  // One voice per contributor: repeated reports from the same person do not inflate confidence.
  // Only their most recent report is counted.
  const seen = new Set();
  const voices = [];
  for (const r of fresh) {
    if (seen.has(r.contributorKey)) continue;
    seen.add(r.contributorKey);
    voices.push(r);
  }

  if (voices.length === 0) {
    return {
      status: 'unknown',
      confidence: 'low',
      confidenceReason: 'no_recent_reports',
      independentContributors: 0,
      reportCount: 0,
      agreement: 0,
      conflicting: false,
      lastReportAt: null,
      lastReportAgeMinutes: null,
      estimatedWaitMinutes: null
    };
  }

  const totals = { no_queue: 0, short: 0, moderate: 0, long: 0 };

  let total = 0;
  for (const v of voices) {
    const w = reportWeight(v, now);
    totals[v.queueLevel] += w;
    total += w;
  }

  // Dominant level by weighted vote. On a tie we show the MORE crowded level,
  // so a traveller is never told a queue is short when the evidence is split.]
  const status = ['long', 'moderate', 'short', 'no_queue'].reduce(
    (best, l) => (totals[l] > totals[best] ? l : best),
    'long'
  );
  const agreement = totals[status] / total;

  const last = voices[0];
  const lastAge = ageMinutes(effectiveReportDate(last), now);
  const n = voices.length;
  const conflicting = n >= 2 && agreement < 0.6;

  let confidence;
  let confidenceReason;
  if (n === 1) {
    confidence = 'low';
    confidenceReason = 'single_contributor';
  } else if (conflicting) {
    confidence = 'low';
    confidenceReason = 'conflicting_reports';
  } else if (n >= 4 && agreement >= 0.75 && lastAge <= 90) {
    confidence = 'high';
    confidenceReason = 'independent_agreement';
  } else if (lastAge <= 180) {
    confidence = 'medium';
    confidenceReason = 'some_agreement';
  } else {
    confidence = 'low';
    confidenceReason = 'limited_or_old_reports';
  }

  let wSum = 0;
  let wVal = 0;
  for (const v of voices) {
    if (v.estimatedWaitMinutes == null) continue;
    const w = reportWeight(v, now);
    wSum += w;
    wVal += w * v.estimatedWaitMinutes;
  }

  return {
    status,
    confidence,
    confidenceReason,
    independentContributors: n,
    reportCount: fresh.length,
    agreement: Math.round(agreement * 100) / 100,
    conflicting,
    lastReportAt: effectiveReportDate(last),
    lastReportAgeMinutes: Math.round(lastAge),
    estimatedWaitMinutes: wSum ? Math.round(wVal / wSum) : null
  };
}

/** True if a new report from the same contributor would be a duplicate. */
export function isDuplicateWithin(lastReportAt, now = Date.now()) {
  if (!lastReportAt) return false;
  return ageMinutes(lastReportAt, now) <= DUPLICATE_WINDOW_MIN;
}
