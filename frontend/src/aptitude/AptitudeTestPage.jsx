import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock, Flag, CheckCircle2, ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const ALL_CATEGORIES = ['Quantitative Aptitude', 'Logical Reasoning', 'Verbal Ability'];
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function formatTime(secs) {
  const s = Math.max(0, secs);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export default function AptitudeTestPage() {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();

  const [phase, setPhase] = useState('setup'); // setup | active | result
  const [meta, setMeta] = useState(null);
  const [difficulty, setDifficulty] = useState('Mixed');
  const [selectedCategories, setSelectedCategories] = useState(ALL_CATEGORIES);
  const [questionCount, setQuestionCount] = useState(10);
  const [durationMinutes, setDurationMinutes] = useState(15);

  const [attemptId, setAttemptId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // questionId -> { selectedIndex, markedForReview }
  const [timeLeft, setTimeLeft] = useState(0);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [explanations, setExplanations] = useState({});

  const submittedRef = useRef(false);

  useEffect(() => {
    api.get('/aptitude/meta').then((res) => setMeta(res.data)).catch(() => {});
    api.get('/aptitude/attempts/history').then((res) => setHistory(res.data.attempts || [])).catch(() => {});
  }, []);

  const handleSubmit = useCallback(
    async (expired = false) => {
      if (!attemptId || submittedRef.current) return;
      submittedRef.current = true;
      setLoading(true);
      setError('');
      try {
        const formatted = questions.map((q) => ({
          questionId: q._id,
          selectedIndex: answers[q._id]?.selectedIndex ?? null,
          markedForReview: Boolean(answers[q._id]?.markedForReview),
        }));
        const { data } = await api.post(`/aptitude/attempts/${attemptId}/submit`, {
          answers: formatted,
          expired,
        });
        setResult(data.attempt);
        setPhase('result');
        await refreshProfile();
      } catch (err) {
        submittedRef.current = false;
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [attemptId, questions, answers, refreshProfile]
  );

  useEffect(() => {
    if (phase !== 'active') return;
    if (timeLeft <= 0) {
      handleSubmit(true);
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, timeLeft, handleSubmit]);

  const toggleCategory = (cat) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? (prev.length > 1 ? prev.filter((c) => c !== cat) : prev) : [...prev, cat]
    );
  };

  const handleStart = async () => {
    setLoading(true);
    setError('');
    submittedRef.current = false;
    try {
      const { data } = await api.post('/aptitude/attempts/start', {
        difficulty,
        categories: selectedCategories,
        questionCount,
        durationMinutes,
      });
      setAttemptId(data.attemptId);
      setQuestions(data.questions || []);
      setAnswers({});
      setCurrentIndex(0);
      setTimeLeft(data.durationSeconds || durationMinutes * 60);
      setPhase('active');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const selectOption = (qId, idx) => {
    setAnswers((prev) => ({
      ...prev,
      [qId]: { ...prev[qId], selectedIndex: idx },
    }));
  };

  const toggleReview = (qId) => {
    setAnswers((prev) => ({
      ...prev,
      [qId]: { ...prev[qId], markedForReview: !prev[qId]?.markedForReview },
    }));
  };

  const loadExplanation = async (qId) => {
    try {
      const { data } = await api.get(`/aptitude/questions/${qId}/explain`);
      setExplanations((prev) => ({ ...prev, [qId]: data.explanation }));
    } catch (err) {
      setExplanations((prev) => ({ ...prev, [qId]: err.message }));
    }
  };

  const currentQ = questions[currentIndex];
  const answeredCount = questions.filter(
    (q) => answers[q._id]?.selectedIndex !== undefined && answers[q._id]?.selectedIndex !== null
  ).length;

  return (
    <div className="lavender-page">
      <div className="container">
        <div className="breadcrumb-bar">
          <Link to="/">← Back to Home</Link>
          <span>▸</span>
          <Link to="/resume-analyzer">Resume Analyzer</Link>
          <span>▸</span>
          <span className="current">Aptitude Test</span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 18 }}>
          <div>
            <h1 className="page-title">Aptitude Test</h1>
            <p className="page-subtitle" style={{ marginBottom: 0 }}>
              Real-time Quantitative, Logical & Verbal questionnaires to sharpen your problem solving.
            </p>
          </div>
          {phase === 'active' && (
            <div
              className="glass-card"
              style={{
                padding: '10px 20px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontWeight: 800,
                fontSize: '1.25rem',
                color: timeLeft < 60 ? '#dc2626' : '#191c4b',
              }}
            >
              <Clock size={20} color={timeLeft < 60 ? '#dc2626' : '#6f5bf7'} />
              {formatTime(timeLeft)}
            </div>
          )}
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {/* SETUP PHASE */}
        {phase === 'setup' && (
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <div className="glass-card">
              <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 16 }}>Configure Your Test</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label className="field-label">Difficulty Level</label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {['Mixed', 'Beginner', 'Intermediate', 'Advanced'].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDifficulty(d)}
                        className={`btn ${difficulty === d ? 'btn-cyan' : 'btn-outline'}`}
                        style={{ padding: '8px 16px', fontSize: '0.84rem' }}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="field-label">Categories</label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {ALL_CATEGORIES.map((c) => {
                      const active = selectedCategories.includes(c);
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => toggleCategory(c)}
                          className={`btn ${active ? 'btn-purple-sm' : 'btn-outline'}`}
                          style={{ padding: '8px 14px', fontSize: '0.82rem' }}
                        >
                          {c}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid-2">
                  <div>
                    <label className="field-label">Question Count</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      className="field-input"
                      value={questionCount}
                      onChange={(e) => setQuestionCount(Number(e.target.value))}
                    />
                  </div>
                  <div>
                    <label className="field-label">Duration (Minutes)</label>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      className="field-input"
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    />
                  </div>
                </div>

                <button type="button" onClick={handleStart} className="btn btn-purple" disabled={loading}>
                  {loading ? 'Preparing randomized test...' : 'Start Aptitude Test'} <ArrowRight size={16} />
                </button>
              </div>
            </div>

            <div className="glass-card">
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 12 }}>Question Bank Summary</h2>
              <p style={{ fontSize: '0.88rem', color: '#525985', marginBottom: 14 }}>
                Total active questions in MongoDB: <strong>{meta?.totalQuestions ?? '—'}</strong>
              </p>
              {history.length > 0 && (
                <>
                  <h3 style={{ fontSize: '0.96rem', fontWeight: 700, marginBottom: 8 }}>Recent Attempts</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {history.slice(0, 5).map((h) => (
                      <div key={h._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.65)', fontSize: '0.84rem' }}>
                        <span>{h.difficulty} • {new Date(h.createdAt).toLocaleDateString()}</span>
                        <span className="chip chip-cyan">{h.normalizedScore}%</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* ACTIVE TEST PHASE (matches reference screenshot!) */}
        {phase === 'active' && currentQ && (
          <div style={{ display: 'grid', gridTemplateColumns: '250px minmax(0, 1fr)', gap: 22, alignItems: 'start' }}>
            {/* Left Question Navigator Sidebar */}
            <aside className="glass-card">
              <div style={{ fontWeight: 700, fontSize: '0.96rem', marginBottom: 8 }}>Question Navigator</div>
              <div style={{ height: 7, borderRadius: 999, background: 'rgba(111,91,247,0.16)', overflow: 'hidden', marginBottom: 6 }}>
                <div style={{ width: `${(answeredCount / questions.length) * 100}%`, height: '100%', background: 'linear-gradient(90deg, #14d2eb, #6f5bf7)' }} />
              </div>
              <div style={{ fontSize: '0.78rem', color: '#585f8c', marginBottom: 14 }}>
                {answeredCount}/{questions.length} answered
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 7, marginBottom: 16 }}>
                {questions.map((q, idx) => {
                  const ans = answers[q._id];
                  const isCurrent = idx === currentIndex;
                  const isAnswered = ans?.selectedIndex !== undefined && ans?.selectedIndex !== null;
                  const isMarked = Boolean(ans?.markedForReview);
                  return (
                    <button
                      key={q._id}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      style={{
                        height: 34,
                        borderRadius: 9,
                        border: isCurrent ? '2px solid #6f5bf7' : '1px solid rgba(111,91,247,0.22)',
                        background: isCurrent
                          ? 'linear-gradient(135deg, #6f5bf7, #8b5cf6)'
                          : isMarked
                          ? 'rgba(245,158,11,0.24)'
                          : isAnswered
                          ? 'rgba(20,210,235,0.24)'
                          : 'rgba(255,255,255,0.7)',
                        color: isCurrent ? '#fff' : '#191c4b',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                      }}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => toggleReview(currentQ._id)}
                className="btn btn-outline"
                style={{ width: '100%', fontSize: '0.82rem', padding: '8px 12px' }}
              >
                <Flag size={14} color={answers[currentQ._id]?.markedForReview ? '#d97706' : '#6f5bf7'} />
                {answers[currentQ._id]?.markedForReview ? 'Unmark Review' : 'Mark for Review'}
              </button>
            </aside>

            {/* Main Question Card */}
            <div className="glass-card" style={{ padding: '28px 32px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#646b94' }}>
                  Question {currentIndex + 1} of {questions.length}
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <span className="chip">{currentQ.category}</span>
                  <span className="chip chip-cyan">{currentQ.topic}</span>
                  <span className="chip chip-amber">{currentQ.difficulty}</span>
                </div>
              </div>

              <h2 style={{ fontSize: '1.38rem', fontWeight: 800, color: '#191c4b', lineHeight: 1.4, marginBottom: 22 }}>
                {currentQ.questionText}
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 28 }}>
                {currentQ.options.map((opt, idx) => {
                  const selected = answers[currentQ._id]?.selectedIndex === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => selectOption(currentQ._id, idx)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 14,
                        width: '100%',
                        padding: '15px 18px',
                        borderRadius: 14,
                        border: selected ? '2px solid #0ea5e9' : '1px solid rgba(111,91,247,0.2)',
                        background: selected
                          ? 'linear-gradient(90deg, rgba(20,210,235,0.22), rgba(14,165,233,0.12))'
                          : 'rgba(255,255,255,0.78)',
                        boxShadow: selected ? '0 0 20px rgba(20,210,235,0.28)' : 'none',
                        cursor: 'pointer',
                        textAlign: 'left',
                        fontSize: '0.98rem',
                        fontWeight: selected ? 700 : 500,
                        color: '#191c4b',
                        transition: 'all 0.16s ease',
                      }}
                    >
                      <span
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          background: selected ? '#0ea5e9' : 'rgba(111,91,247,0.12)',
                          color: selected ? '#fff' : '#4637b0',
                          fontWeight: 800,
                          fontSize: '0.84rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {selected ? <CheckCircle2 size={17} /> : LETTERS[idx]}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    disabled={currentIndex === 0}
                    onClick={() => setCurrentIndex((i) => i - 1)}
                    className="btn btn-outline"
                  >
                    <ArrowLeft size={16} /> Previous
                  </button>
                  <button
                    type="button"
                    disabled={currentIndex >= questions.length - 1}
                    onClick={() => setCurrentIndex((i) => i + 1)}
                    className="btn btn-cyan"
                  >
                    Next <ArrowRight size={16} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Submit test with ${answeredCount}/${questions.length} answered?`)) {
                      handleSubmit(false);
                    }
                  }}
                  className="btn btn-purple"
                  disabled={loading}
                >
                  Submit & continue to Technical Round
                </button>
              </div>
            </div>
          </div>
        )}

        {/* RESULT PHASE */}
        {phase === 'result' && result && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="grid-4">
              <div className="glass-card" style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: '#6f5bf7' }}>{result.normalizedScore}%</div>
                <div style={{ fontSize: '0.84rem', color: '#585f8c' }}>Total Score</div>
              </div>
              <div className="glass-card" style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: '#10b981' }}>{result.correctCount}</div>
                <div style={{ fontSize: '0.84rem', color: '#585f8c' }}>Correct Answers</div>
              </div>
              <div className="glass-card" style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: '#ef4444' }}>{result.incorrectCount}</div>
                <div style={{ fontSize: '0.84rem', color: '#585f8c' }}>Incorrect</div>
              </div>
              <div className="glass-card" style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: '#036580' }}>{result.unansweredCount}</div>
                <div style={{ fontSize: '0.84rem', color: '#585f8c' }}>Unanswered</div>
              </div>
            </div>

            <div className="grid-2">
              <div className="glass-card">
                <h3 style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: 12 }}>Topic-Wise Performance</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {(result.topicPerformance || []).map((t) => (
                    <div key={`${t.category}-${t.topic}`}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600, marginBottom: 4 }}>
                        <span>{t.topic} ({t.category})</span>
                        <span>{t.correct}/{t.total} ({t.accuracyPercent}%)</span>
                      </div>
                      <div style={{ height: 8, borderRadius: 999, background: 'rgba(111,91,247,0.14)', overflow: 'hidden' }}>
                        <div style={{ width: `${t.accuracyPercent}%`, height: '100%', background: t.accuracyPercent >= 60 ? '#10b981' : '#f59e0b' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-card">
                <h3 style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: 12 }}>Suggestions & Next Step</h3>
                <p style={{ fontSize: '0.86rem', color: '#525985', marginBottom: 10 }}>
                  Time taken: <strong>{formatTime(result.timeTakenSeconds)}</strong> • Accuracy: <strong>{result.accuracyPercent}%</strong>
                </p>
                <ul style={{ paddingLeft: 18, fontSize: '0.88rem', color: '#3b4270', lineHeight: 1.55, marginBottom: 18 }}>
                  {(result.suggestions || []).map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button type="button" onClick={() => navigate('/coding-round')} className="btn btn-purple">
                    Proceed to Coding Round <ArrowRight size={16} />
                  </button>
                  <button type="button" onClick={() => setPhase('setup')} className="btn btn-outline">
                    Take Another Test
                  </button>
                </div>
              </div>
            </div>

            <div className="glass-card">
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 12 }}>Answer Review & Explanations</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {questions.map((q, idx) => {
                  const evalAns = result.answers?.find((a) => String(a.questionId) === String(q._id));
                  return (
                    <div key={q._id} style={{ padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.68)', border: '1px solid rgba(111,91,247,0.16)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                        <strong style={{ fontSize: '0.9rem' }}>Q{idx + 1}. {q.questionText}</strong>
                        <span className={`chip ${evalAns?.isCorrect ? 'chip-green' : 'chip-red'}`}>
                          {evalAns?.isCorrect ? 'Correct' : 'Incorrect / Skipped'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: '#585f8c', marginTop: 4 }}>
                        Correct answer: <strong>{q.options[evalAns?.correctAnswerIndex]}</strong>
                      </div>
                      {explanations[q._id] ? (
                        <div style={{ fontSize: '0.82rem', color: '#3730a3', marginTop: 6, background: 'rgba(99,102,241,0.08)', padding: 8, borderRadius: 8 }}>
                          {explanations[q._id]}
                        </div>
                      ) : (
                        <button type="button" onClick={() => loadExplanation(q._id)} style={{ marginTop: 6, background: 'none', border: 'none', color: '#5846e6', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Sparkles size={13} /> Show AI Explanation
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
