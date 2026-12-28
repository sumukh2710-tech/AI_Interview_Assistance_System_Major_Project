const Resume = require('../models/Resume');
const ResumeAnalysis = require('../models/ResumeAnalysis');
const CandidateProfile = require('../models/CandidateProfile');
const { extractResumeText } = require('../services/resumeParserService');
const { storeResumeFile } = require('../services/storageService');
const { analyzeResumeWithAI } = require('../services/geminiService');

async function uploadAndAnalyze(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        code: 'NO_FILE',
        message: 'Please attach a PDF, DOC, or DOCX resume file.',
      });
    }

    const targetRole = String(req.body.targetRole || 'Software Developer').trim();
    const { text, wordCount } = await extractResumeText(req.file.buffer, req.file.originalname);

    if (!text || text.length < 30) {
      return res.status(422).json({
        success: false,
        code: 'EMPTY_RESUME_TEXT',
        message:
          'We could not extract readable text from this file. Please upload a text-based PDF or DOCX resume (not a scanned image).',
      });
    }

    const stored = await storeResumeFile({
      userId: req.user._id,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      buffer: req.file.buffer,
    });

    const previousCount = await Resume.countDocuments({ userId: req.user._id });
    const resume = await Resume.create({
      userId: req.user._id,
      originalName: req.file.originalname,
      storedName: stored.storedName,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      storageProvider: stored.storageProvider,
      storagePath: stored.storagePath,
      fileUrl: stored.fileUrl,
      extractedText: text,
      wordCount,
      targetRole,
      version: previousCount + 1,
    });

    await CandidateProfile.findOneAndUpdate(
      { userId: req.user._id },
      {
        latestResumeId: resume._id,
        targetRole,
        'moduleProgress.resumeUpload': 'completed',
        'moduleProgress.resumeAnalysis': 'in_progress',
      },
      { upsert: true }
    );

    // Call real Gemini AI analysis — propagate error cleanly if Gemini isn't configured or fails
    const aiResult = await analyzeResumeWithAI({ resumeText: text, targetRole });

    const analysis = await ResumeAnalysis.create({
      userId: req.user._id,
      resumeId: resume._id,
      targetRole,
      ...aiResult,
    });

    await CandidateProfile.findOneAndUpdate(
      { userId: req.user._id },
      {
        latestAnalysisId: analysis._id,
        skills: aiResult.extractedSkills.slice(0, 30),
        'moduleProgress.resumeAnalysis': 'completed',
      }
    );

    return res.status(201).json({
      success: true,
      resume: {
        id: resume._id,
        originalName: resume.originalName,
        wordCount: resume.wordCount,
        version: resume.version,
        storageProvider: resume.storageProvider,
        createdAt: resume.createdAt,
      },
      analysis,
    });
  } catch (error) {
    return next(error);
  }
}

async function reanalyzeResume(req, res, next) {
  try {
    const resume = await Resume.findOne({ _id: req.params.resumeId, userId: req.user._id });
    if (!resume) {
      return res.status(404).json({
        success: false,
        code: 'RESUME_NOT_FOUND',
        message: 'Resume not found.',
      });
    }

    const targetRole = String(req.body.targetRole || resume.targetRole || 'Software Developer').trim();
    const aiResult = await analyzeResumeWithAI({
      resumeText: resume.extractedText,
      targetRole,
    });

    const analysis = await ResumeAnalysis.create({
      userId: req.user._id,
      resumeId: resume._id,
      targetRole,
      ...aiResult,
    });

    await CandidateProfile.findOneAndUpdate(
      { userId: req.user._id },
      {
        latestAnalysisId: analysis._id,
        targetRole,
        skills: aiResult.extractedSkills.slice(0, 30),
        'moduleProgress.resumeAnalysis': 'completed',
      }
    );

    return res.status(201).json({ success: true, analysis });
  } catch (error) {
    return next(error);
  }
}

async function getLatestAnalysis(req, res, next) {
  try {
    const analysis = await ResumeAnalysis.findOne({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('resumeId', 'originalName wordCount version storageProvider createdAt');

    const latestResume = await Resume.findOne({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .select('originalName wordCount version storageProvider targetRole createdAt');

    return res.json({
      success: true,
      analysis: analysis || null,
      latestResume: latestResume || null,
    });
  } catch (error) {
    return next(error);
  }
}

async function getAnalysisHistory(req, res, next) {
  try {
    const analyses = await ResumeAnalysis.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('resumeId', 'originalName wordCount version storageProvider createdAt');

    return res.json({ success: true, analyses });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  uploadAndAnalyze,
  reanalyzeResume,
  getLatestAnalysis,
  getAnalysisHistory,
};
