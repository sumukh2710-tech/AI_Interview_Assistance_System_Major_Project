const mongoose = require('mongoose');

const testCaseSchema = new mongoose.Schema(
  {
    input: { type: String, required: true },
    expectedOutput: { type: String, required: true },
    explanation: { type: String, default: '' },
    isHidden: { type: Boolean, default: false },
  },
  { _id: false }
);

const codingProblemSchema = new mongoose.Schema(
  {
    problemCode: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    difficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      required: true,
      index: true,
    },
    topic: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    inputFormat: { type: String, default: '' },
    outputFormat: { type: String, default: '' },
    constraints: [{ type: String }],
    functionSignature: { type: String, default: '' },
    supportedLanguages: {
      type: [String],
      default: ['python', 'java', 'c', 'cpp', 'javascript'],
    },
    starterCode: {
      python: { type: String, default: '' },
      java: { type: String, default: '' },
      c: { type: String, default: '' },
      cpp: { type: String, default: '' },
      javascript: { type: String, default: '' },
    },
    sampleTestCases: [testCaseSchema],
    hiddenTestCases: [testCaseSchema],
    expectedCharacteristics: { type: String, default: '' },
    scoreAllocation: { type: Number, default: 100, min: 1 },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  {
    timestamps: true,
    collection: 'codingProblems',
  }
);

module.exports = mongoose.model('CodingProblem', codingProblemSchema);
