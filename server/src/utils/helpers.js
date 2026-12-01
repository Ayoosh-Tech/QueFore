import crypto from 'crypto';

export function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Stable pseudonymous key for anonymous contributors, derived from IP and browser.
 * It is hashed, so the raw IP address is never stored.
 * Limitation: people sharing one network and browser may share a key.
 */
export function anonymousContributorKey(req) {
  const raw = `${req.ip}|${req.get('user-agent') || ''}|quefore-v1`;
  return 'anon:' + crypto.createHash('sha256').update(raw).digest('hex').slice(0, 32);
}

export function formatLocation(loc, summary) {
  return {
    id: String(loc._id),
    name: loc.name,
    category: loc.category,
    area: loc.area,
    address: loc.address,
    city: loc.city,
    state: loc.state,
    lat: loc.lat,
    lng: loc.lng,
    isDemo: !!loc.isDemo,
    isVerified: !!loc.isVerified,
    isCommunitySubmitted: !!loc.createdBy && !loc.isVerified,
    // Report editing and community location submissions
    summary
  };
}

export function formatReport(r) {
  return {
    id: String(r._id),
    queueLevel: r.queueLevel,
    estimatedWaitMinutes: r.estimatedWaitMinutes,
    isAnonymous: r.isAnonymous,
    isDemo: !!r.isDemo,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt || null
  };
}
