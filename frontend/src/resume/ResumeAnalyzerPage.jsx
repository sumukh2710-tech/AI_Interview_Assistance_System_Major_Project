import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  History,
  FileText,
} from 'lucide-react';
import CircularGauge from '../components/CircularGauge';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ResumeAnalyzerPage() {
  const { profile, refreshProfile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [analysis, setAnalysis] = useState(null);
  const [history, setHistory] = useState([]);
  const [targetRole, setTargetRole] = useState(profile?.targetRole || 'Software Developer');
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(location.state?.uploadError || '');
  const [success, setSuccess] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [latestRes, histRes] = await Promise.all([
        api.get('/resumes/latest'),
        api.get('/resumes/history'),
      ]);
      setAnalysis(latestRes.data.analysis);
      setHistory(histRes.data.analyses || []);
      if (latestRes.data.analysis?.targetRole) {
        setTargetRole(latestRes.data.analysis.targetRole);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleFilePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['pdf', 'doc', 'docx'].includes(ext)) {
      setError('Invalid file format. Upload PDF, DOC, or DOCX.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File size exceeds 10 MB.');
      return;
    }
    setError('');
    setSelectedFile(file);
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please choose a PDF, DOC, or DOCX resume first.');
      return;
    }
    setUploading(true);
    setError('');
    setSuccess('');
    try {
      const fd = new FormData();
      fd.append('resume', selectedFile);
      fd.append('targetRole', targetRole);
      const { data } = await api.post('/resumes/analyze', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAnalysis(data.analysis);
      setSelectedFile(null);
      setSuccess('Resume parsed and analyzed with Google Gemini successfully!');
      await refreshProfile();
      const histRes = await api.get('/resumes/history');
      setHistory(histRes.data.analyses || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const breakdownEntries = analysis?.scoreBreakdown
    ? [
        ['Skills Relevance', analysis.scoreBreakdown.skillsRelevance],
        ['Education', analysis.scoreBreakdown.educationalInfo],
        ['Project Quality', analysis.scoreBreakdown.projectQuality],
        ['Experience', analysis.scoreBreakdown.experience],
        ['Certifications', analysis.scoreBreakdown.certifications],
        ['Formatting', analysis.scoreBreakdown.formattingReadability],
        ['Keyword Relevance', analysis.scoreBreakdown.keywordRelevance],
      ]
    : [];

  return (
    <div className="lavender-page">
      <div className="container">
        <div className="breadcrumb-bar">
          <Link to="/">← Back to Home</Link>
          <span>▸</span>
          <span className="current">Resume Analyzer</span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16, marginBottom: 18 }}>
          <div>
            <h1 className="page-title">Resume Analyzer</h1>
            <p className="page-subtitle" style={{ marginBottom: 0 }}>
              AI-powered resume analysis to optimize your chances of landing your desired job.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/aptitude-test')}
            className="btn btn-purple"
          >
            Start Aptitude Test <ArrowRight size={16} />
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success"><CheckCircle2 size={16} /> {success}</div>}

        {/* Upload Bar */}
        <form onSubmit={handleAnalyze} className="glass-card" style={{ marginBottom: 22 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 260px auto', gap: 14, alignItems: 'end' }}>
            <div>
              <label className="field-label">Upload Resume (PDF, DOC, DOCX — Max 10MB)</label>
              <input ref={fileRef} type="file" accept=".pdf,.doc,.docx" style={{ display: 'none' }} onChange={handleFilePick} />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="field-input"
                style={{ textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10 }}
              >
                {selectedFile ? <FileText size={17} color="#6f5bf7" /> : <UploadCloud size={17} color="#6f5bf7" />}
                <span style={{ color: selectedFile ? '#191c4b' : '#6e7399' }}>
                  {selectedFile ? selectedFile.name : 'Choose resume file to extract and analyze...'}
                </span>
              </button>
            </div>
            <div>
              <label className="field-label">Target Job Role</label>
              <input
                className="field-input"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Full-Stack Developer"
              />
            </div>
            <button type="submit" className="btn btn-cyan" disabled={uploading} style={{ height: 44 }}>
              {uploading ? (
                <>
                  <span className="spinner" style={{ color: '#062138' }} />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles size={16} /> Analyze Resume
                </>
              )}
            </button>
          </div>
        </form>

        {loading ? (
          <div className="glass-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48, gap: 12 }}>
            <span className="spinner" style={{ color: '#6f5bf7' }} />
            <span>Loading resume analysis...</span>
          </div>
        ) : !analysis ? (
          <div className="glass-card" style={{ textAlign: 'center', padding: '52px 24px' }}>
            <UploadCloud size={44} color="#6f5bf7" style={{ marginBottom: 12 }} />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 8 }}>No Resume Analyzed Yet</h2>
            <p style={{ color: '#585f8c', maxWidth: 460, margin: '0 auto', lineHeight: 1.5 }}>
              Upload your PDF, DOC, or DOCX resume above. Our backend extracts the actual text and sends it to Google Gemini for transparent ATS and skill-match scoring.
            </p>
          </div>
        ) : (
          <>
            {/* 3-Column Dashboard Matching Reference Screenshot */}
            <div style={{ display: 'grid', gridTemplateColumns: '290px minmax(0, 1.3fr) 310px', gap: 20, alignItems: 'start' }}>
              {/* Left Column: Resume Score + Missing Skills */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div className="glass-card" style={{ textAlign: 'center' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.96rem', marginBottom: 14, color: '#2b3061' }}>
                    Resume Score
                  </div>
                  <CircularGauge
                    value={analysis.overallScore}
                    size={154}
                    strokeWidth={13}
                    sublabel="Resume Score"
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(111,91,247,0.14)' }}>
                    <div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#4637b0' }}>{analysis.atsScore}%</div>
                      <div style={{ fontSize: '0.72rem', color: '#646b94' }}>ATS Score</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#036580' }}>{analysis.skillMatchPercent}%</div>
                      <div style={{ fontSize: '0.72rem', color: '#646b94' }}>Skill Match</div>
                    </div>
                  </div>
                </div>

                <div className="glass-card">
                  <div style={{ fontWeight: 700, fontSize: '0.96rem', marginBottom: 12, color: '#2b3061' }}>
                    Missing Skills
                  </div>
                  {analysis.missingSkills?.length ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {analysis.missingSkills.map((skill) => (
                        <div
                          key={skill}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '8px 12px',
                            borderRadius: 10,
                            background: 'rgba(255,255,255,0.72)',
                            border: '1px solid rgba(239,68,68,0.18)',
                            fontSize: '0.88rem',
                            fontWeight: 600,
                          }}
                        >
                          <span>{skill}</span>
                          <AlertTriangle size={16} color="#dc2626" />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ fontSize: '0.84rem', color: '#646b94' }}>No major gaps detected.</p>
                  )}
                </div>
              </div>

              {/* Middle Column: Skill Match + Extracted Skills + Criteria Breakdown */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div className="glass-card">
                  <div style={{ fontWeight: 700, fontSize: '0.98rem', marginBottom: 10 }}>Skill Match</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                    <span style={{ fontWeight: 800, fontSize: '1.15rem', color: '#036580' }}>
                      {analysis.skillMatchPercent}%
                    </span>
                    <div style={{ flex: 1, height: 11, borderRadius: 999, background: 'rgba(20,210,235,0.16)', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${analysis.skillMatchPercent}%`,
                          height: '100%',
                          background: 'linear-gradient(90deg, #14d2eb, #0ea5e9)',
                          borderRadius: 999,
                        }}
                      />
                    </div>
                  </div>
                  <p style={{ fontSize: '0.84rem', color: '#585f8c' }}>
                    {analysis.skillMatchPercent}% match with key skills for <strong>{analysis.targetRole}</strong>.
                  </p>
                </div>

                <div className="glass-card">
                  <div style={{ fontWeight: 700, fontSize: '0.98rem', marginBottom: 12 }}>Extracted Skills</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {(analysis.extractedSkills || []).map((skill) => (
                      <span key={skill} className="chip chip-cyan">{skill}</span>
                    ))}
                  </div>
                </div>

                <div className="glass-card">
                  <div style={{ fontWeight: 700, fontSize: '0.98rem', marginBottom: 12 }}>
                    Transparent Score Breakdown
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {breakdownEntries.map(([label, val]) => (
                      <div key={label}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                          <span>{label}</span>
                          <span>{val}%</span>
                        </div>
                        <div style={{ height: 7, borderRadius: 999, background: 'rgba(111,91,247,0.14)', overflow: 'hidden' }}>
                          <div style={{ width: `${val}%`, height: '100%', background: 'linear-gradient(90deg, #6f5bf7, #14d2eb)' }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: AI Suggestions + Job Role Fit + Start Aptitude CTA */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div className="glass-card">
                  <div style={{ fontWeight: 800, fontSize: '1.06rem', marginBottom: 12, color: '#191c4b' }}>
                    AI Suggestions
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.86rem', marginBottom: 8, color: '#3b4270' }}>
                    Resume Improvements
                  </div>
                  <ul style={{ paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.85rem', color: '#474e7a', lineHeight: 1.45, marginBottom: 18 }}>
                    {(analysis.suggestions || []).map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>

                  <div style={{ fontWeight: 700, fontSize: '0.86rem', marginBottom: 6, color: '#3b4270' }}>
                    Job Role Fit
                  </div>
                  <p style={{ fontSize: '0.84rem', color: '#525985', lineHeight: 1.5, marginBottom: 12 }}>
                    {analysis.roleFitSummary}
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 18 }}>
                    {(analysis.recommendedRoles || []).map((r) => (
                      <span key={r} className="chip">{r}</span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate('/aptitude-test')}
                    className="btn btn-purple"
                    style={{ width: '100%' }}
                  >
                    Start Aptitude Test
                  </button>
                </div>
              </div>
            </div>

            {/* History Comparison Table */}
            {history.length > 1 && (
              <div className="glass-card" style={{ marginTop: 24 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                  <History size={18} color="#6f5bf7" />
                  <h3 style={{ fontSize: '1.04rem', fontWeight: 700 }}>Previous Resume Analyses</h3>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                    <thead>
                      <tr style={{ textAlign: 'left', borderBottom: '1px solid rgba(111,91,247,0.2)' }}>
                        <th style={{ padding: '8px 10px' }}>Date</th>
                        <th style={{ padding: '8px 10px' }}>Target Role</th>
                        <th style={{ padding: '8px 10px' }}>Resume Score</th>
                        <th style={{ padding: '8px 10px' }}>ATS</th>
                        <th style={{ padding: '8px 10px' }}>Skill Match</th>
                        <th style={{ padding: '8px 10px' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((h) => (
                        <tr key={h._id} style={{ borderBottom: '1px solid rgba(111,91,247,0.1)' }}>
                          <td style={{ padding: '8px 10px' }}>{new Date(h.createdAt).toLocaleDateString()}</td>
                          <td style={{ padding: '8px 10px' }}>{h.targetRole}</td>
                          <td style={{ padding: '8px 10px', fontWeight: 700 }}>{h.overallScore}%</td>
                          <td style={{ padding: '8px 10px' }}>{h.atsScore}%</td>
                          <td style={{ padding: '8px 10px' }}>{h.skillMatchPercent}%</td>
                          <td style={{ padding: '8px 10px' }}>
                            <button type="button" className="btn btn-outline" style={{ padding: '4px 10px', fontSize: '0.78rem' }} onClick={() => setAnalysis(h)}>
                              <RefreshCw size={12} /> View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
