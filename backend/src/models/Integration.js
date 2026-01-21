import mongoose from 'mongoose';

const integrationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  provider: {
    type: String,
    enum: ['google', 'linkedin'],
    required: true
  },
  // In a real production app, these fields must be encrypted at rest (AES-256)
  accessToken: String,
  refreshToken: String,
  expiresAt: Date,
  scopes: [String],
  connectedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Compound index to ensure one provider per user
integrationSchema.index({ userId: 1, provider: 1 }, { unique: true });

const Integration = mongoose.model('Integration', integrationSchema);

export default Integration;