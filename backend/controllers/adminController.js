const User = require('../models/User');
const CandidateProfile = require('../models/CandidateProfile');
const ResumeAnalysis = require('../models/ResumeAnalysis');
const AptitudeQuestion = require('../models/AptitudeQuestion');
const AptitudeAttempt = require('../models/AptitudeAttempt');
const CodingProblem = require('../models/CodingProblem');
const CodingSubmission = require('../models/CodingSubmission');
const InterviewSession = require('../models/InterviewSession');
const PerformanceReport = require('../models/PerformanceReport');
const AdminActivity = require('../models/AdminActivity');
const PlatformSettings = require('../models/PlatformSettings');

async function logAdmin(req, action, targetType = '', targetId = '', details = {}) {
  try {
    await AdminActivity.create({
      actorId: req.user?._id,
      actorEmail: req.user?.email || '',
      action,
      targetType,
      targetId: String(targetId || ''),
      details,
    });
  } catch (_err) {
    // Non-blocking audit log
  }
}

async function getOverview(_req, res, next) {
  try {
    const [
      totalCandidates,
      activeUsers,
      completedInterviews,
      totalResumeAnalyses,
      totalAptitudeAttempts,
      totalCodingSubmissions,
      avgScoreAgg,
      recentActivities,
    ] = await Promise.all([
      User.countDocuments({ role: 'candidate' }),
      User.countDocuments({ role: 'candidate', isActive: true }),
      InterviewSession.countDocuments({ status: 'completed' }),
      ResumeAnalysis.countDocuments(),
      AptitudeAttempt.countDocuments({ status: { $in: ['completed', 'expired'] } }),
      CodingSubmission.countDocuments({ mode: 'submit' }),
      PerformanceReport.aggregate([
        { $match: { overallReadinessScore: { $ne: null } } },
        { $group: { _id: null, avg: { $avg: '$overallReadinessScore' } } },
      ]),
      AdminActivity.find().sort({ createdAt: -1 }).limit(15),
    ]);

    const averageReadinessScore = avgScoreAgg[0]?.avg ? Math.round(avgScoreAgg[0].avg) : 0;

    return res.json({
      success: true,
      stats: {
        totalCandidates,
        activeUsers,
        completedInterviews,
        totalResumeAnalyses,
        totalAptitudeAttempts,
        totalCodingSubmissions,
        averageReadinessScore,
      },
      recentActivities,
    });
  } catch (error) {
    return next(error);
  }
}

async function listCandidates(req, res, next) {
  try {
    const search = String(req.query.search || '').trim();
    const status = req.query.status;
    const filter = { role: 'candidate' };
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;
    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const candidates = await User.find(filter).sort({ createdAt: -1 }).limit(100);
    const profiles = await CandidateProfile.find({ userId: { $in: candidates.map((c) => c._id) } });
    const profMap = new Map(profiles.map((p) => [String(p.userId), p]));

    const result = candidates.map((c) => ({
      ...c.toObject(),
      profile: profMap.get(String(c._id)) || null,
    }));

    return res.json({ success: true, candidates: result });
  } catch (error) {
    return next(error);
  }
}

async function toggleCandidateStatus(req, res, next) {
  try {
    const user = await User.findOne({ _id: req.params.id, role: 'candidate' });
    if (!user) {
      return res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'Candidate not found.' });
    }
    user.isActive = !user.isActive;
    await user.save();
    await logAdmin(req, user.isActive ? 'Activated candidate' : 'Deactivated candidate', 'User', user._id);
    return res.json({ success: true, user });
  } catch (error) {
    return next(error);
  }
}

async function listResumeAnalyses(_req, res, next) {
  try {
    const analyses = await ResumeAnalysis.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('userId', 'fullName email');
    return res.json({ success: true, analyses });
  } catch (error) {
    return next(error);
  }
}

// Aptitude Question CRUD
async function listAptitudeQuestions(_req, res, next) {
  try {
    const questions = await AptitudeQuestion.find().sort({ category: 1, difficulty: 1, createdAt: -1 });
    return res.json({ success: true, questions });
  } catch (error) {
    return next(error);
  }
}

async function createAptitudeQuestion(req, res, next) {
  try {
    const q = await AptitudeQuestion.create({ ...req.body, createdBy: req.user._id });
    await logAdmin(req, 'Created aptitude question', 'AptitudeQuestion', q._id, { topic: q.topic });
    return res.status(201).json({ success: true, question: q });
  } catch (error) {
    return next(error);
  }
}

async function updateAptitudeQuestion(req, res, next) {
  try {
    const q = await AptitudeQuestion.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!q) return res.status(404).json({ success: false, message: 'Question not found.' });
    await logAdmin(req, 'Updated aptitude question', 'AptitudeQuestion', q._id);
    return res.json({ success: true, question: q });
  } catch (error) {
    return next(error);
  }
}

async function deleteAptitudeQuestion(req, res, next) {
  try {
    const q = await AptitudeQuestion.findByIdAndDelete(req.params.id);
    if (!q) return res.status(404).json({ success: false, message: 'Question not found.' });
    await logAdmin(req, 'Deleted aptitude question', 'AptitudeQuestion', q._id);
    return res.json({ success: true, message: 'Question deleted.' });
  } catch (error) {
    return next(error);
  }
}

// Coding Problem CRUD
async function listCodingProblems(_req, res, next) {
  try {
    const problems = await CodingProblem.find().sort({ difficulty: 1, createdAt: -1 });
    return res.json({ success: true, problems });
  } catch (error) {
    return next(error);
  }
}

async function createCodingProblem(req, res, next) {
  try {
    const p = await CodingProblem.create({ ...req.body, createdBy: req.user._id });
    await logAdmin(req, 'Created coding problem', 'CodingProblem', p._id, { title: p.title });
    return res.status(201).json({ success: true, problem: p });
  } catch (error) {
    return next(error);
  }
}

async function updateCodingProblem(req, res, next) {
  try {
    const p = await CodingProblem.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!p) return res.status(404).json({ success: false, message: 'Problem not found.' });
    await logAdmin(req, 'Updated coding problem', 'CodingProblem', p._id);
    return res.json({ success: true, problem: p });
  } catch (error) {
    return next(error);
  }
}

async function deleteCodingProblem(req, res, next) {
  try {
    const p = await CodingProblem.findByIdAndDelete(req.params.id);
    if (!p) return res.status(404).json({ success: false, message: 'Problem not found.' });
    await logAdmin(req, 'Deleted coding problem', 'CodingProblem', p._id);
    return res.json({ success: true, message: 'Problem deleted.' });
  } catch (error) {
    return next(error);
  }
}

async function listCodingSubmissions(_req, res, next) {
  try {
    const submissions = await CodingSubmission.find({ mode: 'submit' })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('userId', 'fullName email')
      .populate('problemId', 'title difficulty problemCode');
    return res.json({ success: true, submissions });
  } catch (error) {
    return next(error);
  }
}

async function listInterviews(_req, res, next) {
  try {
    const sessions = await InterviewSession.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('userId', 'fullName email');
    return res.json({ success: true, sessions });
  } catch (error) {
    return next(error);
  }
}

async function getSettings(_req, res, next) {
  try {
    let settings = await PlatformSettings.findOne({ key: 'global' });
    if (!settings) {
      settings = await PlatformSettings.create({ key: 'global' });
    }
    return res.json({ success: true, settings });
  } catch (error) {
    return next(error);
  }
}

async function updateSettings(req, res, next) {
  try {
    const settings = await PlatformSettings.findOneAndUpdate(
      { key: 'global' },
      { $set: req.body },
      { new: true, upsert: true, runValidators: true }
    );
    await logAdmin(req, 'Updated platform settings', 'PlatformSettings', settings._id);
    return res.json({ success: true, settings });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getOverview,
  listCandidates,
  toggleCandidateStatus,
  listResumeAnalyses,
  listAptitudeQuestions,
  createAptitudeQuestion,
  updateAptitudeQuestion,
  deleteAptitudeQuestion,
  listCodingProblems,
  createCodingProblem,
  updateCodingProblem,
  deleteCodingProblem,
  listCodingSubmissions,
  listInterviews,
  getSettings,
  updateSettings,
};
