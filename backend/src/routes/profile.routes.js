import express from 'express';
import Profile from '../models/Profile.js';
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

// @route   GET /api/profile
// @desc    Get current user's profile
router.get('/', protect, async (req, res) => {
  try {
    let profile = await Profile.findOne({ userId: req.user._id });
    if (!profile) {
        return res.json({ 
            cvContent: "Experience\n\n- ...", 
            skills: [], 
            preferences: {},
            portfolioUrl: "",
            phoneNumber: "",
            autoPilot: { enabled: false, minMatchScore: 80, maxDailyApplications: 5 }
        });
    }
    res.json(profile);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/profile
// @desc    Create or Update profile
router.post('/', protect, async (req, res) => {
  const { cvContent, targetRole, skills, autoPilot, portfolioUrl, experienceYears, location, phoneNumber } = req.body;

  try {
    let profile = await Profile.findOne({ userId: req.user._id });

    if (profile) {
      if (cvContent !== undefined) profile.cvContent = cvContent;
      if (targetRole !== undefined) profile.title = targetRole;
      if (skills !== undefined) profile.skills = skills;
      if (autoPilot !== undefined) profile.autoPilot = autoPilot;
      if (portfolioUrl !== undefined) profile.portfolioUrl = portfolioUrl;
      if (experienceYears !== undefined) profile.experienceYears = experienceYears;
      if (location !== undefined) profile.location = location;
      if (phoneNumber !== undefined) profile.phoneNumber = phoneNumber;
      
      await profile.save();
    } else {
      profile = await Profile.create({
        userId: req.user._id,
        cvContent: cvContent || "",
        title: targetRole || 'Candidate',
        skills: skills || [],
        experienceYears: experienceYears || 1,
        portfolioUrl: portfolioUrl || "",
        location: location || "",
        phoneNumber: phoneNumber || "",
        autoPilot: autoPilot || { enabled: false, minMatchScore: 80, maxDailyApplications: 5 }
      });
    }

    res.json(profile);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;