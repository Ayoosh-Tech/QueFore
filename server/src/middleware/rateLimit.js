import rateLimit from 'express-rate-limit';

const json = (message) => ({
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => res.status(429).json({ error: message })
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  ...json('Too many sign-in attempts. Please wait 15 minutes and try again.')
});

export const reportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  ...json('You have sent many reports in the last hour. Please try again later.')
});
