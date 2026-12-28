const mongoose = require('mongoose');
const AptitudeQuestion = require('../models/AptitudeQuestion');
const AptitudeAttempt = require('../models/AptitudeAttempt');
const CandidateProfile = require('../models/CandidateProfile');
const PlatformSettings = require('../models/PlatformSettings');
const { generateAptitudeExplanationWithAI } = require('../services/geminiService');

async function getMeta(_req, res, next) {
  try {
    const total = await AptitudeQuestion.countDocuments({ isActive: true });
    const byDifficulty = await AptitudeQuestion.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$difficulty', count: { $sum: 1 } } },
    ]);
    const byCategory = await AptitudeQuestion.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const settings = await PlatformSettings.findOne({ key: 'global' });

    return res.json({
      success: true,
      totalQuestions: total,
      byDifficulty,
      byCategory,
      defaults: settings?.aptitudeDefaults || {
        questionCount: 10,
        durationMinutes: 15,
        marksPerQuestion: 1,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function startAttempt(req, res, next) {
  try {
    const settings = await PlatformSettings.findOne({ key: 'global' });
    const defaultCount = settings?.aptitudeDefaults?.questionCount || 10;
    const defaultMinutes = settings?.aptitudeDefaults?.durationMinutes || 15;

    const difficulty = req.body.difficulty || 'Mixed';
    const categories = Array.isArray(req.body.categories) && req.body.categories.length
      ? req.body.categories
      : ['Quantitative Aptitude', 'Logical Reasoning', 'Verbal Ability'];
    const questionCount = Math.max(1, Math.min(30, parseInt(req.body.questionCount, 10) || defaultCount));
    const durationMinutes = Math.max(1, Math.min(90, parseInt(req.body.durationMinutes, 10) || defaultMinutes));

    const matchStage = { isActive: true, category: { $in: categories } };
    if (difficulty !== 'Mixed') {
      matchStage.difficulty = difficulty;
    }

    const sampled = await AptitudeQuestion.aggregate([
      { $match: matchStage },
      { $sample: { size: questionCount } },
    ]);

    if (!sampled.length) {
      return res.status(404).json({
        success: false,
        code: 'NO_QUESTIONS',
        message: 'No aptitude questions match your selected filters. Try Mixed difficulty or ask the administrator to add questions.',
      });
    }

    const attempt = await AptitudeAttempt.create({
      userId: req.user._id,
      difficulty,
      categories,
      questionIds: sampled.map((q) => q._id),
      answers: sampled.map((q) => ({
        questionId: q._id,
        selectedIndex: null,
        markedForReview: false,
      })),
      durationSeconds: durationMinutes * 60,
      startedAt: new Date(),
      status: 'in_progress',
      totalQuestions: sampled.length,
    });

    await CandidateProfile.findOneAndUpdate(
      { userId: req.user._id },
      { 'moduleProgress.aptitudeTest': 'in_progress' },
      { upsert: true }
    );

    // Strip correctAnswerIndex so candidate cannot inspect answers
    const safeQuestions = sampled.map((q, idx) => ({
      _id: q._id,
      order: idx + 1,
      category: q.category,
      topic: q.topic,
      difficulty: q.difficulty,
      questionText: q.questionText,
      options: q.options,
      marks: q.marks || 1,
    }));

    return res.status(201).json({
      success: true,
      attemptId: attempt._id,
      durationSeconds: attempt.durationSeconds,
      startedAt: attempt.startedAt,
      questions: safeQuestions,
    });
  } catch (error) {
    return next(error);
  }
}

async function submitAttempt(req, res, next) {
  try {
    const { attemptId } = req.params;
    const { answers = [], expired = false } = req.body;

    const attempt = await AptitudeAttempt.findOne({
      _id: attemptId,
      userId: req.user._id,
    });

    if (!attempt) {
      return res.status(404).json({
        success: false,
        code: 'ATTEMPT_NOT_FOUND',
        message: 'Aptitude attempt not found.',
      });
    }

    if (attempt.status !== 'in_progress') {
      return res.json({ success: true, attempt, alreadySubmitted: true });
    }

    const questions = await AptitudeQuestion.find({
      _id: { $in: attempt.questionIds.map((id) => new mongoose.Types.ObjectId(id)) },
    });
    const qMap = new Map(questions.map((q) => [String(q._id), q]));

    const userAnswerMap = new Map();
    for (const ans of answers) {
      if (ans && ans.questionId) {
        userAnswerMap.set(String(ans.questionId), {
          selectedIndex:
            typeof ans.selectedIndex === 'number' ? ans.selectedIndex : null,
          markedForReview: Boolean(ans.markedForReview),
        });
      }
    }

    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;
    let rawScore = 0;
    let maxScore = 0;
    const topicBuckets = new Map();

    const evaluatedAnswers = attempt.questionIds.map((qId) => {
      const key = String(qId);
      const q = qMap.get(key);
      const submitted = userAnswerMap.get(key) || { selectedIndex: null, markedForReview: false };
      const marks = q?.marks || 1;
      maxScore += marks;

      const isUnanswered = submitted.selectedIndex === null || submitted.selectedIndex === undefined;
      const isCorrect = !isUnanswered && q && submitted.selectedIndex === q.correctAnswerIndex;

      if (isUnanswered) unansweredCount += 1;
      else if (isCorrect) {
        correctCount += 1;
        rawScore += marks;
      } else incorrectCount += 1;

      if (q) {
        const tKey = `${q.category}::${q.topic}`;
        const bucket = topicBuckets.get(tKey) || {
          topic: q.topic,
          category: q.category,
          correct: 0,
          total: 0,
        };
        bucket.total += 1;
        if (isCorrect) bucket.correct += 1;
        topicBuckets.set(tKey, bucket);
      }

      return {
        questionId: qId,
        selectedIndex: submitted.selectedIndex,
        isCorrect: Boolean(isCorrect),
        markedForReview: submitted.markedForReview,
        correctAnswerIndex: q ? q.correctAnswerIndex : null,
        marksAwarded: isCorrect ? marks : 0,
      };
    });

    const topicPerformance = Array.from(topicBuckets.values()).map((b) => ({
      ...b,
      accuracyPercent: b.total > 0 ? Math.round((b.correct / b.total) * 100) : 0,
    }));

    const weakTopics = topicPerformance
      .filter((t) => t.accuracyPercent < 60)
      .map((t) => t.topic);

    const suggestions = weakTopics.length
      ? weakTopics.map((t) => `Practice additional ${t} problems to improve speed and accuracy.`)
      : ['Strong performance across all attempted topics! Challenge yourself with Advanced difficulty.'];

    const timeTakenSeconds = Math.min(
      attempt.durationSeconds,
      Math.max(1, Math.round((Date.now() - new Date(attempt.startedAt).getTime()) / 1000))
    );

    const totalQuestions = attempt.questionIds.length;
    const accuracyPercent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const normalizedScore = maxScore > 0 ? Math.round((rawScore / maxScore) * 100) : 0;

    attempt.answers = evaluatedAnswers;
    attempt.status = expired ? 'expired' : 'completed';
    attempt.submittedAt = new Date();
    attempt.timeTakenSeconds = timeTakenSeconds;
    attempt.totalQuestions = totalQuestions;
    attempt.correctCount = correctCount;
    attempt.incorrectCount = incorrectCount;
    attempt.unansweredCount = unansweredCount;
    attempt.rawScore = rawScore;
    attempt.maxScore = maxScore;
    attempt.normalizedScore = normalizedScore;
    attempt.accuracyPercent = accuracyPercent;
    attempt.topicPerformance = topicPerformance;
    attempt.weakTopics = weakTopics;
    attempt.suggestions = suggestions;
    await attempt.save();

    await CandidateProfile.findOneAndUpdate(
      { userId: req.user._id },
      { 'moduleProgress.aptitudeTest': 'completed' },
      { upsert: true }
    );

    return res.json({
      success: true,
      attempt,
    });
  } catch (error) {
    return next(error);
  }
}

async function getAttemptHistory(req, res, next) {
  try {
    const attempts = await AptitudeAttempt.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20);
    return res.json({ success: true, attempts });
  } catch (error) {
    return next(error);
  }
}

async function explainQuestion(req, res, next) {
  try {
    const q = await AptitudeQuestion.findById(req.params.questionId);
    if (!q) {
      return res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'Question not found.' });
    }
    if (q.explanation) {
      return res.json({ success: true, explanation: q.explanation, source: 'database' });
    }
    const explanation = await generateAptitudeExplanationWithAI({
      questionText: q.questionText,
      options: q.options,
      correctAnswer: q.options[q.correctAnswerIndex],
      topic: q.topic,
    });
    return res.json({ success: true, explanation, source: 'gemini' });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getMeta, startAttempt, submitAttempt, getAttemptHistory, explainQuestion };
