import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { Play, CheckCircle2, RotateCcw, ArrowRight, Terminal, ListChecks, AlertCircle } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const LANG_OPTIONS = [
  { value: 'python', label: 'Python' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'java', label: 'Java' },
  { value: 'cpp', label: 'C++' },
  { value: 'c', label: 'C' },
];

export default function CodingRoundPage() {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();

  const [problems, setProblems] = useState([]);
  const [activeProblem, setActiveProblem] = useState(null);
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState('');
  const [customInput, setCustomInput] = useState('');
  const [activeTab, setActiveTab] = useState('output'); // output | testcases | custom
  const [execResult, setExecResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/coding/problems')
      .then((res) => {
        const list = res.data.problems || [];
        setProblems(list);
        if (list.length) {
          setActiveProblem(list[0]);
          setCode(list[0].starterCode?.python || '');
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleSelectProblem = (p) => {
    setActiveProblem(p);
    setCode(p.starterCode?.[language] || '');
    setExecResult(null);
    setError('');
  };

  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    if (activeProblem) {
      setCode(activeProblem.starterCode?.[newLang] || '');
    }
  };

  const handleReset = () => {
    if (activeProblem) {
      setCode(activeProblem.starterCode?.[language] || '');
      setExecResult(null);
    }
  };

  const handleRun = async () => {
    if (!activeProblem) return;
    setRunning(true);
    setError('');
    setActiveTab('output');
    try {
      const { data } = await api.post('/coding/run', {
        problemId: activeProblem._id,
        language,
        sourceCode: code,
        customInput: activeTab === 'custom' ? customInput : '',
      });
      setExecResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!activeProblem) return;
    setSubmitting(true);
    setError('');
    setActiveTab('testcases');
    try {
      const { data } = await api.post('/coding/submit', {
        problemId: activeProblem._id,
        language,
        sourceCode: code,
      });
      setExecResult(data.submission);
      await refreshProfile();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="lavender-page">
      <div className="container">
        <div className="breadcrumb-bar">
          <Link to="/">← Back to Home</Link>
          <span>▸</span>
          <Link to="/resume-analyzer">Resume Analyzer</Link>
          <span>▸</span>
          <Link to="/aptitude-test">Aptitude Test</Link>
          <span>▸</span>
          <span className="current">Technical Coding Round</span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
          <h1 className="page-title" style={{ marginBottom: 0 }}>Technical Coding Round</h1>
          {problems.length > 0 && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {problems.map((p) => (
                <button
                  key={p._id}
                  type="button"
                  onClick={() => handleSelectProblem(p)}
                  className={`btn ${activeProblem?._id === p._id ? 'btn-purple-sm' : 'btn-outline'}`}
                  style={{ padding: '7px 14px', fontSize: '0.8rem' }}
                >
                  {p.problemCode} • {p.difficulty}
                </button>
              ))}
            </div>
          )}
        </div>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={16} /> <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="glass-card" style={{ padding: 40, textAlign: 'center' }}>
            Loading coding problems from MongoDB...
          </div>
        ) : !activeProblem ? (
          <div className="glass-card" style={{ padding: 40, textAlign: 'center' }}>
            No coding problems found in the database. Run <code>npm run seed</code> in <code>backend/</code> or add problems via the Admin Dashboard.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 0.92fr) minmax(0, 1.35fr)', gap: 20, alignItems: 'stretch' }}>
            {/* Left Problem Statement Panel (matches reference screenshot!) */}
            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#585f8c' }}>Problem Statement</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <span className="chip">{activeProblem.topic}</span>
                    <span className={`chip ${activeProblem.difficulty === 'Beginner' ? 'chip-green' : activeProblem.difficulty === 'Intermediate' ? 'chip-amber' : 'chip-red'}`}>
                      {activeProblem.difficulty}
                    </span>
                  </div>
                </div>
                <h2 style={{ fontSize: '1.22rem', fontWeight: 800, color: '#191c4b', marginBottom: 8 }}>
                  {activeProblem.title}
                </h2>
                <p style={{ fontSize: '0.9rem', color: '#3b4270', lineHeight: 1.55 }}>
                  {activeProblem.description}
                </p>
              </div>

              {activeProblem.functionSignature && (
                <div style={{ background: 'rgba(111,91,247,0.08)', borderRadius: 10, padding: '8px 12px', fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: '#3730a3' }}>
                  {activeProblem.functionSignature}
                </div>
              )}

              {(activeProblem.sampleTestCases || []).map((tc, i) => (
                <div key={i} style={{ background: 'rgba(255,255,255,0.72)', borderRadius: 12, padding: 12, border: '1px solid rgba(111,91,247,0.16)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.84rem', marginBottom: 6 }}>Example {i + 1}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: '#1e293b', marginBottom: 4 }}>
                    <strong>Input:</strong> {tc.input.replace(/\n/g, ' | ')}
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: '#059669', marginBottom: tc.explanation ? 4 : 0 }}>
                    <strong>Output:</strong> {tc.expectedOutput}
                  </div>
                  {tc.explanation && (
                    <div style={{ fontSize: '0.8rem', color: '#585f8c' }}>
                      <strong>Explanation:</strong> {tc.explanation}
                    </div>
                  )}
                </div>
              ))}

              {activeProblem.constraints?.length > 0 && (
                <div style={{ background: 'rgba(255,255,255,0.65)', borderRadius: 12, padding: 12, border: '1px solid rgba(111,91,247,0.14)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.84rem', marginBottom: 6 }}>Constraints</div>
                  <ul style={{ paddingLeft: 18, fontSize: '0.82rem', color: '#474e7a', lineHeight: 1.5 }}>
                    {activeProblem.constraints.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}

              <button
                type="button"
                onClick={() => navigate('/ai-interview')}
                className="btn btn-purple"
                style={{ marginTop: 'auto', width: '100%' }}
              >
                Proceed to AI Interview <ArrowRight size={16} />
              </button>
            </div>

            {/* Right Dark Code Editor Card (matches reference screenshot!) */}
            <div className="dark-glass-card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              {/* IDE Top Bar */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)', flexWrap: 'wrap', gap: 10 }}>
                <span style={{ fontWeight: 700, fontSize: '0.96rem', color: '#fff' }}>Code Editor</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <select
                    value={language}
                    onChange={(e) => handleLanguageChange(e.target.value)}
                    style={{
                      background: 'rgba(255,255,255,0.1)',
                      color: '#fff',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: 8,
                      padding: '6px 10px',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                    }}
                  >
                    {LANG_OPTIONS.map((l) => (
                      <option key={l.value} value={l.value} style={{ color: '#111' }}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                  <button type="button" onClick={handleReset} className="btn btn-glass" style={{ padding: '6px 11px', fontSize: '0.78rem' }} title="Reset Code">
                    <RotateCcw size={14} />
                  </button>
                </div>
              </div>

              {/* Action Toolbar */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.08)', gap: 10 }}>
                <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                  Executed securely in isolated remote sandbox (Wandbox / Judge0)
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" onClick={handleRun} disabled={running || submitting} className="btn btn-cyan" style={{ padding: '7px 16px', fontSize: '0.82rem' }}>
                    <Play size={14} /> {running ? 'Running...' : 'Run Code'}
                  </button>
                  <button type="button" onClick={handleSubmit} disabled={running || submitting} className="btn btn-green" style={{ padding: '7px 16px', fontSize: '0.82rem' }}>
                    <CheckCircle2 size={14} /> {submitting ? 'Submitting...' : 'Submit Code'}
                  </button>
                </div>
              </div>

              {/* Monaco Editor */}
              <div style={{ height: 340, width: '100%' }}>
                <Editor
                  height="100%"
                  language={language === 'cpp' ? 'cpp' : language}
                  theme="vs-dark"
                  value={code}
                  onChange={(val) => setCode(val || '')}
                  options={{
                    fontSize: 13.5,
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    padding: { top: 12 },
                  }}
                />
              </div>

              {/* Output / Testcases Drawer */}
              <div style={{ borderTop: '1px solid rgba(255,255,255,0.12)', background: 'rgba(12, 15, 38, 0.92)', padding: 14, flex: 1 }}>
                <div style={{ display: 'flex', gap: 16, marginBottom: 12, borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: 8 }}>
                  {[
                    { id: 'output', label: 'Output', icon: <Terminal size={14} /> },
                    { id: 'testcases', label: 'Testcases', icon: <ListChecks size={14} /> },
                    { id: 'custom', label: 'Custom Input', icon: <Play size={14} /> },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: activeTab === tab.id ? '#5ee7ff' : '#94a3b8',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      {tab.icon} {tab.label}
                    </button>
                  ))}
                </div>

                {activeTab === 'custom' && (
                  <textarea
                    rows={4}
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    placeholder="Enter custom stdin here and click Run Code..."
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      color: '#f1f5f9',
                      border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: 8,
                      padding: 10,
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.82rem',
                    }}
                  />
                )}

                {activeTab !== 'custom' && !execResult && (
                  <div style={{ fontSize: '0.84rem', color: '#94a3b8' }}>
                    Click <strong>Run Code</strong> to test against sample cases or <strong>Submit Code</strong> to evaluate hidden test cases.
                  </div>
                )}

                {activeTab !== 'custom' && execResult && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.84rem' }}>
                    <div
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: execResult.status === 'accepted' ? 'rgba(16,185,129,0.18)' : 'rgba(239,68,68,0.18)',
                        color: execResult.status === 'accepted' ? '#6ee7b7' : '#fca5a5',
                        fontWeight: 700,
                      }}
                    >
                      {execResult.status === 'accepted'
                        ? `✓ Accepted — ${execResult.passedCount}/${execResult.totalCount} test cases passed (Score: ${execResult.score}%)`
                        : execResult.mode === 'custom'
                        ? 'Custom execution finished'
                        : `Status: ${execResult.status} — ${execResult.passedCount ?? 0}/${execResult.totalCount ?? 0} passed`}
                      {execResult.executionTimeMs ? ` • ${execResult.executionTimeMs}ms` : ''}
                    </div>

                    {execResult.stdout && (
                      <pre style={{ background: 'rgba(255,255,255,0.05)', padding: 10, borderRadius: 8, color: '#e2e8f0', fontFamily: 'var(--font-mono)', fontSize: '0.8rem', overflowX: 'auto' }}>
                        {execResult.stdout}
                      </pre>
                    )}

                    {execResult.stderr && (
                      <pre style={{ background: 'rgba(239,68,68,0.12)', padding: 10, borderRadius: 8, color: '#fecaca', fontFamily: 'var(--font-mono)', fontSize: '0.8rem', overflowX: 'auto' }}>
                        {execResult.stderr}
                      </pre>
                    )}

                    {activeTab === 'testcases' && execResult.testCaseResults?.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {execResult.testCaseResults.map((tc) => (
                          <div key={tc.index} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 10px', borderRadius: 8, background: 'rgba(255,255,255,0.05)' }}>
                            <span>Test Case #{tc.index} {tc.isHidden ? '(Hidden)' : ''}</span>
                            <span style={{ color: tc.passed ? '#34d399' : '#f87171', fontWeight: 700 }}>
                              {tc.passed ? 'Passed' : 'Failed'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
