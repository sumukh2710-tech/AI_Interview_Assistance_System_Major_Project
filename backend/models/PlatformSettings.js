const mongoose = require('mongoose');

const platformSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'global', unique: true },
    scoringWeights: {
      resume: { type: Number, default: 20, min: 0, max: 100 },
      aptitude: { type: Number, default: 20, min: 0, max: 100 },
      coding: { type: Number, default: 25, min: 0, max: 100 },
      interview: { type: Number, default: 25, min: 0, max: 100 },
      communication: { type: Number, default: 10, min: 0, max: 100 },
    },
    aptitudeDefaults: {
      questionCount: { type: Number, default: 10, min: 1, max: 50 },
      durationMinutes: { type: Number, default: 15, min: 1, max: 120 },
      marksPerQuestion: { type: Number, default: 1, min: 1, max: 10 },
    },
    interviewDefaults: {
      defaultDurationMinutes: { type: Number, default: 15, min: 5, max: 60 },
      maxQuestions: { type: Number, default: 6, min: 3, max: 15 },
      enabledCategories: {
        type: [String],
        default: ['HR Interview', 'Technical Interview', 'Behavioral Interview', 'Mixed Interview'],
      },
      customPromptInstructions: { type: String, default: '' },
    },
    supportedCodingLanguages: {
      type: [String],
      default: ['python', 'java', 'c', 'cpp', 'javascript'],
    },
  },
  {
    timestamps: true,
    collection: 'platformSettings',
  }
);

module.exports = mongoose.model('PlatformSettings', platformSettingsSchema);
