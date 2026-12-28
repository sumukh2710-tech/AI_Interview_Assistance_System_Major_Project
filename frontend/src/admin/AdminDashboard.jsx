import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Users,
  BrainCircuit,
  Code2,
  Bot,
  FileText,
  Settings,
  Trash2,
  Plus,
  Save,
  Search,
  AlertCircle,
} from 'lucide-react';
import api from '../services/api';

const TABS = [
  { id: 'overview', label: 'Overview', icon: <ShieldCheck size={16} /> },
  { id: 'candidates', label: 'Candidates', icon: <Users size={16} /> },
  { id: 'aptitude', label: 'Aptitude Bank', icon: <BrainCircuit size={16} /> },
  { id: 'coding', label: 'Coding Bank', icon: <Code2 size={16} /> },
  { id: 'activity', label: 'Interviews & Resumes', icon: <Bot size={16} /> },
  { id: 'settings', label: 'Scoring Weights', icon: <Settings size={16} /> },
];

export default function AdminDashboard() {
  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [search, setSearch] = useState('');
  const [questions, setQuestions] = useState([]);
  const [problems, setProblems] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const [newQ, setNewQ] = useState({
    category: 'Quantitative Aptitude',
    topic: 'Percentage & Ratio',
    difficulty: 'Beginner',
    questionText: '',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
    correctAnswerIndex: 0,
    explanation: '',
  });

  const [newP, setNewP] = useState({
    problemCode: '',
    title: '',
    difficulty: 'Beginner',
    topic: 'Arrays',
    description: '',
    sampleInput: '',
    sampleOutput: '',
  });

  const loadTab = useCallback(async (targetTab) => {
    setError('');
    try {
      if (targetTab === 'overview') {
        const { data } = await api.get('/admin/overview');
        setOverview(data);
      } else if (targetTab === 'candidates') {
        const { data } = await api.get('/admin/candidates', { params: { search } });
        setCandidates(data.candidates || []);
      } else if (targetTab === 'aptitude') {
        const { data } = await api.get('/admin/aptitude/questions');
        setQuestions(data.questions || []);
      } else if (targetTab === 'coding') {
        const [pRes, sRes] = await Promise.all([
          api.get('/admin/coding/problems'),
          api.get('/admin/coding/submissions'),
        ]);
        setProblems(pRes.data.problems || []);
        setSubmissions(sRes.data.submissions || []);
      } else if (targetTab === 'activity') {
        const [iRes, rRes] = await Promise.all([
          api.get('/admin/interviews'),
          api.get('/admin/resumes'),
        ]);
        setInterviews(iRes.data.sessions || []);
        setResumes(rRes.data.analyses || []);
      } else if (targetTab === 'settings') {
        const { data } = await api.get('/admin/settings');
        setSettings(data.settings);
      }
    } catch (err) {
      setError(err.message);
    }
  }, [search]);

  useEffect(() => {
    loadTab(tab);
  }, [tab, loadTab]);

  const handleToggleCandidate = async (id) => {
    try {
      await api.patch(`/admin/candidates/${id}/toggle-status`);
      loadTab('candidates');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await api.post('/admin/aptitude/questions', {
        category: newQ.category,
        topic: newQ.topic,
        difficulty: newQ.difficulty,
        questionText: newQ.questionText,
        options: [newQ.optA, newQ.optB, newQ.optC, newQ.optD].filter(Boolean),
        correctAnswerIndex: Number(newQ.correctAnswerIndex),
        explanation: newQ.explanation,
      });
      setNewQ({ ...newQ, questionText: '', optA: '', optB: '', optC: '', optD: '', explanation: '' });
      setMsg('Aptitude question added to MongoDB.');
      loadTab('aptitude');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteQuestion = async (id) => {
    if (!window.confirm('Delete this aptitude question?')) return;
    try {
      await api.delete(`/admin/aptitude/questions/${id}`);
      loadTab('aptitude');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddProblem = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await api.post('/admin/coding/problems', {
        problemCode: newP.problemCode,
        title: newP.title,
        difficulty: newP.difficulty,
        topic: newP.topic,
        description: newP.description,
        sampleTestCases: [{ input: newP.sampleInput, expectedOutput: newP.sampleOutput }],
        hiddenTestCases: [],
      });
      setNewP({ problemCode: '', title: '', difficulty: 'Beginner', topic: 'Arrays', description: '', sampleInput: '', sampleOutput: '' });
      setMsg('Coding problem created.');
      loadTab('coding');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteProblem = async (id) => {
    if (!window.confirm('Delete this coding problem?')) return;
    try {
      await api.delete(`/admin/coding/problems/${id}`);
      loadTab('coding');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await api.put('/admin/settings', settings);
      setMsg('Platform scoring weights saved successfully.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="lavender-page">
      <div className="container">
        <div className="breadcrumb-bar">
          <Link to="/">← Back to Home</Link>
          <span>▸</span>
          <span className="current">Administrator Dashboard</span>
        </div>

        <h1 className="page-title">Administrator Control Center</h1>
        <p className="page-subtitle">
          Monitor candidates, manage aptitude and coding banks, review AI interviews, and configure readiness scoring weights.
        </p>

        {/* Tab Bar */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 22 }}>
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => { setTab(t.id); setMsg(''); }}
              className={`btn ${tab === t.id ? 'btn-purple' : 'btn-outline'}`}
              style={{ padding: '9px 18px', fontSize: '0.86rem' }}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {error && <div className="alert alert-error"><AlertCircle size={16} /> {error}</div>}
        {msg && <div className="alert alert-success">{msg}</div>}

        {/* OVERVIEW */}
        {tab === 'overview' && overview && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="grid-4">
              <div className="glass-card"><div style={{ fontSize: '0.8rem', color: '#646b94' }}>Registered Candidates</div><div style={{ fontSize: '2rem', fontWeight: 800 }}>{overview.stats.totalCandidates}</div></div>
              <div className="glass-card"><div style={{ fontSize: '0.8rem', color: '#646b94' }}>Completed Interviews</div><div style={{ fontSize: '2rem', fontWeight: 800, color: '#6f5bf7' }}>{overview.stats.completedInterviews}</div></div>
              <div className="glass-card"><div style={{ fontSize: '0.8rem', color: '#646b94' }}>Resume Analyses</div><div style={{ fontSize: '2rem', fontWeight: 800, color: '#036580' }}>{overview.stats.totalResumeAnalyses}</div></div>
              <div className="glass-card"><div style={{ fontSize: '0.8rem', color: '#646b94' }}>Avg Readiness Score</div><div style={{ fontSize: '2rem', fontWeight: 800, color: '#10b981' }}>{overview.stats.averageReadinessScore}%</div></div>
            </div>

            <div className="grid-3">
              <div className="glass-card"><div style={{ fontSize: '0.82rem', color: '#646b94' }}>Active Accounts</div><div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{overview.stats.activeUsers}</div></div>
              <div className="glass-card"><div style={{ fontSize: '0.82rem', color: '#646b94' }}>Aptitude Attempts</div><div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{overview.stats.totalAptitudeAttempts}</div></div>
              <div className="glass-card"><div style={{ fontSize: '0.82rem', color: '#646b94' }}>Coding Submissions</div><div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{overview.stats.totalCodingSubmissions}</div></div>
            </div>

            <div className="glass-card">
              <h3 style={{ fontWeight: 700, marginBottom: 12 }}>Recent Admin Activity</h3>
              {overview.recentActivities?.length ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {overview.recentActivities.map((a) => (
                    <div key={a._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.68)', fontSize: '0.84rem' }}>
                      <span><strong>{a.action}</strong> — {a.actorEmail}</span>
                      <span style={{ color: '#646b94' }}>{new Date(a.createdAt).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: '0.86rem', color: '#646b94' }}>No admin actions recorded yet.</p>
              )}
            </div>
          </div>
        )}

        {/* CANDIDATES */}
        {tab === 'candidates' && (
          <div className="glass-card">
            <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: 13, color: '#646b94' }} />
                <input
                  className="field-input"
                  style={{ paddingLeft: 36 }}
                  placeholder="Search candidates by name or email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <button type="button" onClick={() => loadTab('candidates')} className="btn btn-cyan">Search</button>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid rgba(111,91,247,0.22)' }}>
                    <th style={{ padding: 10 }}>Name</th>
                    <th style={{ padding: 10 }}>Email</th>
                    <th style={{ padding: 10 }}>Target Role</th>
                    <th style={{ padding: 10 }}>Status</th>
                    <th style={{ padding: 10 }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {candidates.map((c) => (
                    <tr key={c._id} style={{ borderBottom: '1px solid rgba(111,91,247,0.1)' }}>
                      <td style={{ padding: 10, fontWeight: 600 }}>{c.fullName}</td>
                      <td style={{ padding: 10 }}>{c.email}</td>
                      <td style={{ padding: 10 }}>{c.profile?.targetRole || '—'}</td>
                      <td style={{ padding: 10 }}>
                        <span className={`chip ${c.isActive ? 'chip-green' : 'chip-red'}`}>
                          {c.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td style={{ padding: 10 }}>
                        <button type="button" onClick={() => handleToggleCandidate(c._id)} className="btn btn-outline" style={{ padding: '4px 12px', fontSize: '0.78rem' }}>
                          {c.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* APTITUDE BANK */}
        {tab === 'aptitude' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <form onSubmit={handleAddQuestion} className="glass-card">
              <h3 style={{ fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Plus size={18} color="#6f5bf7" /> Add Aptitude Question
              </h3>
              <div className="grid-3" style={{ marginBottom: 12 }}>
                <select className="field-select" value={newQ.category} onChange={(e) => setNewQ({ ...newQ, category: e.target.value })}>
                  <option>Quantitative Aptitude</option>
                  <option>Logical Reasoning</option>
                  <option>Verbal Ability</option>
                </select>
                <input className="field-input" placeholder="Topic" value={newQ.topic} onChange={(e) => setNewQ({ ...newQ, topic: e.target.value })} required />
                <select className="field-select" value={newQ.difficulty} onChange={(e) => setNewQ({ ...newQ, difficulty: e.target.value })}>
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
              </div>
              <input className="field-input" style={{ marginBottom: 12 }} placeholder="Question text..." value={newQ.questionText} onChange={(e) => setNewQ({ ...newQ, questionText: e.target.value })} required />
              <div className="grid-4" style={{ marginBottom: 12 }}>
                <input className="field-input" placeholder="Option A" value={newQ.optA} onChange={(e) => setNewQ({ ...newQ, optA: e.target.value })} required />
                <input className="field-input" placeholder="Option B" value={newQ.optB} onChange={(e) => setNewQ({ ...newQ, optB: e.target.value })} required />
                <input className="field-input" placeholder="Option C" value={newQ.optC} onChange={(e) => setNewQ({ ...newQ, optC: e.target.value })} required />
                <input className="field-input" placeholder="Option D" value={newQ.optD} onChange={(e) => setNewQ({ ...newQ, optD: e.target.value })} required />
              </div>
              <div className="grid-2" style={{ marginBottom: 12 }}>
                <select className="field-select" value={newQ.correctAnswerIndex} onChange={(e) => setNewQ({ ...newQ, correctAnswerIndex: e.target.value })}>
                  <option value={0}>Correct: Option A</option>
                  <option value={1}>Correct: Option B</option>
                  <option value={2}>Correct: Option C</option>
                  <option value={3}>Correct: Option D</option>
                </select>
                <input className="field-input" placeholder="Explanation (optional)" value={newQ.explanation} onChange={(e) => setNewQ({ ...newQ, explanation: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-purple">Add Question</button>
            </form>

            <div className="glass-card">
              <h3 style={{ fontWeight: 700, marginBottom: 12 }}>Existing Questions ({questions.length})</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {questions.map((q) => (
                  <div key={q._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.68)', gap: 10 }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{q.questionText}</div>
                      <div style={{ fontSize: '0.76rem', color: '#646b94' }}>{q.category} • {q.topic} • {q.difficulty}</div>
                    </div>
                    <button type="button" onClick={() => handleDeleteQuestion(q._id)} className="btn btn-danger" style={{ padding: '6px 10px' }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* CODING BANK */}
        {tab === 'coding' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <form onSubmit={handleAddProblem} className="glass-card">
              <h3 style={{ fontWeight: 700, marginBottom: 14 }}>Add Coding Problem</h3>
              <div className="grid-4" style={{ marginBottom: 12 }}>
                <input className="field-input" placeholder="Code (e.g. CIA-005)" value={newP.problemCode} onChange={(e) => setNewP({ ...newP, problemCode: e.target.value })} required />
                <input className="field-input" placeholder="Title" value={newP.title} onChange={(e) => setNewP({ ...newP, title: e.target.value })} required />
                <input className="field-input" placeholder="Topic (e.g. Arrays)" value={newP.topic} onChange={(e) => setNewP({ ...newP, topic: e.target.value })} required />
                <select className="field-select" value={newP.difficulty} onChange={(e) => setNewP({ ...newP, difficulty: e.target.value })}>
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
              </div>
              <textarea className="field-textarea" rows={3} style={{ marginBottom: 12 }} placeholder="Problem description..." value={newP.description} onChange={(e) => setNewP({ ...newP, description: e.target.value })} required />
              <div className="grid-2" style={{ marginBottom: 12 }}>
                <input className="field-input" placeholder="Sample Input" value={newP.sampleInput} onChange={(e) => setNewP({ ...newP, sampleInput: e.target.value })} required />
                <input className="field-input" placeholder="Sample Expected Output" value={newP.sampleOutput} onChange={(e) => setNewP({ ...newP, sampleOutput: e.target.value })} required />
              </div>
              <button type="submit" className="btn btn-purple">Create Coding Problem</button>
            </form>

            <div className="grid-2">
              <div className="glass-card">
                <h3 style={{ fontWeight: 700, marginBottom: 12 }}>Coding Problems ({problems.length})</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {problems.map((p) => (
                    <div key={p._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.68)' }}>
                      <div>
                        <strong style={{ fontSize: '0.88rem' }}>{p.problemCode}: {p.title}</strong>
                        <div style={{ fontSize: '0.76rem', color: '#646b94' }}>{p.topic} • {p.difficulty}</div>
                      </div>
                      <button type="button" onClick={() => handleDeleteProblem(p._id)} className="btn btn-danger" style={{ padding: '6px 10px' }}><Trash2 size={14} /></button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="glass-card">
                <h3 style={{ fontWeight: 700, marginBottom: 12 }}>Recent Submissions ({submissions.length})</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {submissions.slice(0, 12).map((s) => (
                    <div key={s._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.68)', fontSize: '0.82rem' }}>
                      <span>{s.userId?.fullName || 'Candidate'} • {s.problemId?.problemCode} ({s.language})</span>
                      <span className={`chip ${s.status === 'accepted' ? 'chip-green' : 'chip-red'}`}>{s.score}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* INTERVIEWS & RESUMES */}
        {tab === 'activity' && (
          <div className="grid-2">
            <div className="glass-card">
              <h3 style={{ fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Bot size={18} color="#6f5bf7" /> AI Interview Sessions ({interviews.length})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {interviews.map((i) => (
                  <div key={i._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.68)', fontSize: '0.84rem' }}>
                    <div>
                      <strong>{i.userId?.fullName || 'Candidate'}</strong> — {i.category}
                      <div style={{ fontSize: '0.75rem', color: '#646b94' }}>{i.targetRole} • {i.status}</div>
                    </div>
                    <span className="chip chip-cyan">{i.overallScore}%</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card">
              <h3 style={{ fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                <FileText size={18} color="#036580" /> Resume Analyses ({resumes.length})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {resumes.map((r) => (
                  <div key={r._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.68)', fontSize: '0.84rem' }}>
                    <div>
                      <strong>{r.userId?.fullName || 'Candidate'}</strong>
                      <div style={{ fontSize: '0.75rem', color: '#646b94' }}>{r.targetRole} • ATS {r.atsScore}%</div>
                    </div>
                    <span className="chip">{r.overallScore}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SCORING SETTINGS */}
        {tab === 'settings' && settings && (
          <form onSubmit={handleSaveSettings} className="glass-card" style={{ maxWidth: 640 }}>
            <h3 style={{ fontWeight: 700, marginBottom: 8 }}>Configurable Readiness Scoring Weights</h3>
            <p style={{ fontSize: '0.86rem', color: '#585f8c', marginBottom: 16 }}>
              Adjust the relative weight of each module in the Final Performance Report. All scores are normalized to 100 before weighting.
            </p>
            <div className="grid-2" style={{ gap: 14, marginBottom: 18 }}>
              {['resume', 'aptitude', 'coding', 'interview', 'communication'].map((key) => (
                <div key={key}>
                  <label className="field-label" style={{ textTransform: 'capitalize' }}>{key} Weight (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    className="field-input"
                    value={settings.scoringWeights?.[key] ?? 0}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        scoringWeights: {
                          ...settings.scoringWeights,
                          [key]: Number(e.target.value),
                        },
                      })
                    }
                  />
                </div>
              ))}
            </div>
            <button type="submit" className="btn btn-purple">
              <Save size={16} /> Save Scoring Weights
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
