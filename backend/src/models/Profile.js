import mongoose from 'mongoose';

const profileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  title: String, // e.g., "Senior Full Stack Engineer"
  bio: String,
  skills: [String],
  experienceYears: Number,
  location: String,
  phoneNumber: String, // For WhatsApp Notifications
  
  // NEW: Portfolio URL for Web Developers
  portfolioUrl: {
    type: String,
    trim: true
  },
  
  // The raw text of their master CV
  cvContent: {
    type: String,
    required: true
  },
  
  // Job Preferences for the Scout Agent
  preferences: {
    roles: [String],
    locations: [String],
    remote: Boolean,
    minSalary: Number
  },

  // Linked accounts status
  integrations: {
    linkedin: { type: Boolean, default: false },
    gmail: { type: Boolean, default: false }
  },

  // AUTONOMOUS CONFIGURATION
  autoPilot: {
    enabled: { type: Boolean, default: false },
    // LAX MODE: Default to 40% match to encourage applying to reach/growth roles
    minMatchScore: { type: Number, default: 40 }, 
    maxDailyApplications: { type: Number, default: 10 } // Safety limit
  }
}, {
  timestamps: true
});

const Profile = mongoose.model('Profile', profileSchema);

export default Profile;