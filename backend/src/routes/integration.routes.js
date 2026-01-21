import express from 'express';
import Integration from '../models/Integration.js';
import Profile from '../models/Profile.js';
import { agentQueue } from '../queues/agentQueue.js';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';

const router = express.Router();
const client = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  'postmessage' // Important for popup flow
);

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
    res.status(401).json({ message: 'Not authorized' });
  }
};

// @route   GET /api/integrations
// @desc    Get status of all integrations
router.get('/', protect, async (req, res) => {
  try {
    const integrations = await Integration.find({ userId: req.user._id });
    const status = {
      linkedin: integrations.some(i => i.provider === 'linkedin'),
      google: integrations.some(i => i.provider === 'google')
    };
    res.json(status);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/integrations/connect
// @desc    Connect provider with Real Tokens
router.post('/connect', protect, async (req, res) => {
  const { provider, code } = req.body; 

  try {
    let access = '';
    let refresh = '';

    // GOOGLE OAUTH EXCHANGE
    if (provider === 'google') {
      if (!code) return res.status(400).json({ message: 'Google Auth Code required' });
      
      const { tokens } = await client.getToken(code);
      access = tokens.access_token;
      refresh = tokens.refresh_token; // Crucial for autonomous agents

      if (!refresh) {
         console.warn("[Integration] No refresh token received. Revoke access and try again.");
      }
    } 
    // LINKEDIN (Simulated for this demo, usually requires similar code exchange)
    else if (provider === 'linkedin') {
      access = `mock_linkedin_access_${Date.now()}`;
      refresh = `mock_linkedin_refresh_${Date.now()}`;
    }

    // 1. Create/Update Integration Record
    await Integration.findOneAndUpdate(
      { userId: req.user._id, provider },
      { 
        accessToken: access,
        refreshToken: refresh,
        connectedAt: new Date()
      },
      { upsert: true, new: true }
    );

    // 2. Update Profile flags
    const profile = await Profile.findOne({ userId: req.user._id });
    if (profile) {
      if (provider === 'linkedin') profile.integrations.linkedin = true;
      if (provider === 'google') profile.integrations.gmail = true;
      await profile.save();

      // 3. IMMEDIATE AGENT TRIGGER
      if (provider === 'linkedin') {
        console.log(`[Integration] LinkedIn connected. Launching Scout Agent for ${req.user._id}...`);
        await agentQueue.add('SCOUT', {
          userId: req.user._id,
          preferences: profile.preferences || { role: profile.title || 'Engineer', location: 'Remote' }
        });
      } else if (provider === 'google') {
        console.log(`[Integration] Gmail connected. Launching Monitor Agent for ${req.user._id}...`);
        await agentQueue.add('MONITOR', {
          userId: req.user._id
        });
      }
    }

    res.json({ success: true, message: `Connected to ${provider}. Agents have been deployed.` });
  } catch (error) {
    console.error('[Integration Connect Error]:', error);
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/integrations/disconnect
// @desc    Remove an integration
router.post('/disconnect', protect, async (req, res) => {
  const { provider } = req.body;
  try {
    await Integration.findOneAndDelete({ userId: req.user._id, provider });
    
    const profile = await Profile.findOne({ userId: req.user._id });
    if (profile) {
      if (provider === 'linkedin') profile.integrations.linkedin = false;
      if (provider === 'google') profile.integrations.gmail = false;
      await profile.save();
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;