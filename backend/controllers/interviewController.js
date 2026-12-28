const InterviewSession = require('../models/InterviewSession');
const InterviewQuestion = require('../models/InterviewQuestion');
const InterviewResponse = require('../models/InterviewResponse');
const ResumeAnalysis = require('../models/ResumeAnalysis');
const CandidateProfile = require('../models/CandidateProfile');
const PlatformSettings = require('../models/PlatformSettings');
const {
  generateInterviewQuestionWithAI,
  evaluateInterviewAnswerWithAI,
  generateInterviewSummaryWithAI,
} = require('../services/geminiService');

async function startSession(req, res, next) {
  try {
    const {
      targetRole = 'Software Developer',
      technicalDomain = 'Full-Stack Development',
      experienceLevel = 'Fresher',
      category = 'Mixed Interview',
      durationMinutes = 15,
    } = req.body;

    const settings = await PlatformSettings.findOne({ key: 'global' });
    const maxQuestions = Math.min(12, Math.max(3, settings?.interviewDefaults?.maxQuestions || 6));

    const latestAnalysis = await ResumeAnalysis.findOne({ userId: req.user._id }).sort({
      createdAt: -1,
    });

    const resumeSummary = latestAnalysis
      ? `Skills: ${(latestAnalysis.extractedSkills || []).join(', ')}. Projects: ${(
          latestAnalysis.parsedProfile?.projects || []
        )
          .map((p) => `${p.title}: ${p.description}`)
          .join('; ')}. Experience: ${(latestAnalysis.parsedProfile?.workExperience || []).join('; ')}.`
      : '';

    const firstQ = await generateInterviewQuestionWithAI({
      targetRole,
      technicalDomain,
      experienceLevel,
      category,
      resumeSummary,
      extractedSkills: latestAnalysis?.extractedSkills || [],
      previousQA: [],
      questionIndex: 1,
      maxQuestions,
      customInstructions: settings?.interviewDefaults?.customPromptInstructions || '',
    });

    const session = await InterviewSession.create({
      userId: req.user._id,
      resumeAnalysisId: latestAnalysis?._id || null,
      targetRole,
      technicalDomain,
      experienceLevel,
      category,
      durationMinutes: Number(durationMinutes) || 15,
      maxQuestions,
      status: 'in_progress',
      startedAt: new Date(),
      aiModel: firstQ.aiModel || '',
    });

    const questionDoc = await InterviewQuestion.create({
      sessionId: session._id,
      userId: req.user._id,
      orderIndex: 1,
      questionText: firstQ.questionText,
      category: firstQ.category,
      focusSkill: firstQ.focusSkill,
      difficulty: firstQ.difficulty,
    });

    await CandidateProfile.findOneAndUpdate(
      { userId: req.user._id },
      { 'moduleProgress.aiInterview': 'in_progress' },
      { upsert: true }
    );

    return res.status(201).json({
      success: true,
      session,
      currentQuestion: questionDoc,
    });
  } catch (error) {
    return next(error);
  }
}

async function submitAnswer(req, res, next) {
  try {
    const { sessionId } = req.params;
    const { questionId, answerText, inputMode = 'text', durationSeconds = 0 } = req.body;

    if (!questionId || !answerText || !String(answerText).trim()) {
      return res.status(400).json({
        success: false,
        code: 'EMPTY_ANSWER',
        message: 'Please provide an answer before submitting.',
      });
    }

    const session = await InterviewSession.findOne({ _id: sessionId, userId: req.user._id });
    if (!session) {
      return res.status(404).json({ success: false, code: 'SESSION_NOT_FOUND', message: 'Interview session not found.' });
    }

    const question = await InterviewQuestion.findOne({ _id: questionId, sessionId: session._id });
    if (!question) {
      return res.status(404).json({ success: false, code: 'QUESTION_NOT_FOUND', message: 'Question not found.' });
    }

    const cleanAnswer = String(answerText).trim();
    const wordCount = cleanAnswer.split(/\s+/).filter(Boolean).length;
    const speakingWpm =
      inputMode === 'voice' && durationSeconds > 3
        ? Math.round((wordCount / durationSeconds) * 60)
        : 0;

    const evalResult = await evaluateInterviewAnswerWithAI({
      questionText: question.questionText,
      answerText: cleanAnswer,
      targetRole: session.targetRole,
      category: session.category,
      speakingWpm,
    });

    const responseDoc = await InterviewResponse.create({
      sessionId: session._id,
      questionId: question._id,
      userId: req.user._id,
      answerText: cleanAnswer,
      inputMode: inputMode === 'voice' ? 'voice' : 'text',
      durationSeconds: Number(durationSeconds) || 0,
      wordCount,
      speakingWpm,
      evaluation: {
        score: evalResult.score,
        relevance: evalResult.relevance,
        technicalAccuracy: evalResult.technicalAccuracy,
        completeness: evalResult.completeness,
        communicationClarity: evalResult.communicationClarity,
        grammar: evalResult.grammar,
        problemSolving: evalResult.problemSolving,
        deliveryIndicators: evalResult.deliveryIndicators,
        feedback: evalResult.feedback,
        betterAnswer: evalResult.betterAnswer,
        strengths: evalResult.strengths,
        improvements: evalResult.improvements,
      },
    });

    // Generate next question if session hasn't hit maxQuestions
    const answeredCount = await InterviewResponse.countDocuments({ sessionId: session._id });
    let nextQuestion = null;

    if (answeredCount < session.maxQuestions) {
      const allQs = await InterviewQuestion.find({ sessionId: session._id }).sort({ orderIndex: 1 });
      const allRes = await InterviewResponse.find({ sessionId: session._id });
      const resMap = new Map(allRes.map((r) => [String(r.questionId), r]));
      const previousQA = allQs
        .filter((q) => resMap.has(String(q._id)))
        .map((q) => ({ question: q.questionText, answer: resMap.get(String(q._id)).answerText }));

      const latestAnalysis = session.resumeAnalysisId
        ? await ResumeAnalysis.findById(session.resumeAnalysisId)
        : null;

      const generated = await generateInterviewQuestionWithAI({
        targetRole: session.targetRole,
        technicalDomain: session.technicalDomain,
        experienceLevel: session.experienceLevel,
        category: session.category,
        resumeSummary: latestAnalysis?.roleFitSummary || '',
        extractedSkills: latestAnalysis?.extractedSkills || [],
        previousQA,
        questionIndex: answeredCount + 1,
        maxQuestions: session.maxQuestions,
      });

      nextQuestion = await InterviewQuestion.create({
        sessionId: session._id,
        userId: req.user._id,
        orderIndex: answeredCount + 1,
        questionText: generated.questionText,
        category: generated.category,
        focusSkill: generated.focusSkill,
        difficulty: generated.difficulty,
      });
    }

    return res.status(201).json({
      success: true,
      response: responseDoc,
      nextQuestion,
      answeredCount,
      maxQuestions: session.maxQuestions,
      isCompleteReady: answeredCount >= session.maxQuestions,
    });
  } catch (error) {
    return next(error);
  }
}

async function finishSession(req, res, next) {
  try {
    const session = await InterviewSession.findOne({ _id: req.params.sessionId, userId: req.user._id });
    if (!session) {
      return res.status(404).json({ success: false, code: 'SESSION_NOT_FOUND', message: 'Interview session not found.' });
    }

    const questions = await InterviewQuestion.find({ sessionId: session._id }).sort({ orderIndex: 1 });
    const responses = await InterviewResponse.find({ sessionId: session._id });
    const resMap = new Map(responses.map((r) => [String(r.questionId), r]));

    if (!responses.length) {
      return res.status(400).json({
        success: false,
        code: 'NO_RESPONSES',
        message: 'Answer at least one question before finishing the interview.',
      });
    }

    const avg = (fn) =>
      Math.round(responses.reduce((sum, r) => sum + (Number(fn(r)) || 0), 0) / responses.length);

    const overallScore = avg((r) => r.evaluation?.score);
    const communicationScore = avg((r) => (r.evaluation?.communicationClarity + r.evaluation?.grammar) / 2);
    const technicalScore = avg((r) => r.evaluation?.technicalAccuracy);
    const problemSolvingScore = avg((r) => r.evaluation?.problemSolving);
    const deliveryClarityScore = avg((r) => r.evaluation?.deliveryIndicators);

    const qaEvaluations = questions
      .filter((q) => resMap.has(String(q._id)))
      .map((q) => {
        const r = resMap.get(String(q._id));
        return {
          question: q.questionText,
          answer: r.answerText,
          score: r.evaluation?.score,
          feedback: r.evaluation?.feedback,
        };
      });

    const summary = await generateInterviewSummaryWithAI({
      targetRole: session.targetRole,
      category: session.category,
      qaEvaluations,
    });

    session.status = 'completed';
    session.endedAt = new Date();
    session.overallScore = overallScore;
    session.communicationScore = communicationScore;
    session.technicalScore = technicalScore;
    session.problemSolvingScore = problemSolvingScore;
    session.deliveryClarityScore = deliveryClarityScore;
    session.strengths = summary.strengths;
    session.weaknesses = summary.weaknesses;
    session.communicationFeedback = summary.communicationFeedback;
    session.technicalAssessment = summary.technicalAssessment;
    session.recommendedTopics = summary.recommendedTopics;
    session.summaryNote = summary.summaryNote;
    session.aiModel = summary.aiModel || session.aiModel;
    await session.save();

    await CandidateProfile.findOneAndUpdate(
      { userId: req.user._id },
      { 'moduleProgress.aiInterview': 'completed' },
      { upsert: true }
    );

    return res.json({
      success: true,
      session,
      transcript: questions.map((q) => ({
        question: q,
        response: resMap.get(String(q._id)) || null,
      })),
    });
  } catch (error) {
    return next(error);
  }
}

async function getSessionHistory(req, res, next) {
  try {
    const sessions = await InterviewSession.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20);
    return res.json({ success: true, sessions });
  } catch (error) {
    return next(error);
  }
}

async function getSessionDetail(req, res, next) {
  try {
    const session = await InterviewSession.findOne({ _id: req.params.sessionId, userId: req.user._id });
    if (!session) {
      return res.status(404).json({ success: false, code: 'SESSION_NOT_FOUND', message: 'Interview session not found.' });
    }
    const questions = await InterviewQuestion.find({ sessionId: session._id }).sort({ orderIndex: 1 });
    const responses = await InterviewResponse.find({ sessionId: session._id });
    const resMap = new Map(responses.map((r) => [String(r.questionId), r]));

    return res.json({
      success: true,
      session,
      transcript: questions.map((q) => ({
        question: q,
        response: resMap.get(String(q._id)) || null,
      })),
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  startSession,
  submitAnswer,
  finishSession,
  getSessionHistory,
  getSessionDetail,
};
