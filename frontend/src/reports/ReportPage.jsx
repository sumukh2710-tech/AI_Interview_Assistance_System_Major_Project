import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Download, RefreshCw, AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import CircularGauge from '../components/CircularGauge';
import api from '../services/api';

function ReadinessNeedle({ score, label }) {
  const valid = typeof score === 'number';
  const clamped = valid ? Math.max(0, Math.min(100, score)) : 0;
  const angleDeg = -90 + (clamped / 100) * 180;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <svg width="160" height="94" viewBox="0 0 160 94">
        <defs>
          <linearGradient id="needleArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#f87171" />
            <stop offset="45%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#34d399" />
          </linearGradient>
        </defs>
        <path d="M 18 82 A 62 62 0 0 1 142 82" fill="none" stroke="url(#needleArcGrad)" strokeWidth="14" strokeLinecap="round" />
        {valid && (
          <g transform={`translate(80, 82) rotate(${angleDeg})`}>
            <line x1="0" y1="0" x2="0" y2="-48" stroke="#191c4b" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="0" cy="0" r="6" fill="#191c4b" />
          </g>
        )}
      </svg>
      <div style={{ fontSize: '0.78rem', color: '#646b94', marginTop: -2 }}>
        Overall Readiness
      </div>
      <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#191c4b' }}>
        {valid ? `${clamped}% — ${label}` : 'Pending'}
      </div>
    </div>
  );
}

export default function ReportPage() {
  const [report, setReport] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const loadReports = async () => {
    setLoading(true);
    setError('');
    try {
      const [latestRes, histRes] = await Promise.all([
        api.get('/reports/latest'),
        api.get('/reports/history'),
      ]);
      setReport(latestRes.data.report);
      setHistory(histRes.data.reports || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');
    try {
      const { data } = await api.post('/reports/generate');
      setReport(data.report);
      const histRes = await api.get('/reports/history');
      setHistory(histRes.data.reports || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!report) return;
    try {
      const res = await api.get(`/reports/${report._id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `interview-readiness-report-${String(report._id).slice(-6)}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  };

  const s = report?.scores || {};

  return (
    <div className="lavender-page">
      <div className="container">
        <div className="breadcrumb-bar">
          <Link to="/">← Back to Home</Link>
          <span>▸</span>
          <Link to="/dashboard">Dashboard</Link>
          <span>▸</span>
          <span className="current">Final Performance Report</span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16, marginBottom: 20 }}>
          <div>
            <h1 className="page-title">Final Performance Report</h1>
            <p className="page-subtitle" style={{ marginBottom: 0 }}>
              Here is a consolidated summary of your stored assessment performance and AI feedback.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" onClick={handleGenerate} disabled={generating} className="btn btn-cyan">
              <RefreshCw size={16} /> {generating ? 'Generating...' : report ? 'Refresh Report' : 'Generate Report'}
            </button>
            {report && (
              <button type="button" onClick={handleDownloadPdf} className="btn btn-purple">
                <Download size={16} /> Download Interview Report PDF
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={16} /> <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="glass-card" style={{ padding: 48, textAlign: 'center' }}>
            Loading your performance report...
          </div>
        ) : !report ? (
          <div className="glass-card" style={{ padding: 52, textAlign: 'center' }}>
            <Sparkles size={40} color="#6f5bf7" style={{ marginBottom: 10 }} />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 8 }}>No Consolidated Report Yet</h2>
            <p style={{ color: '#585f8c', maxWidth: 480, margin: '0 auto 20px' }}>
              Click <strong>Generate Report</strong> to calculate your weighted readiness score from all completed modules. Incomplete modules remain marked as Pending.
            </p>
            <button type="button" onClick={handleGenerate} disabled={generating} className="btn btn-purple">
              Generate My Report Now
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {report.isProvisional && (
              <div className="alert alert-info">
                <AlertCircle size={17} />
                <span>
                  <strong>Provisional Report:</strong> Calculated from completed modules only ({report.completedModules.join(', ') || 'none'}). Pending modules: <strong>{report.pendingModules.join(', ')}</strong>.
                </span>
              </div>
            )}

            {/* Top Row Scorecards (matches reference screenshot!) */}
            <div className="grid-4">
              <div className="glass-card" style={{ textAlign: 'center' }}>
                <div style={{ fontWeight: 700, fontSize: '0.94rem', marginBottom: 10 }}>Resume Score</div>
                <CircularGauge
                  value={s.resume}
                  pending={s.resume === null || s.resume === undefined}
                  size={126}
                  startColor="#14d2eb"
                  endColor="#3b82f6"
                  sublabel={s.resume === null ? 'Pending' : 'Resume'}
                />
              </div>

              <div className="glass-card" style={{ textAlign: 'center' }}>
                <div style={{ fontWeight: 700, fontSize: '0.94rem', marginBottom: 10 }}>Aptitude Score</div>
                <CircularGauge
                  value={s.aptitude}
                  pending={s.aptitude === null || s.aptitude === undefined}
                  size={126}
                  startColor="#38bdf8"
                  endColor="#818cf8"
                  sublabel={s.aptitude === null ? 'Pending' : 'Aptitude'}
                />
              </div>

              <div className="glass-card" style={{ textAlign: 'center' }}>
                <div style={{ fontWeight: 700, fontSize: '0.94rem', marginBottom: 10 }}>Coding Score</div>
                <CircularGauge
                  value={s.coding}
                  pending={s.coding === null || s.coding === undefined}
                  size={126}
                  startColor="#818cf8"
                  endColor="#c084fc"
                  sublabel={s.coding === null ? 'Pending' : 'Coding'}
                />
              </div>

              <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                <div style={{ fontWeight: 700, fontSize: '0.94rem', marginBottom: 6 }}>Interview Readiness</div>
                <ReadinessNeedle score={report.overallReadinessScore} label={report.readinessLabel} />
              </div>
            </div>

            {/* Bottom Row: Radar Chart + Progress Bars & PDF Button */}
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.35fr) minmax(300px, 0.95fr)', gap: 20 }}>
              <div className="glass-card">
                <h2 style={{ fontSize: '1.12rem', fontWeight: 700, marginBottom: 10 }}>Skill Assessment</h2>
                <div style={{ width: '100%', height: 290 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={report.skillRadar || []}>
                      <PolarGrid stroke="rgba(111,91,247,0.28)" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: '#3b4270', fontSize: 12, fontWeight: 600 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#646b94', fontSize: 10 }} />
                      <Radar name="Candidate" dataKey="score" stroke="#6f5bf7" fill="#14d2eb" fillOpacity={0.38} strokeWidth={2.5} />
                      <Tooltip />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <h2 style={{ fontSize: '1.12rem', fontWeight: 700 }}>Weighted Module Breakdown</h2>
                {[
                  ['Resume Analysis', s.resume, report.weightsUsed?.resume, '#14d2eb'],
                  ['Aptitude Test', s.aptitude, report.weightsUsed?.aptitude, '#3b82f6'],
                  ['Coding Round', s.coding, report.weightsUsed?.coding, '#8b5cf6'],
                  ['AI Interview', s.interview, report.weightsUsed?.interview, '#a55cf9'],
                  ['Communication', s.communication, report.weightsUsed?.communication, '#10b981'],
                ].map(([label, val, wt, color]) => (
                  <div key={label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', fontWeight: 600, marginBottom: 4 }}>
                      <span>{label} <span style={{ color: '#646b94', fontWeight: 400 }}>({wt}%)</span></span>
                      <span>{val !== null && val !== undefined ? `${val}%` : 'Pending'}</span>
                    </div>
                    <div style={{ height: 9, borderRadius: 999, background: 'rgba(111,91,247,0.14)', overflow: 'hidden' }}>
                      <div style={{ width: `${val ?? 0}%`, height: '100%', background: color, borderRadius: 999 }} />
                    </div>
                  </div>
                ))}

                <button type="button" onClick={handleDownloadPdf} className="btn btn-purple" style={{ marginTop: 'auto', width: '100%' }}>
                  <Download size={16} /> Download Interview Report PDF
                </button>
              </div>
            </div>

            {/* AI Summary & Personalized Plan */}
            {(report.aiSummary || report.recommendations?.length > 0) && (
              <div className="glass-card">
                <h2 style={{ fontSize: '1.12rem', fontWeight: 700, marginBottom: 8 }}>Personalized Improvement Plan</h2>
                {report.aiSummary && <p style={{ fontSize: '0.92rem', color: '#3b4270', marginBottom: 14, lineHeight: 1.55 }}>{report.aiSummary}</p>}
                <div className="grid-2">
                  <div>
                    <h3 style={{ fontSize: '0.92rem', fontWeight: 700, color: '#059669', marginBottom: 6 }}>
                      <CheckCircle2 size={15} style={{ verticalAlign: 'middle' }} /> Strengths
                    </h3>
                    <ul style={{ paddingLeft: 18, fontSize: '0.86rem', color: '#3b4270', lineHeight: 1.5 }}>
                      {(report.strengths || []).map((x, i) => <li key={i}>{x}</li>)}
                    </ul>
                  </div>
                  <div>
                    <h3 style={{ fontSize: '0.92rem', fontWeight: 700, color: '#4f46e5', marginBottom: 6 }}>
                      Recommended Actions
                    </h3>
                    <ul style={{ paddingLeft: 18, fontSize: '0.86rem', color: '#3b4270', lineHeight: 1.5 }}>
                      {(report.recommendations || []).map((x, i) => <li key={i}>{x}</li>)}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* Report History */}
            {history.length > 1 && (
              <div className="glass-card">
                <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 10 }}>Previous Reports</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {history.map((r) => (
                    <div key={r._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.68)', fontSize: '0.85rem' }}>
                      <span>{new Date(r.createdAt).toLocaleString()} {r.isProvisional ? '(Provisional)' : '(Complete)'}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className="chip chip-cyan">{r.overallReadinessScore ?? '—'}%</span>
                        <button type="button" className="btn btn-outline" style={{ padding: '4px 10px', fontSize: '0.78rem' }} onClick={() => setReport(r)}>
                          View
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
