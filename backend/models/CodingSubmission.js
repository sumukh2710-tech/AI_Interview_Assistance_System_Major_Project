const mongoose = require('mongoose');

const codingSubmissionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    problemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CodingProblem',
      required: true,
      index: true,
    },
    language: {
      type: String,
      enum: ['python', 'java', 'c', 'cpp', 'javascript'],
      required: true,
    },
    sourceCode: { type: String, required: true },
    mode: {
      type: String,
      enum: ['run', 'submit'],
      default: 'submit',
    },
    status: {
      type: String,
      enum: ['accepted', 'wrong_answer', 'runtime_error', 'compile_error', 'timeout', 'provider_error'],
      required: true,
    },
    passedCount: { type: Number, default: 0 },
    totalCount: { type: Number, default: 0 },
    score: { type: Number, min: 0, max: 100, default: 0 },
    executionTimeMs: { type: Number, default: 0 },
    provider: { type: String, default: '' },
    stdout: { type: String, default: '' },
    stderr: { type: String, default: '' },
    testCaseResults: [
      {
        index: Number,
        isHidden: Boolean,
        passed: Boolean,
        expectedOutput: String,
        actualOutput: String,
        error: String,
        executionTimeMs: Number,
      },
    ],
  },
  {
    timestamps: true,
    collection: 'codingSubmissions',
  }
);

codingSubmissionSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('CodingSubmission', codingSubmissionSchema);
