import jwt from 'jsonwebtoken';

// Attaches req.user if a valid token is present. Never blocks anonymous visitors.
export function optionalAuth(req, _res, next) {
  const header = req.get('authorization') || '';
  const match = /^Bearer (.+)$/.exec(header);
  if (match) {
    try {
      const payload = jwt.verify(match[1], process.env.JWT_SECRET, { algorithms: ['HS256'] });
      req.user = { id: payload.sub };
    } catch {
      // An invalid or expired token is treated as anonymous rather than as an error.
    }
  }
  next();
}

// Blocks the request unless a valid token is present.
export function requireAuth(req, res, next) {
  optionalAuth(req, res, () => {
    if (!req.user) return res.status(401).json({ error: 'Please sign in to continue.' });
    next();
  });
}
