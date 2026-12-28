const mongoose = require('mongoose');

const interviewSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    resumeAnalysisId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ResumeAnalysis',
      default: null,
    },
    targetRole: { type: String, required: true, trim: true },
    technicalDomain: { type: String, required: true, trim: true },
    experienceLevel: { type: String, default: 'Fresher' },
    category: {
      type: String,
      enum: ['HR Interview', 'Technical Interview', 'Behavioral Interview', 'Mixed Interview'],
      required: true,
    },
    durationMinutes: { type: Number, default: 15, min: 5, max: 60 },
    maxQuestions: { type: Number, default: 6, min: 3, max: 15 },
    status: {
      type: String,
      enum: ['in_progress', 'completed', 'abandoned'],
      default: 'in_progress',
      index: true,
    },
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date, default: null },
    overallScore: { type: Number, min: 0, max: 100, default: 0 },
    communicationScore: { type: Number, min: 0, max: 100, default: 0 },
    technicalScore: { type: Number, min: 0, max: 100, default: 0 },
    problemSolvingScore: { type: Number, min: 0, max: 100, default: 0 },
    deliveryClarityScore: { type: Number, min: 0, max: 100, default: 0 },
    strengths: [{ type: String }],
    weaknesses: [{ type: String }],
    communicationFeedback: { type: String, default: '' },
    technicalAssessment: { type: String, default: '' },
    recommendedTopics: [{ type: String }],
    summaryNote: { type: String, default: '' },
    aiModel: { type: String, default: '' },
  },
  {
    timestamps: true,
    collection: 'interviewSessions',
  }
);

interviewSessionSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('InterviewSession', interviewSessionSchema);
