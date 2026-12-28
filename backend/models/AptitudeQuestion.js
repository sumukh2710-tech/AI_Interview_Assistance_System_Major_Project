const mongoose = require('mongoose');

const aptitudeQuestionSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: ['Quantitative Aptitude', 'Logical Reasoning', 'Verbal Ability'],
      required: true,
      index: true,
    },
    topic: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    difficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      required: true,
      index: true,
    },
    questionText: { type: String, required: true, trim: true },
    options: {
      type: [String],
      required: true,
      validate: [(arr) => arr.length >= 2 && arr.length <= 6, 'Provide 2 to 6 options'],
    },
    correctAnswerIndex: {
      type: Number,
      required: true,
      min: 0,
    },
    explanation: { type: String, default: '' },
    marks: { type: Number, default: 1, min: 1 },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  {
    timestamps: true,
    collection: 'aptitudeQuestions',
  }
);

module.exports = mongoose.model('AptitudeQuestion', aptitudeQuestionSchema);
