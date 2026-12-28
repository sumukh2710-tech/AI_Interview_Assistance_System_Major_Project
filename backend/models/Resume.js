const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    originalName: { type: String, required: true },
    storedName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    storageProvider: {
      type: String,
      enum: ['firebase', 'local'],
      required: true,
    },
    storagePath: { type: String, required: true },
    fileUrl: { type: String, default: '' },
    extractedText: { type: String, required: true },
    wordCount: { type: Number, default: 0 },
    targetRole: { type: String, default: 'Software Developer' },
    version: { type: Number, default: 1 },
  },
  {
    timestamps: true,
    collection: 'resumes',
  }
);

resumeSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Resume', resumeSchema);
