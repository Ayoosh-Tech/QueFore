import { Router } from 'express';
import mongoose from 'mongoose';
import Location, { CATEGORY_LIST } from '../models/Location.js';
import Report from '../models/Report.js';
import User from '../models/User.js';
import { evaluateLocation } from '../services/confidence.js';
import { recommendAlternatives } from '../services/alternatives.js';
import { escapeRegex, formatLocation, formatReport } from '../utils/helpers.js';
import { requireAuth } from '../middleware/auth.js';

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


// POST /api/locations — registered users can propose a community location.
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    const category = String(body.category || '');
    const area = String(body.area || '').trim();
    const address = String(body.address || '').trim();
    const lat = Number(body.lat);
    const lng = Number(body.lng);
    if (name.length < 2 || name.length > 120) return res.status(400).json({ error: 'Place name must be 2 to 120 characters.' });
    if (!CATEGORY_LIST.includes(category)) return res.status(400).json({ error: 'Choose a valid category.' });
    if (!Number.isFinite(lat) || lat < 10.5 || lat > 13.2 || !Number.isFinite(lng) || lng < 7.0 || lng > 10.8) {
      return res.status(400).json({ error: 'Enter valid coordinates within Kano State.' });
    }
    //const duplicate = await Location.findOne({ name: new RegExp('^' + escapeRegex(name) + '$', 'i'), lat: { $gt: lat - 0.001, $lt: lat + 0.001 }, lng: { $gt: lng - 0.001, $lt: lng + 0.001 } }).lean();
    const duplicate = await Location.findOne({
  name: new RegExp('^' + escapeRegex(name) + '$', 'i'),
  lat: { $gt: lat - 0.001, $lt: lat + 0.001 },
  lng: { $gt: lng - 0.001, $lt: lng + 0.001 },
  isDeleted: { $ne: true }
}).lean();
    if (duplicate) return res.status(409).json({ error: 'A similar location already exists. Please select it instead.' });
    const loc = await Location.create({ name, category, area, address, city: 'Kano', state: 'Kano State', lat, lng, isDemo: false, isVerified: false, createdBy: req.user.id });
    res.status(201).json({ location: formatLocation(loc, evaluateLocation([])), message: 'Location submitted for community use. It is not yet verified.' });
  } catch (err) { next(err); }
});


// DELETE /api/locations/:id — only the owner can remove their location.
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({
        error: 'Location not found.'
      });
    }

    const location = await Location.findOne({
      _id: req.params.id,
      createdBy: req.user.id,
      isDemo: false,
      isDeleted: { $ne: true }
    });

    if (!location) {
      return res.status(404).json({
        error: 'Location not found or you cannot remove this location.'
      });
    }

    location.isDeleted = true;
    location.deletedAt = new Date();
    location.deletedBy = req.user.id;

    await location.save();

    res.json({
      message: 'Your location has been removed successfully.'
    });

  } catch (err) {
    next(err);
  }
});


// POST /api/locations/:id/restore
router.post('/:id/restore', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Location not found.' });
    }

    const location = await Location.findOne({
      _id: req.params.id,
      createdBy: req.user.id,
      isDemo: false,
      isDeleted: true
    });

    if (!location) {
      return res.status(404).json({
        error: 'Deleted location not found or you cannot restore it.'
      });
    }

    location.isDeleted = false;
    location.deletedAt = null;
    location.deletedBy = null;

    await location.save();

    res.json({
      message: 'Your location has been restored successfully.'
    });
  } catch (err) {
    next(err);
  }
});



 // DELETE /api/locations/:id/permanent
 // Permanently delete an already removed location.
router.delete('/:id/permanent', requireAuth, async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        error: 'Location not found.'
      });
    }

    const location = await Location.findOne({
      _id: id,
      createdBy: req.user.id,
      isDemo: false,
      isDeleted: true
    });

    if (!location) {
      return res.status(404).json({
        error: 'Deleted location not found or you cannot permanently delete it.'
      });
    }

    // Find reports belonging to this location.
    const reports = await Report.find({
      location: location._id
    }).select('user').lean();

    // Count reports belonging to each registered user.
    const counts = new Map();

    for (const report of reports) {
      if (report.user) {
        const userId = String(report.user);
        counts.set(userId, (counts.get(userId) || 0) + 1);
      }
    }

    // Correct contribution counts before deleting reports.
    for (const [userId, count] of counts) {
      await User.updateOne(
        { _id: userId },
        [{
          $set: {
            contributionCount: {
              $max: [
                0,
                {
                  $subtract: [
                    { $ifNull: ['$contributionCount', 0] },
                    count
                  ]
                }
              ]
            }
          }
        }]
      );
    }

    // Delete all reports linked to this location.
    await Report.deleteMany({ location: location._id });

    // Permanently delete the location.
    await location.deleteOne();

    return res.json({
      message: 'Location permanently deleted.'
    });

  } catch (err) {
    next(err);
  }
});



// GET MY LOCATIONS — includes active and deleted locations
router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const locations = await Location.find({
      createdBy: req.user.id,
      isDemo: false
    })
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      locations: locations.map((location) => ({
        id: String(location._id),
        name: location.name,
        category: location.category,
        area: location.area,
        address: location.address,
        city: location.city,
        state: location.state,
        lat: location.lat,
        lng: location.lng,
        isDemo: location.isDemo,
        isVerified: location.isVerified,
        isDeleted: Boolean(location.isDeleted),
        deletedAt: location.deletedAt,
        createdAt: location.createdAt
      }))
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/locations?category=bank&q=sabon
router.get('/', async (req, res, next) => {
  try {
    const { category, q } = req.query;
    /**const filter = {};**/
    const filter = { isDeleted: { $ne: true } };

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

    //const loc = await Location.findById(req.params.id).lean();
    const loc = await Location.findOne({ _id: req.params.id, isDeleted: { $ne: true } }).lean();
    if (!loc) return res.status(404).json({ error: 'Location not found.' });

    //const sameCategory = await Location.find({ category: loc.category }).limit(200).lean();
    const sameCategory = await Location.find({ category: loc.category, isDeleted: { $ne: true } }).limit(200).lean();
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
