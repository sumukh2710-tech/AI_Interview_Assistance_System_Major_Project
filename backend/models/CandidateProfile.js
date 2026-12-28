const mongoose = require('mongoose');

const candidateProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    phone: { type: String, trim: true, default: '' },
    education: { type: String, trim: true, default: '' },
    college: { type: String, trim: true, default: '' },
    graduationYear: { type: String, trim: true, default: '' },
    experienceLevel: {
      type: String,
      enum: ['Fresher', '0-1 Years', '1-3 Years', '3-5 Years', '5+ Years'],
      default: 'Fresher',
    },
    targetRole: {
      type: String,
      trim: true,
      default: 'Software Developer',
    },
    preferredDomain: {
      type: String,
      trim: true,
      default: 'Full-Stack Development',
    },
    applyingTrack: {
      type: String,
      enum: ['Developer', 'Analyst', 'Designer', 'Other'],
      default: 'Developer',
    },
    skills: [{ type: String, trim: true }],
    latestResumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      default: null,
    },
    latestAnalysisId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ResumeAnalysis',
      default: null,
    },
    moduleProgress: {
      resumeUpload: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
      resumeAnalysis: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
      aptitudeTest: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
      codingRound: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
      aiInterview: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
      finalReport: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    },
  },
  {
    timestamps: true,
    collection: 'candidateProfiles',
  }
);

module.exports = mongoose.model('CandidateProfile', candidateProfileSchema);
