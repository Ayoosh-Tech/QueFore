import { Router } from 'express';
import mongoose from 'mongoose';
import Location from '../models/Location.js';
import Report, { QUEUE_LEVELS } from '../models/Report.js';
import User from '../models/User.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { reportLimiter } from '../middleware/rateLimit.js';
import { evaluateLocation, DUPLICATE_WINDOW_MIN, FRESH_WINDOW_MIN } from '../services/confidence.js';
import { confirmedCount, CONFIRM_WINDOW_MIN } from '../services/reputation.js';
import { anonymousContributorKey, formatReport } from '../utils/helpers.js';

const router = Router();

// POST /api/reports  { locationId, queueLevel, estimatedWaitMinutes? }
router.post('/', optionalAuth, reportLimiter, async (req, res, next) => {
  try {
    const { locationId, queueLevel } = req.body || {};
    let { estimatedWaitMinutes } = req.body || {};

    if (!mongoose.isValidObjectId(locationId)) {
      return res.status(400).json({ error: 'Please choose a valid location.' });
    }
    if (!QUEUE_LEVELS.includes(queueLevel)) {
      return res.status(400).json({ error: 'Please choose no queue, short, moderate or long.' });
    }
    if (estimatedWaitMinutes === '' || estimatedWaitMinutes == null) {
      estimatedWaitMinutes = null;
    } else {
      estimatedWaitMinutes = Number(estimatedWaitMinutes);
      if (!Number.isInteger(estimatedWaitMinutes) || estimatedWaitMinutes < 0 || estimatedWaitMinutes > 480) {
        return res.status(400).json({ error: 'Estimated wait must be a whole number of minutes from 0 to 480.' });
      }
    }

    //const loc = await Location.findById(locationId).lean();
    const loc = await Location.findOne({
  _id: locationId,
  isDeleted: { $ne: true }
}).lean();
    if (!loc) return res.status(404).json({ error: 'Location not found.' });

    const isAnonymous = !req.user;
    const contributorKey = req.user ? `user:${req.user.id}` : anonymousContributorKey(req);

    // Duplicate-report prevention: one report per contributor per location per window.
    const since = new Date(Date.now() - DUPLICATE_WINDOW_MIN * 60 * 1000);
    const duplicate = await Report.findOne({
      location: loc._id,
      contributorKey,
      createdAt: { $gte: since }
    }).lean();
    if (duplicate) {
      return res.status(409).json({
        error: `You already reported this location in the last ${DUPLICATE_WINDOW_MIN} minutes.`
      });
    }

    const report = await Report.create({
      location: loc._id,
      queueLevel,
      estimatedWaitMinutes,
      user: req.user ? req.user.id : null,
      isAnonymous,
      contributorKey
    });

    if (req.user) await User.updateOne({ _id: req.user.id }, { $inc: { contributionCount: 1 } });

    const fresh = await Report.find({
      location: loc._id,
      createdAt: { $gte: new Date(Date.now() - FRESH_WINDOW_MIN * 60 * 1000) }
    }).lean();

    res.status(201).json({
      report: formatReport(report),
      summary: evaluateLocation(fresh),
      message: 'Thank you. Your report has been saved and will help other travellers.'
    });
  } catch (err) {
    next(err);
  }
});


// PUT /api/reports/:id — only the signed-in owner may correct their report.
router.put('/:id', requireAuth, reportLimiter, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Report not found.' });
    const report = await Report.findOne({ _id: req.params.id, user: req.user.id });
    if (!report) return res.status(404).json({ error: 'Report not found or you do not have permission to edit it.' });
    const { queueLevel } = req.body || {};
    let { estimatedWaitMinutes } = req.body || {};
    if (!QUEUE_LEVELS.includes(queueLevel)) return res.status(400).json({ error: 'Choose no queue, short, moderate or long.' });
    if (estimatedWaitMinutes === '' || estimatedWaitMinutes == null) estimatedWaitMinutes = null;
    else {
      estimatedWaitMinutes = Number(estimatedWaitMinutes);
      if (!Number.isInteger(estimatedWaitMinutes) || estimatedWaitMinutes < 0 || estimatedWaitMinutes > 480)
        return res.status(400).json({ error: 'Estimated wait must be a whole number from 0 to 480.' });
    }
    report.queueLevel = queueLevel;
    report.estimatedWaitMinutes = estimatedWaitMinutes;
    report.updatedAt = new Date();
    await report.save();
    const fresh = await Report.find({ location: report.location, createdAt: { $gte: new Date(Date.now() - FRESH_WINDOW_MIN * 60000) } }).lean();
    res.json({ report: formatReport(report), summary: evaluateLocation(fresh), message: 'Your report has been updated.' });
  } catch (err) { next(err); }
});

// DELETE /api/reports/:id
// Only the signed-in owner can delete their report.
router.delete('/:id', requireAuth, reportLimiter, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Report not found.' });
    }

    const report = await Report.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id
    });

    if (!report) {
      return res.status(404).json({
        error: 'Report not found or you do not have permission to delete it.'
      });
    }

    await User.updateOne(
      { _id: req.user.id, contributionCount: { $gt: 0 } },
      { $inc: { contributionCount: -1 } }
    );

    const fresh = await Report.find({
      location: report.location,
      createdAt: {
        $gte: new Date(Date.now() - FRESH_WINDOW_MIN * 60000)
      }
    }).lean();

    res.json({
      message: 'Your report has been deleted.',
      summary: evaluateLocation(fresh)
    });

  } catch (err) {
    next(err);
  }
});


//router.delete(/'/:id', requireAuth, async (req, res, next) => {
  //try {
    //const { id } = req.params;

    //if (!mongoose.isValidObjectId(id)) {
      //return res.status(400).json({
        //message: 'Invalid report ID.'
      //});
    //}

    //const report = await Report.findOne({
      //_id: id,
      //user: req.user.id,
      //isAnonymous: false,
      //isDemo: false
    //});

    //if (!report) {
      //return res.status(404).json({
        //message: 'Report not found or you are not allowed to delete it.'
      //});
    //}

    //const locationId = report.location;

    //await report.deleteOne();

    //const location = await Location.findById(locationId);

    //const recentReports = location
      //? await Report.find({
      //]    location: locationId,
        //  createdAt: {
          //  $gte: new Date(Date.now() - FRESH_WINDOW_MIN * 60 * 1000)
          //},
          //isDemo: false
        //}).sort({ createdAt: -1 })
      //: [];

    //const summary = location
      //? await evaluateLocation(location, recentReports)
      //: null;

    //return res.json({
      //message: 'Report deleted successfully.',
      //reportId: id,
      //summary
    //});
  //} catch (error) {
    //next(error);
  //}
//});


// GET /api/reports/mine  (contribution history for signed-in users)
router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const mine = await Report.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('location', 'name category area')
      .lean();

// Safely handle reports whose locations may have been deleted.
const flat = mine.map((r) => ({
  ...r,
  location: r.location?._id
    ? String(r.location._id)
    : null
}));

const locationIds = [
  ...new Set(flat.map(r => r.location).filter(Boolean))
];

    const earliest = flat.length
      ? new Date(Math.min(...flat.map((r) => new Date(r.createdAt).getTime())) - CONFIRM_WINDOW_MIN * 60000)
      : new Date();
    const others = locationIds.length
  ? await Report.find({
      location: { $in: locationIds },
      createdAt: { $gte: earliest }
    }).lean()
  : [];

    const user = await User.findById(req.user.id).lean();
    res.json({
      stats: {
        total: user?.contributionCount ?? mine.length,
        confirmed: confirmedCount(
  flat.filter(r => r.locationId),
  others
)
      },
      reports: mine.map((r) => ({
        ...formatReport(r),
        location: r.location
          ? { id: String(r.location._id), name: r.location.name, category: r.location.category, area: r.location.area }
          : null
      }))
    });
    } catch (err) {
    console.error('[QUEFORE MY CONTRIBUTIONS ERROR]', err.stack || err);
    next(err);
  }
});

export default router;
