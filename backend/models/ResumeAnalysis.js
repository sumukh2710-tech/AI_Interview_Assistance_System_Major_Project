const mongoose = require('mongoose');

const resumeAnalysisSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      required: true,
      index: true,
    },
    targetRole: { type: String, required: true },
    overallScore: { type: Number, min: 0, max: 100, required: true },
    atsScore: { type: Number, min: 0, max: 100, required: true },
    skillMatchPercent: { type: Number, min: 0, max: 100, required: true },
    scoreBreakdown: {
      skillsRelevance: { type: Number, min: 0, max: 100, default: 0 },
      educationalInfo: { type: Number, min: 0, max: 100, default: 0 },
      projectQuality: { type: Number, min: 0, max: 100, default: 0 },
      experience: { type: Number, min: 0, max: 100, default: 0 },
      certifications: { type: Number, min: 0, max: 100, default: 0 },
      formattingReadability: { type: Number, min: 0, max: 100, default: 0 },
      keywordRelevance: { type: Number, min: 0, max: 100, default: 0 },
    },
    parsedProfile: {
      name: { type: String, default: '' },
      email: { type: String, default: '' },
      phone: { type: String, default: '' },
      education: [{ type: String }],
      technicalSkills: [{ type: String }],
      softSkills: [{ type: String }],
      projects: [{ title: String, description: String }],
      internships: [{ type: String }],
      workExperience: [{ type: String }],
      certifications: [{ type: String }],
      achievements: [{ type: String }],
    },
    extractedSkills: [{ type: String }],
    missingSkills: [{ type: String }],
    weakSections: [{ type: String }],
    suggestions: [{ type: String }],
    recommendedRoles: [{ type: String }],
    recommendedSkillsToLearn: [{ type: String }],
    roleFitSummary: { type: String, default: '' },
    aiModel: { type: String, default: '' },
  },
  {
    timestamps: true,
    collection: 'resumeAnalyses',
  }
);

resumeAnalysisSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('ResumeAnalysis', resumeAnalysisSchema);
