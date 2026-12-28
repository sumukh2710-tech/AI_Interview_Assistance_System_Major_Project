const mongoose = require('mongoose');

const interviewResponseSchema = new mongoose.Schema(
  {
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InterviewSession',
      required: true,
      index: true,
    },
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InterviewQuestion',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    answerText: { type: String, required: true },
    inputMode: {
      type: String,
      enum: ['voice', 'text'],
      default: 'text',
    },
    durationSeconds: { type: Number, default: 0 },
    wordCount: { type: Number, default: 0 },
    speakingWpm: { type: Number, default: 0 },
    evaluation: {
      score: { type: Number, min: 0, max: 100, default: 0 },
      relevance: { type: Number, min: 0, max: 100, default: 0 },
      technicalAccuracy: { type: Number, min: 0, max: 100, default: 0 },
      completeness: { type: Number, min: 0, max: 100, default: 0 },
      communicationClarity: { type: Number, min: 0, max: 100, default: 0 },
      grammar: { type: Number, min: 0, max: 100, default: 0 },
      problemSolving: { type: Number, min: 0, max: 100, default: 0 },
      deliveryIndicators: { type: Number, min: 0, max: 100, default: 0 },
      feedback: { type: String, default: '' },
      betterAnswer: { type: String, default: '' },
      strengths: [{ type: String }],
      improvements: [{ type: String }],
    },
  },
  {
    timestamps: true,
    collection: 'interviewResponses',
  }
);

module.exports = mongoose.model('InterviewResponse', interviewResponseSchema);
