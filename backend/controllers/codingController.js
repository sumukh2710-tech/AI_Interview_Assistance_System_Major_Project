const CodingProblem = require('../models/CodingProblem');
const CodingSubmission = require('../models/CodingSubmission');
const CandidateProfile = require('../models/CandidateProfile');
const { runInSandbox, evaluateAgainstTestCases } = require('../services/codeExecutionService');

async function listProblems(req, res, next) {
  try {
    const filter = { isActive: true };
    if (req.query.difficulty && req.query.difficulty !== 'All') {
      filter.difficulty = req.query.difficulty;
    }
    if (req.query.topic && req.query.topic !== 'All') {
      filter.topic = req.query.topic;
    }

    const problems = await CodingProblem.find(filter)
      .select('-hiddenTestCases')
      .sort({ difficulty: 1, problemCode: 1 });

    // Attach best user submission status per problem
    const userSubs = await CodingSubmission.find({
      userId: req.user._id,
      mode: 'submit',
    }).select('problemId status score createdAt');

    const bestByProblem = new Map();
    for (const sub of userSubs) {
      const key = String(sub.problemId);
      const prev = bestByProblem.get(key);
      if (!prev || sub.score > prev.score) {
        bestByProblem.set(key, { status: sub.status, score: sub.score });
      }
    }

    const enriched = problems.map((p) => ({
      ...p.toObject(),
      userBest: bestByProblem.get(String(p._id)) || null,
    }));

    return res.json({ success: true, problems: enriched });
  } catch (error) {
    return next(error);
  }
}

async function getProblemById(req, res, next) {
  try {
    const problem = await CodingProblem.findOne({ _id: req.params.id, isActive: true }).select(
      '-hiddenTestCases'
    );
    if (!problem) {
      return res.status(404).json({
        success: false,
        code: 'PROBLEM_NOT_FOUND',
        message: 'Coding problem not found.',
      });
    }
    return res.json({ success: true, problem });
  } catch (error) {
    return next(error);
  }
}

async function runCode(req, res, next) {
  try {
    const { problemId, language, sourceCode, customInput } = req.body;
    if (!language || !sourceCode) {
      return res.status(400).json({
        success: false,
        code: 'VALIDATION_ERROR',
        message: 'Language and source code are required.',
      });
    }

    if (customInput !== undefined && String(customInput).length > 0) {
      const exec = await runInSandbox({
        language,
        sourceCode,
        stdin: String(customInput),
      });
      return res.json({
        success: true,
        mode: 'custom',
        ...exec,
      });
    }

    const problem = await CodingProblem.findById(problemId);
    if (!problem) {
      return res.status(404).json({
        success: false,
        code: 'PROBLEM_NOT_FOUND',
        message: 'Coding problem not found.',
      });
    }

    const evalResult = await evaluateAgainstTestCases({
      language,
      sourceCode,
      testCases: (problem.sampleTestCases || []).map((tc) => ({ ...tc.toObject(), isHidden: false })),
    });

    await CodingSubmission.create({
      userId: req.user._id,
      problemId: problem._id,
      language,
      sourceCode,
      mode: 'run',
      ...evalResult,
    });

    return res.json({
      success: true,
      mode: 'run',
      ...evalResult,
    });
  } catch (error) {
    return next(error);
  }
}

async function submitCode(req, res, next) {
  try {
    const { problemId, language, sourceCode } = req.body;
    if (!problemId || !language || !sourceCode) {
      return res.status(400).json({
        success: false,
        code: 'VALIDATION_ERROR',
        message: 'Problem ID, language, and source code are required.',
      });
    }

    const problem = await CodingProblem.findById(problemId);
    if (!problem) {
      return res.status(404).json({
        success: false,
        code: 'PROBLEM_NOT_FOUND',
        message: 'Coding problem not found.',
      });
    }

    const allTestCases = [
      ...(problem.sampleTestCases || []).map((tc) => ({ ...tc.toObject(), isHidden: false })),
      ...(problem.hiddenTestCases || []).map((tc) => ({ ...tc.toObject(), isHidden: true })),
    ];

    const evalResult = await evaluateAgainstTestCases({
      language,
      sourceCode,
      testCases: allTestCases,
    });

    const submission = await CodingSubmission.create({
      userId: req.user._id,
      problemId: problem._id,
      language,
      sourceCode,
      mode: 'submit',
      ...evalResult,
    });

    await CandidateProfile.findOneAndUpdate(
      { userId: req.user._id },
      { 'moduleProgress.codingRound': 'completed' },
      { upsert: true }
    );

    return res.status(201).json({
      success: true,
      submission,
    });
  } catch (error) {
    return next(error);
  }
}

async function getMySubmissions(req, res, next) {
  try {
    const submissions = await CodingSubmission.find({
      userId: req.user._id,
      mode: 'submit',
    })
      .sort({ createdAt: -1 })
      .limit(30)
      .populate('problemId', 'title difficulty topic problemCode');

    return res.json({ success: true, submissions });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listProblems,
  getProblemById,
  runCode,
  submitCode,
  getMySubmissions,
};
