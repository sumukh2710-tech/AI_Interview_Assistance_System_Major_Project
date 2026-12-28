const mongoose = require('mongoose');

const aptitudeAttemptSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    difficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced', 'Mixed'],
      default: 'Mixed',
    },
    categories: [{ type: String }],
    questionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'AptitudeQuestion' }],
    answers: [
      {
        questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'AptitudeQuestion', required: true },
        selectedIndex: { type: Number, default: null },
        isCorrect: { type: Boolean, default: false },
        markedForReview: { type: Boolean, default: false },
        correctAnswerIndex: { type: Number },
        marksAwarded: { type: Number, default: 0 },
      },
    ],
    durationSeconds: { type: Number, default: 900 },
    startedAt: { type: Date, default: Date.now },
    submittedAt: { type: Date, default: null },
    timeTakenSeconds: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['in_progress', 'completed', 'expired'],
      default: 'in_progress',
      index: true,
    },
    totalQuestions: { type: Number, default: 0 },
    correctCount: { type: Number, default: 0 },
    incorrectCount: { type: Number, default: 0 },
    unansweredCount: { type: Number, default: 0 },
    rawScore: { type: Number, default: 0 },
    maxScore: { type: Number, default: 0 },
    normalizedScore: { type: Number, min: 0, max: 100, default: 0 },
    accuracyPercent: { type: Number, min: 0, max: 100, default: 0 },
    topicPerformance: [
      {
        topic: String,
        category: String,
        correct: Number,
        total: Number,
        accuracyPercent: Number,
      },
    ],
    weakTopics: [{ type: String }],
    suggestions: [{ type: String }],
  },
  {
    timestamps: true,
    collection: 'aptitudeAttempts',
  }
);

aptitudeAttemptSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('AptitudeAttempt', aptitudeAttemptSchema);
