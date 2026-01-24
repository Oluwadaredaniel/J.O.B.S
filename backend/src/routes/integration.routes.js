import express from 'express';
import Integration from '../models/Integration.js';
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
    res.status(401).json({ message: 'Not authorized' });
  }
};

router.get('/', protect, async (req, res) => {
  try {
    const integrations = await Integration.find({ userId: req.user._id });
    // Transform for frontend
    const status = {
      linkedin: integrations.find(i => i.provider === 'linkedin')?.status === 'active',
      google: integrations.find(i => i.provider === 'google')?.status === 'active'
    };
    res.json(status);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/integrations/session
// @desc    The "God Mode" endpoint. Saves raw cookies to the vault.
router.post('/session', protect, async (req, res) => {
  const { provider, cookieString, userAgent } = req.body;

  try {
    // 1. Parse the Cookie String (Header format or JSON)
    let sessionCookies = [];
    
    if (cookieString.startsWith('[')) {
        // It's a JSON array (Exported from EditThisCookie or similar)
        sessionCookies = JSON.parse(cookieString);
    } else {
        // It's a raw header string "li_at=xyz; JSESSIONID=abc"
        sessionCookies = cookieString.split(';').map(c => {
            const [name, ...v] = c.trim().split('=');
            return {
                name,
                value: v.join('='),
                domain: provider === 'linkedin' ? '.linkedin.com' : '.google.com',
                path: '/',
                secure: true,
                httpOnly: true
            };
        });
    }

    // 2. Save to Vault
    await Integration.findOneAndUpdate(
      { userId: req.user._id, provider },
      { 
        sessionCookies,
        userAgent: userAgent || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        status: 'active',
        lastSync: new Date()
      },
      { upsert: true, new: true }
    );

    // 3. Update Profile flag
    const profile = await Profile.findOne({ userId: req.user._id });
    if (profile) {
       if (provider === 'linkedin') profile.integrations.linkedin = true;
       await profile.save();
    }

    // 4. Test the connection immediately
    if (provider === 'linkedin') {
        console.log('[Integrations] Testing LinkedIn Session...');
        agentQueue.add('SCOUT', { userId: req.user._id, preferences: { role: 'Test', location: 'Remote' } });
    }

    res.json({ success: true, message: 'Session Vault Updated. Agents now have access.' });

  } catch (error) {
    console.error('Session Import Error:', error);
    res.status(500).json({ message: 'Failed to parse cookies. Ensure valid JSON or Header string.' });
  }
});

export default router;