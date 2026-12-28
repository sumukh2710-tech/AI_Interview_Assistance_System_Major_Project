const ResumeAnalysis = require('../models/ResumeAnalysis');
const AptitudeAttempt = require('../models/AptitudeAttempt');
const CodingSubmission = require('../models/CodingSubmission');
const InterviewSession = require('../models/InterviewSession');
const PerformanceReport = require('../models/PerformanceReport');
const CandidateProfile = require('../models/CandidateProfile');
const PlatformSettings = require('../models/PlatformSettings');
const { computeWeightedReadiness } = require('../services/scoringService');
const { generateReportRecommendationsWithAI } = require('../services/geminiService');
const { buildPerformanceReportPdf } = require('../services/pdfReportService');

async function generateReport(req, res, next) {
  try {
    const userId = req.user._id;
    const [latestAnalysis, latestAptitude, codingSubs, latestInterview, profile, settings] =
      await Promise.all([
        ResumeAnalysis.findOne({ userId }).sort({ createdAt: -1 }),
        AptitudeAttempt.findOne({ userId, status: { $in: ['completed', 'expired'] } }).sort({
          createdAt: -1,
        }),
        CodingSubmission.find({ userId, mode: 'submit' }).sort({ createdAt: -1 }).limit(30),
        InterviewSession.findOne({ userId, status: 'completed' }).sort({ createdAt: -1 }),
        CandidateProfile.findOne({ userId }),
        PlatformSettings.findOne({ key: 'global' }),
      ]);

    // Calculate best score per distinct coding problem attempted
    let codingScore = null;
    if (codingSubs.length) {
      const bestByProblem = new Map();
      for (const s of codingSubs) {
        const key = String(s.problemId);
        const prev = bestByProblem.get(key);
        if (prev === undefined || s.score > prev) {
          bestByProblem.set(key, s.score);
        }
      }
      const vals = Array.from(bestByProblem.values());
      codingScore = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
    }

    const scores = {
      resume: latestAnalysis ? latestAnalysis.overallScore : null,
      aptitude: latestAptitude ? latestAptitude.normalizedScore : null,
      coding: codingScore,
      interview: latestInterview ? latestInterview.overallScore : null,
      communication: latestInterview ? latestInterview.communicationScore : null,
    };

    const computed = computeWeightedReadiness(scores, settings?.scoringWeights);

    const skillRadar = [
      { subject: 'Communication', score: scores.communication ?? 0, fullMark: 100 },
      { subject: 'Technical Skills', score: latestInterview?.technicalScore ?? scores.coding ?? 0, fullMark: 100 },
      { subject: 'Problem Solving', score: latestInterview?.problemSolvingScore ?? scores.aptitude ?? 0, fullMark: 100 },
      { subject: 'Resume Quality', score: scores.resume ?? 0, fullMark: 100 },
      { subject: 'Aptitude', score: scores.aptitude ?? 0, fullMark: 100 },
    ];

    let aiSummary = '';
    let strengths = [];
    let weaknesses = [];
    let recommendations = [];
    let aiModel = '';

    // Only invoke Gemini recommendations if at least one real module is completed
    if (computed.completedModules.length > 0) {
      try {
        const aiRec = await generateReportRecommendationsWithAI({
          scores,
          targetRole: profile?.targetRole || latestAnalysis?.targetRole || 'Software Developer',
          weakTopics: latestAptitude?.weakTopics || [],
          missingSkills: latestAnalysis?.missingSkills || [],
        });
        aiSummary = aiRec.aiSummary;
        strengths = aiRec.strengths;
        weaknesses = aiRec.weaknesses;
        recommendations = aiRec.recommendations;
        aiModel = aiRec.aiModel;
      } catch (_err) {
        // Do NOT fabricate AI text; keep grounded notes from actual stored module results
        aiSummary =
          'Report generated from your stored assessment scores. Connect GEMINI_API_KEY for personalized AI coaching recommendations.';
        if (latestAnalysis?.suggestions?.length) {
          recommendations.push(...latestAnalysis.suggestions.slice(0, 3));
        }
        if (latestAptitude?.weakTopics?.length) {
          weaknesses.push(...latestAptitude.weakTopics.map((t) => `Aptitude: ${t}`));
        }
      }
    }

    const report = await PerformanceReport.create({
      userId,
      resumeAnalysisId: latestAnalysis?._id || null,
      aptitudeAttemptId: latestAptitude?._id || null,
      codingSubmissionIds: codingSubs.slice(0, 10).map((s) => s._id),
      interviewSessionId: latestInterview?._id || null,
      scores,
      weightsUsed: computed.weightsUsed,
      completedModules: computed.completedModules,
      pendingModules: computed.pendingModules,
      isProvisional: computed.isProvisional,
      overallReadinessScore: computed.overallReadinessScore,
      readinessLabel: computed.readinessLabel,
      skillRadar,
      strengths,
      weaknesses,
      recommendations,
      aiSummary,
      aiModel,
    });

    await CandidateProfile.findOneAndUpdate(
      { userId },
      { 'moduleProgress.finalReport': 'completed' },
      { upsert: true }
    );

    return res.status(201).json({ success: true, report });
  } catch (error) {
    return next(error);
  }
}

async function getLatestReport(req, res, next) {
  try {
    const report = await PerformanceReport.findOne({ userId: req.user._id }).sort({ createdAt: -1 });
    return res.json({ success: true, report: report || null });
  } catch (error) {
    return next(error);
  }
}

async function getReportHistory(req, res, next) {
  try {
    const reports = await PerformanceReport.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20);
    return res.json({ success: true, reports });
  } catch (error) {
    return next(error);
  }
}

async function downloadReportPdf(req, res, next) {
  try {
    const report = await PerformanceReport.findOne({
      _id: req.params.reportId,
      userId: req.user._id,
    });
    if (!report) {
      return res.status(404).json({
        success: false,
        code: 'REPORT_NOT_FOUND',
        message: 'Performance report not found.',
      });
    }

    const profile = await CandidateProfile.findOne({ userId: req.user._id });
    const pdfBuffer = await buildPerformanceReportPdf({
      report,
      user: req.user,
      profile,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="interview-readiness-report-${String(report._id).slice(-6)}.pdf"`
    );
    return res.send(pdfBuffer);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  generateReport,
  getLatestReport,
  getReportHistory,
  downloadReportPdf,
};
