import { Router } from 'express';
import mongoose from 'mongoose';
import Location, { CATEGORY_LIST } from '../models/Location.js';
import Report from '../models/Report.js';
import { evaluateLocation } from '../services/confidence.js';
import { recommendAlternatives } from '../services/alternatives.js';
import { escapeRegex, formatLocation, formatReport } from '../utils/helpers.js';

const router = Router();
const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

// Fetch recent reports for many locations in one query, grouped by location.
async function reportsByLocation(locationIds) {
  const reports = await Report.find({
    location: { $in: locationIds },
    createdAt: { $gte: new Date(Date.now() - SIX_HOURS_MS) }
  }).lean();
  const map = new Map();
  for (const r of reports) {
    const key = String(r.location);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(r);
  }
  return map;
}

// GET /api/locations?category=bank&q=sabon
router.get('/', async (req, res, next) => {
  try {
    const { category, q } = req.query;
    const filter = {};

    if (category) {
      if (!CATEGORY_LIST.includes(String(category))) {
        return res.status(400).json({ error: 'Unknown category.' });
      }
      filter.category = String(category);
    }
    if (q) {
      const rx = new RegExp(escapeRegex(String(q).slice(0, 80)), 'i');
      filter.$or = [{ name: rx }, { area: rx }, { address: rx }];
    }

    const locations = await Location.find(filter).sort({ name: 1 }).limit(200).lean();
    const byLoc = await reportsByLocation(locations.map((l) => l._id));
    const items = locations.map((l) =>
      formatLocation(l, evaluateLocation(byLoc.get(String(l._id)) || []))
    );
    res.json({ items, count: items.length });
  } catch (err) {
    next(err);
  }
});

// GET /api/locations/:id
router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Location not found.' });
    }
    const loc = await Location.findById(req.params.id).lean();
    if (!loc) return res.status(404).json({ error: 'Location not found.' });

    const sameCategory = await Location.find({ category: loc.category }).limit(200).lean();
    const byLoc = await reportsByLocation(sameCategory.map((l) => l._id));

    const summary = evaluateLocation(byLoc.get(String(loc._id)) || []);
    const recent = await Report.find({ location: loc._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    const candidates = sameCategory.map((c) => ({
      id: String(c._id),
      name: c.name,
      lat: c.lat,
      lng: c.lng,
      summary: evaluateLocation(byLoc.get(String(c._id)) || [])
    }));

    const alternatives = recommendAlternatives(
      { id: String(loc._id), lat: loc.lat, lng: loc.lng, summary },
      candidates
    );

    res.json({
      location: formatLocation(loc, summary),
      recentReports: recent.map(formatReport),
      alternatives
    });
  } catch (err) {
    next(err);
  }
});

export default router;
