const mongoose = require('mongoose');

const performanceReportSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    resumeAnalysisId: { type: mongoose.Schema.Types.ObjectId, ref: 'ResumeAnalysis', default: null },
    aptitudeAttemptId: { type: mongoose.Schema.Types.ObjectId, ref: 'AptitudeAttempt', default: null },
    codingSubmissionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'CodingSubmission' }],
    interviewSessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'InterviewSession', default: null },
    scores: {
      resume: { type: Number, min: 0, max: 100, default: null },
      aptitude: { type: Number, min: 0, max: 100, default: null },
      coding: { type: Number, min: 0, max: 100, default: null },
      interview: { type: Number, min: 0, max: 100, default: null },
      communication: { type: Number, min: 0, max: 100, default: null },
    },
    weightsUsed: {
      resume: { type: Number, default: 20 },
      aptitude: { type: Number, default: 20 },
      coding: { type: Number, default: 25 },
      interview: { type: Number, default: 25 },
      communication: { type: Number, default: 10 },
    },
    completedModules: [{ type: String }],
    pendingModules: [{ type: String }],
    isProvisional: { type: Boolean, default: true },
    overallReadinessScore: { type: Number, min: 0, max: 100, default: null },
    readinessLabel: {
      type: String,
      enum: ['Pending', 'Needs Work', 'Developing', 'Good', 'Strong'],
      default: 'Pending',
    },
    skillRadar: [
      {
        subject: String,
        score: Number,
        fullMark: { type: Number, default: 100 },
      },
    ],
    strengths: [{ type: String }],
    weaknesses: [{ type: String }],
    recommendations: [{ type: String }],
    aiSummary: { type: String, default: '' },
    aiModel: { type: String, default: '' },
  },
  {
    timestamps: true,
    collection: 'performanceReports',
  }
);

performanceReportSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('PerformanceReport', performanceReportSchema);
