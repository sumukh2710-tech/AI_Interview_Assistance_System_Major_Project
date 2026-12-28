const mongoose = require('mongoose');

const interviewQuestionSchema = new mongoose.Schema(
  {
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InterviewSession',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    orderIndex: { type: Number, required: true },
    questionText: { type: String, required: true },
    category: { type: String, default: 'Technical' },
    focusSkill: { type: String, default: '' },
    difficulty: { type: String, default: 'Intermediate' },
  },
  {
    timestamps: true,
    collection: 'interviewQuestions',
  }
);

interviewQuestionSchema.index({ sessionId: 1, orderIndex: 1 });

module.exports = mongoose.model('InterviewQuestion', interviewQuestionSchema);
