import mongoose from 'mongoose';

const integrationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  provider: {
    type: String,
    enum: ['google', 'linkedin', 'indeed', 'glassdoor'],
    required: true
  },
  // THE VAULT: Stores session cookies to bypass 2FA/Captchas
  sessionCookies: [{
    name: String,
    value: String,
    domain: String,
    path: String,
    expires: Number,
    httpOnly: Boolean,
    secure: Boolean,
    sameSite: String
  }],
  // For "Sign in with Google" automation on 3rd party sites
  credentials: {
    email: String,
    password: String, // In production, this MUST be encrypted (e.g. AES-256)
  },
  status: {
    type: String,
    enum: ['active', 'expired', 'error'],
    default: 'active'
  },
  lastSync: Date,
  userAgent: String // To mimic the user's exact browser fingerprint
}, {
  timestamps: true
});

// Ensure one provider config per user
integrationSchema.index({ userId: 1, provider: 1 }, { unique: true });

const Integration = mongoose.model('Integration', integrationSchema);

export default Integration;