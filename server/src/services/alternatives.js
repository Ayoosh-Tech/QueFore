// Smart Alternative Discovery.
// Rules that protect travellers from bad advice:
//  - Unknown or stale information is NEVER treated as evidence of a short queue.
//  - Low-confidence candidates are never recommended.
//  - The alternative must be genuinely less crowded than the origin location.
//  - Only locations within MAX_KM are considered.

const RANK = { short: 1, moderate: 2, long: 3 };
export const MAX_KM = 15;

export function haversineKm(a, b) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * @param origin     { id, lat, lng, summary }   the location being viewed
 * @param candidates [{ id, name, lat, lng, category, summary }]  same category only
 * @returns top alternatives with plain reason codes for the UI to translate
 */
export function recommendAlternatives(origin, candidates, { limit = 3 } = {}) {
  if (!origin?.summary || origin.summary.status === 'unknown') return [];
  const originRank = RANK[origin.summary.status];

  const results = [];
  for (const c of candidates) {
    if (c.id === origin.id) continue;
    const s = c.summary;
    if (!s || s.status === 'unknown') continue;        // unknown is not "short"
    if (s.confidence === 'low') continue;              // weak evidence is not recommended
    const rank = RANK[s.status];
    if (rank >= originRank) continue;                  // must be less crowded

    const km = haversineKm(origin, c);
    if (km > MAX_KM) continue;

    const reasons = ['shorter_queue'];
    if (s.confidence === 'high') reasons.push('higher_confidence');
    if (s.lastReportAgeMinutes <= 60) reasons.push('fresher_report');
    if (km <= 5) reasons.push('closer');

    const score =
      (originRank - rank) * 40 + (s.confidence === 'high' ? 15 : 8) - km * 2;

    results.push({
      id: c.id,
      name: c.name,
      distanceKm: Math.round(km * 10) / 10,
      status: s.status,
      confidence: s.confidence,
      lastReportAgeMinutes: s.lastReportAgeMinutes,
      reasons,
      score
    });
  }

  return results
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ score, ...rest }) => rest);
}
