import express from 'express';
import mongoose from 'mongoose';
import Job from '../models/Job.js';
import Profile from '../models/Profile.js';
import { agentQueue } from '../queues/agentQueue.js';
import jwt from 'jsonwebtoken';

const router = express.Router();

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = { _id: decoded.id };
      next();
    } catch (error) {
      res.status(401).json({ message: 'Not authorized' });
    }
  } else {
    res.status(401).json({ message: 'Not authorized, no token' });
  }
};

// @route   GET /api/jobs/stats
// @desc    Get dashboard analytics
router.get('/stats', protect, async (req, res) => {
  try {
    const userId = req.user._id;

    // 1. Basic Counts
    const totalJobs = await Job.countDocuments({ userId });
    const applied = await Job.countDocuments({ userId, status: { $in: ['applied', 'interview', 'rejected', 'offer'] } });
    const interviews = await Job.countDocuments({ userId, status: 'interview' });
    
    // 2. Average Match Score (Efficiency)
    const matchStats = await Job.aggregate([
      { $match: { userId: mongoose.Types.ObjectId.createFromHexString(userId), matchScore: { $gt: 0 } } },
      { $group: { _id: null, avgScore: { $avg: "$matchScore" } } }
    ]);
    const efficiency = matchStats.length > 0 ? Math.round(matchStats[0].avgScore) : 0;

    // 3. Activity Graph (Last 7 Days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const activityRaw = await Job.aggregate([
      { $match: { userId: mongoose.Types.ObjectId.createFromHexString(userId), createdAt: { $gte: sevenDaysAgo } } },
      { 
        $group: { 
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, 
          count: { $sum: 1 },
          interviews: { 
             $sum: { $cond: [{ $eq: ["$status", "interview"] }, 1, 0] }
          },
          applied: {
             $sum: { $cond: [{ $in: ["$status", ["applied", "interview", "offer"]] }, 1, 0] }
          }
        } 
      },
      { $sort: { _id: 1 } }
    ]);

    // Fill in missing days
    const activity = [];
    for(let i=0; i<7; i++) {
        const d = new Date();
        d.setDate(d.getDate() - (6-i));
        const dateStr = d.toISOString().split('T')[0];
        const dayData = activityRaw.find(r => r._id === dateStr);
        activity.push({
            name: d.toLocaleDateString('en-US', { weekday: 'short' }),
            date: dateStr,
            applications: dayData ? dayData.applied : 0,
            scouted: dayData ? dayData.count : 0
        });
    }

    // 4. Recent Logs (Derived from recent job updates)
    const recentJobs = await Job.find({ userId }).sort({ updatedAt: -1 }).limit(10);
    const logs = recentJobs.map(j => {
        let message = `Found role: ${j.title}`;
        let agent = 'SCOUT';
        let level = 'info';

        if (j.status === 'analyzing') {
            message = `Analyzed ${j.company}: ${j.matchScore}% Match`;
            agent = 'ANALYST';
            level = j.matchScore > 80 ? 'success' : 'info';
        } else if (j.status === 'applied') {
            message = `Applied to ${j.company}`;
            agent = 'APPLY';
            level = 'success';
        } else if (j.status === 'interview') {
            message = `INTERVIEW SECURED: ${j.company}`;
            agent = 'MONITOR';
            level = 'success';
        } else if (j.coverLetter) {
            message = `Drafted Cover Letter for ${j.company}`;
            agent = 'WRITER';
            level = 'info';
        }

        return {
            id: j._id,
            timestamp: new Date(j.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            agent,
            message,
            level
        };
    });

    res.json({
        totalJobs,
        applied,
        interviews,
        efficiency,
        activity,
        logs
    });

  } catch (error) {
    console.error("Stats Error:", error);
    res.status(500).json({ message: error.message });
  }
});

router.get('/', protect, async (req, res) => {
  try {
    const jobs = await Job.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(jobs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/scout', protect, async (req, res) => {
  try {
    await agentQueue.add('SCOUT', {
      userId: req.user._id,
      preferences: req.body 
    });
    res.json({ message: 'Scout Agent deployed. Jobs will appear shortly.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/:id/analyze', protect, async (req, res) => {
  try {
    const job = await Job.findOne({ _id: req.params.id, userId: req.user._id });
    if (!job) return res.status(404).json({ message: 'Job not found' });

    // FETCH REAL PROFILE
    const profile = await Profile.findOne({ userId: req.user._id });
    
    // Default fallback if profile is empty
    const userProfileData = profile ? {
      skills: profile.skills,
      experienceYears: profile.experienceYears || 3,
      bio: profile.cvContent.substring(0, 500) // Use CV intro as bio
    } : {
      skills: ['General'],
      experienceYears: 1,
      bio: 'Candidate'
    };

    await agentQueue.add('ANALYZE', {
      jobId: job._id,
      userProfile: userProfileData
    });

    job.status = 'analyzing';
    await job.save();

    res.json({ message: 'Analyst Agent started.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/:id/generate-cover-letter', protect, async (req, res) => {
  try {
    const job = await Job.findOne({ _id: req.params.id, userId: req.user._id });
    if (!job) return res.status(404).json({ message: 'Job not found' });

    await agentQueue.add('WRITE_COVER_LETTER', {
      userId: req.user._id,
      jobId: job._id
    });

    res.json({ message: 'Writer Agent started for Cover Letter.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route POST /api/jobs/:id/follow-up
// @desc Trigger Mail Agent to send follow-up
router.post('/:id/follow-up', protect, async (req, res) => {
  try {
    const job = await Job.findOne({ _id: req.params.id, userId: req.user._id });
    if (!job) return res.status(404).json({ message: 'Job not found' });

    await agentQueue.add('MAIL', {
      userId: req.user._id,
      jobId: job._id
    });

    res.json({ message: 'Mail Agent dispatched for follow-up.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route POST /api/jobs/:id/apply
// @desc Manually Trigger Apply Agent
router.post('/:id/apply', protect, async (req, res) => {
  try {
    const job = await Job.findOne({ _id: req.params.id, userId: req.user._id });
    if (!job) return res.status(404).json({ message: 'Job not found' });

    await agentQueue.add('APPLY', {
      userId: req.user._id,
      jobId: job._id
    });
    
    // Optimistic update
    job.status = 'applied'; 
    await job.save();

    res.json({ message: 'Apply Agent dispatched.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;