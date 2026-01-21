import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  company: {
    type: String,
    required: true
  },
  description: String,
  location: String,
  salary: String,
  source: {
    type: String,
    enum: ['LinkedIn', 'Indeed', 'Wellfound', 'Google Jobs'],
    required: true
  },
  url: {
    type: String,
    required: true
  },
  matchScore: {
    type: Number,
    default: 0
  },
  analysis: {
    missingSkills: [String],
    strength: String,
    coverLetterFocus: String
  },
  // TAILORED CONTENT STORAGE
  tailoredCv: {
    type: String, 
    default: "" // Stores the AI-rewritten CV markdown for this specific job
  },
  coverLetter: {
    type: String,
    default: ""
  },
  status: {
    type: String,
    enum: ['scouted', 'analyzing', 'applied', 'interview', 'rejected', 'offer'],
    default: 'scouted'
  },
  appliedAt: Date
}, {
  timestamps: true
});

const Job = mongoose.model('Job', jobSchema);

export default Job;