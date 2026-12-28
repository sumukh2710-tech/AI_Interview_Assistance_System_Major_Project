const { GoogleGenerativeAI } = require('@google/generative-ai');
const { config } = require('../config/env');

let genAIInstance = null;

function getClient() {
  if (!config.gemini.apiKey) {
    const err = new Error(
      'Google Gemini API key is not configured. Set GEMINI_API_KEY in backend/.env and restart the server.'
    );
    err.statusCode = 503;
    err.code = 'GEMINI_NOT_CONFIGURED';
    throw err;
  }
  if (!genAIInstance) {
    genAIInstance = new GoogleGenerativeAI(config.gemini.apiKey);
  }
  return genAIInstance;
}

function clampScore(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function extractJson(text) {
  const cleaned = String(text || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch (_err) {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    const aStart = cleaned.indexOf('[');
    const aEnd = cleaned.lastIndexOf(']');
    if (aStart !== -1 && aEnd > aStart) {
      return JSON.parse(cleaned.slice(aStart, aEnd + 1));
    }
    throw new Error('AI returned malformed JSON.');
  }
}

async function generateStructuredJSON(prompt, { temperature = 0.3 } = {}) {
  const client = getClient();
  const candidateModels = [
    config.gemini.model,
    'gemini-flash-lite-latest',
    'gemini-3.1-flash-lite',
    'gemini-3.5-flash-lite',
  ].filter((v, idx, arr) => v && arr.indexOf(v) === idx);

  const perAttemptMs = Math.min(config.gemini.timeoutMs || 25000, 22000);
  let lastError = null;

  for (let i = 0; i < candidateModels.length; i += 1) {
    const modelName = candidateModels[i];
    const model = client.getGenerativeModel({
      model: modelName,
      generationConfig: {
        temperature,
        responseMimeType: 'application/json',
      },
    });

    let timeoutHandle;
    try {
      const timeoutPromise = new Promise((_, reject) => {
        timeoutHandle = setTimeout(() => {
          reject(new Error(`Gemini (${modelName}) timed out after ${perAttemptMs}ms`));
        }, perAttemptMs);
      });

      const result = await Promise.race([model.generateContent(prompt), timeoutPromise]);
      clearTimeout(timeoutHandle);
      const rawText = result?.response?.text?.() || '';
      if (!rawText) {
        throw new Error(`Gemini (${modelName}) returned an empty response.`);
      }
      return {
        data: extractJson(rawText),
        model: modelName,
      };
    } catch (error) {
      clearTimeout(timeoutHandle);
      lastError = error;
      if (i < candidateModels.length - 1) {
        await new Promise((r) => setTimeout(r, 350));
      }
    }
  }

  const err = new Error(
    `AI service failed after trying ${candidateModels.length} model(s): ${lastError?.message || 'Unknown error'}`
  );
  err.statusCode = 502;
  err.code = 'GEMINI_API_ERROR';
  throw err;
}

async function analyzeResumeWithAI({ resumeText, targetRole }) {
  const trimmedText = String(resumeText || '').slice(0, 18000);
  const prompt = `You are a strict, accurate technical recruiter and ATS resume analyzer.
Analyze the ACTUAL resume text below against the target job role: "${targetRole}".

Return ONLY valid JSON with this exact schema (all scores are integers 0-100):
{
  "overallScore": 0,
  "atsScore": 0,
  "skillMatchPercent": 0,
  "scoreBreakdown": {
    "skillsRelevance": 0,
    "educationalInfo": 0,
    "projectQuality": 0,
    "experience": 0,
    "certifications": 0,
    "formattingReadability": 0,
    "keywordRelevance": 0
  },
  "parsedProfile": {
    "name": "",
    "email": "",
    "phone": "",
    "education": [""],
    "technicalSkills": [""],
    "softSkills": [""],
    "projects": [{ "title": "", "description": "" }],
    "internships": [""],
    "workExperience": [""],
    "certifications": [""],
    "achievements": [""]
  },
  "extractedSkills": [""],
  "missingSkills": [""],
  "weakSections": [""],
  "suggestions": [""],
  "recommendedRoles": [""],
  "recommendedSkillsToLearn": [""],
  "roleFitSummary": ""
}

Rules:
- Base every field strictly on the resume text provided. Do NOT invent fake experience or certifications.
- Be honest and constructive in scoring.
- Provide 4 to 6 concise, actionable suggestions.
- Provide 4 to 6 missing skills relevant to "${targetRole}".

RESUME TEXT:
"""
${trimmedText}
"""`;

  const { data, model } = await generateStructuredJSON(prompt, { temperature: 0.2 });

  return {
    aiModel: model,
    overallScore: clampScore(data.overallScore),
    atsScore: clampScore(data.atsScore),
    skillMatchPercent: clampScore(data.skillMatchPercent),
    scoreBreakdown: {
      skillsRelevance: clampScore(data.scoreBreakdown?.skillsRelevance),
      educationalInfo: clampScore(data.scoreBreakdown?.educationalInfo),
      projectQuality: clampScore(data.scoreBreakdown?.projectQuality),
      experience: clampScore(data.scoreBreakdown?.experience),
      certifications: clampScore(data.scoreBreakdown?.certifications),
      formattingReadability: clampScore(data.scoreBreakdown?.formattingReadability),
      keywordRelevance: clampScore(data.scoreBreakdown?.keywordRelevance),
    },
    parsedProfile: {
      name: String(data.parsedProfile?.name || ''),
      email: String(data.parsedProfile?.email || ''),
      phone: String(data.parsedProfile?.phone || ''),
      education: Array.isArray(data.parsedProfile?.education) ? data.parsedProfile.education.filter(Boolean) : [],
      technicalSkills: Array.isArray(data.parsedProfile?.technicalSkills) ? data.parsedProfile.technicalSkills.filter(Boolean) : [],
      softSkills: Array.isArray(data.parsedProfile?.softSkills) ? data.parsedProfile.softSkills.filter(Boolean) : [],
      projects: Array.isArray(data.parsedProfile?.projects)
        ? data.parsedProfile.projects.map((p) => ({
            title: String(p?.title || ''),
            description: String(p?.description || ''),
          }))
        : [],
      internships: Array.isArray(data.parsedProfile?.internships) ? data.parsedProfile.internships.filter(Boolean) : [],
      workExperience: Array.isArray(data.parsedProfile?.workExperience) ? data.parsedProfile.workExperience.filter(Boolean) : [],
      certifications: Array.isArray(data.parsedProfile?.certifications) ? data.parsedProfile.certifications.filter(Boolean) : [],
      achievements: Array.isArray(data.parsedProfile?.achievements) ? data.parsedProfile.achievements.filter(Boolean) : [],
    },
    extractedSkills: Array.isArray(data.extractedSkills) ? data.extractedSkills.filter(Boolean) : [],
    missingSkills: Array.isArray(data.missingSkills) ? data.missingSkills.filter(Boolean) : [],
    weakSections: Array.isArray(data.weakSections) ? data.weakSections.filter(Boolean) : [],
    suggestions: Array.isArray(data.suggestions) ? data.suggestions.filter(Boolean) : [],
    recommendedRoles: Array.isArray(data.recommendedRoles) ? data.recommendedRoles.filter(Boolean) : [],
    recommendedSkillsToLearn: Array.isArray(data.recommendedSkillsToLearn)
      ? data.recommendedSkillsToLearn.filter(Boolean)
      : [],
    roleFitSummary: String(data.roleFitSummary || ''),
  };
}

async function generateInterviewQuestionWithAI({
  targetRole,
  technicalDomain,
  experienceLevel,
  category,
  resumeSummary,
  extractedSkills,
  previousQA,
  questionIndex,
  maxQuestions,
  customInstructions,
}) {
  const historyText = (previousQA || [])
    .map((item, idx) => `Q${idx + 1}: ${item.question}\nA${idx + 1}: ${item.answer}`)
    .join('\n\n');

  const prompt = `You are a professional, encouraging AI interviewer conducting a "${category}".
Candidate target role: ${targetRole}
Technical domain: ${technicalDomain}
Experience level: ${experienceLevel}
Question number: ${questionIndex} of ${maxQuestions}
Extracted resume skills: ${(extractedSkills || []).join(', ') || 'Not provided'}
Resume context: ${resumeSummary || 'No resume uploaded yet.'}
${customInstructions ? `Additional guidelines: ${customInstructions}` : ''}

Previous conversation:
${historyText || '(This is the opening question.)'}

Generate the NEXT single interview question tailored to the candidate's resume, skills, role, and previous answer.
Return ONLY valid JSON:
{
  "questionText": "One clear, realistic spoken interview question (1-2 sentences max).",
  "category": "Technical | Behavioral | HR | System Design | Problem Solving",
  "focusSkill": "short skill name",
  "difficulty": "Beginner | Intermediate | Advanced"
}`;

  const { data, model } = await generateStructuredJSON(prompt, { temperature: 0.65 });
  return {
    aiModel: model,
    questionText: String(data.questionText || '').trim(),
    category: String(data.category || category),
    focusSkill: String(data.focusSkill || technicalDomain),
    difficulty: String(data.difficulty || 'Intermediate'),
  };
}

async function evaluateInterviewAnswerWithAI({
  questionText,
  answerText,
  targetRole,
  category,
  speakingWpm,
}) {
  const prompt = `You are an expert technical and HR interview evaluator.
Evaluate the candidate's answer objectively based only on observable text quality and communication structure.
Do NOT claim to know the candidate's hidden emotional state or psychological confidence.

Interview category: ${category}
Target role: ${targetRole}
Question: ${questionText}
Candidate Answer: ${answerText}
Measured Speaking Pace: ${speakingWpm ? `${speakingWpm} WPM` : 'typed / not measured'}

Return ONLY valid JSON with integer scores from 0 to 100:
{
  "score": 0,
  "relevance": 0,
  "technicalAccuracy": 0,
  "completeness": 0,
  "communicationClarity": 0,
  "grammar": 0,
  "problemSolving": 0,
  "deliveryIndicators": 0,
  "feedback": "2-3 sentence constructive feedback.",
  "betterAnswer": "A concise model answer demonstrating strong structure.",
  "strengths": ["point 1", "point 2"],
  "improvements": ["point 1", "point 2"]
}`;

  const { data, model } = await generateStructuredJSON(prompt, { temperature: 0.25 });
  return {
    aiModel: model,
    score: clampScore(data.score),
    relevance: clampScore(data.relevance),
    technicalAccuracy: clampScore(data.technicalAccuracy),
    completeness: clampScore(data.completeness),
    communicationClarity: clampScore(data.communicationClarity),
    grammar: clampScore(data.grammar),
    problemSolving: clampScore(data.problemSolving),
    deliveryIndicators: clampScore(data.deliveryIndicators),
    feedback: String(data.feedback || ''),
    betterAnswer: String(data.betterAnswer || ''),
    strengths: Array.isArray(data.strengths) ? data.strengths.filter(Boolean) : [],
    improvements: Array.isArray(data.improvements) ? data.improvements.filter(Boolean) : [],
  };
}

async function generateInterviewSummaryWithAI({ targetRole, category, qaEvaluations }) {
  const prompt = `You are summarizing a completed "${category}" for the target role "${targetRole}".
Here are the question-by-question answers and scores:
${JSON.stringify(qaEvaluations, null, 2)}

Return ONLY valid JSON:
{
  "strengths": ["3-4 concrete strengths"],
  "weaknesses": ["2-4 concrete areas to improve"],
  "communicationFeedback": "2-3 sentences on clarity and structure.",
  "technicalAssessment": "2-3 sentences on technical depth.",
  "recommendedTopics": ["3-5 specific study topics"],
  "summaryNote": "Encouraging overall 2-sentence takeaway."
}`;

  const { data, model } = await generateStructuredJSON(prompt, { temperature: 0.3 });
  return {
    aiModel: model,
    strengths: Array.isArray(data.strengths) ? data.strengths.filter(Boolean) : [],
    weaknesses: Array.isArray(data.weaknesses) ? data.weaknesses.filter(Boolean) : [],
    communicationFeedback: String(data.communicationFeedback || ''),
    technicalAssessment: String(data.technicalAssessment || ''),
    recommendedTopics: Array.isArray(data.recommendedTopics) ? data.recommendedTopics.filter(Boolean) : [],
    summaryNote: String(data.summaryNote || ''),
  };
}

async function generateAptitudeExplanationWithAI({ questionText, options, correctAnswer, topic }) {
  const prompt = `Explain clearly in 2-4 sentences why "${correctAnswer}" is the correct answer to this ${topic} aptitude question.
Question: ${questionText}
Options: ${options.join(' | ')}

Return ONLY valid JSON:
{
  "explanation": "Step-by-step concise explanation."
}`;

  const { data } = await generateStructuredJSON(prompt, { temperature: 0.2 });
  return String(data.explanation || '');
}

async function generateReportRecommendationsWithAI({ scores, targetRole, weakTopics, missingSkills }) {
  const prompt = `Generate a personalized interview readiness improvement plan grounded strictly in the candidate's real scores below.
Target Role: ${targetRole || 'Software Developer'}
Module Scores (null means pending/not completed yet): ${JSON.stringify(scores)}
Weak Aptitude Topics: ${(weakTopics || []).join(', ') || 'None identified'}
Missing Resume Skills: ${(missingSkills || []).join(', ') || 'None identified'}

Return ONLY valid JSON:
{
  "aiSummary": "2-3 sentence honest readiness summary.",
  "strengths": ["2-4 real strengths"],
  "weaknesses": ["2-4 real weaknesses"],
  "recommendations": ["4-6 specific, prioritized action items"]
}`;

  const { data, model } = await generateStructuredJSON(prompt, { temperature: 0.3 });
  return {
    aiModel: model,
    aiSummary: String(data.aiSummary || ''),
    strengths: Array.isArray(data.strengths) ? data.strengths.filter(Boolean) : [],
    weaknesses: Array.isArray(data.weaknesses) ? data.weaknesses.filter(Boolean) : [],
    recommendations: Array.isArray(data.recommendations) ? data.recommendations.filter(Boolean) : [],
  };
}

module.exports = {
  analyzeResumeWithAI,
  generateInterviewQuestionWithAI,
  evaluateInterviewAnswerWithAI,
  generateInterviewSummaryWithAI,
  generateAptitudeExplanationWithAI,
  generateReportRecommendationsWithAI,
};
