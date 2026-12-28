import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, XCircle, ArrowRight, Server, FileText, BrainCircuit, Code2, Bot, BarChart3 } from 'lucide-react';
import api from '../services/api';

const MODULES = [
  { icon: <FileText size={22} />, title: '1. AI Resume Analyzer', path: '/resume-analyzer', desc: 'Parses actual PDF/DOC/DOCX content and scores skills, projects, ATS compatibility, and missing competencies with Gemini.' },
  { icon: <BrainCircuit size={22} />, title: '2. Adaptive Aptitude Test', path: '/aptitude-test', desc: 'Randomized Quantitative, Logical & Verbal tests with countdown timer, mark-for-review, and topic accuracy analytics.' },
  { icon: <Code2 size={22} />, title: '3. Technical Coding Round', path: '/coding-round', desc: 'Monaco Editor with Python, Java, C, C++ & JavaScript evaluated against visible and hidden test cases in a secure sandbox.' },
  { icon: <Bot size={22} />, title: '4. 3D AI Interviewer', path: '/ai-interview', desc: 'Interactive Three.js humanoid interviewer with voice recognition, text-to-speech, text fallback, and dynamic Gemini follow-ups.' },
  { icon: <BarChart3 size={22} />, title: '5. Final Performance Report', path: '/report', desc: 'Weighted readiness score combining real stored scores, Recharts radar chart, coaching plan, and downloadable PDF.' },
];

export default function DemoPage() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/health')
      .then((res) => setHealth(res.data))
      .catch((err) => setError(err.message));
  }, []);

  const StatusRow = ({ label, ok }) => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid rgba(111,91,247,0.12)' }}>
      <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{label}</span>
      <span className={`chip ${ok ? 'chip-green' : 'chip-amber'}`}>
        {ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
        {ok ? 'Connected' : 'Configure in .env'}
      </span>
    </div>
  );

  return (
    <div className="lavender-page">
      <div className="container">
        <div className="breadcrumb-bar">
          <Link to="/">← Back to Home</Link>
          <span>▸</span>
          <span className="current">Platform Walkthrough & System Status</span>
        </div>

        <h1 className="page-title">Explore Complete Interview Assistant</h1>
        <p className="page-subtitle">
          Interactive overview of all integrated modules and live backend connectivity diagnostics.
        </p>

        <div className="grid-2" style={{ alignItems: 'start', marginBottom: 28 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {MODULES.map((m) => (
              <div key={m.title} className="glass-card" style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                <div style={{ width: 42, height: 42, borderRadius: 12, background: 'rgba(111,91,247,0.14)', color: '#5341d8', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {m.icon}
                </div>
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 4 }}>{m.title}</h3>
                  <p style={{ fontSize: '0.86rem', color: '#4d5380', marginBottom: 10, lineHeight: 1.5 }}>{m.desc}</p>
                  <Link to={m.path} style={{ fontSize: '0.84rem', fontWeight: 700, color: '#5e4af0', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    Open Module <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="glass-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <Server size={20} color="#6f5bf7" />
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Live Backend Integration Status</h2>
            </div>

            {error && <div className="alert alert-error">{error}</div>}
            {!health && !error && <p style={{ fontSize: '0.9rem', color: '#646b94' }}>Checking API server...</p>}

            {health && (
              <div>
                <StatusRow label="MongoDB Atlas Database" ok={health.databaseConnected} />
                <StatusRow label="Google Gemini AI API" ok={health.integrations?.gemini} />
                <StatusRow label="Firebase Auth Verification" ok={health.integrations?.firebaseAuth} />
                <StatusRow label="Firebase Storage Bucket" ok={health.integrations?.firebaseStorage} />
                <StatusRow
                  label={`Code Sandbox (${health.integrations?.codeExecution?.provider || 'piston'})`}
                  ok={health.integrations?.codeExecution?.configured}
                />
                <p style={{ fontSize: '0.8rem', color: '#646b94', marginTop: 14, lineHeight: 1.5 }}>
                  This platform never fabricates fake AI evaluations or placeholder database results. Configure missing credentials in <code>backend/.env</code> and <code>frontend/.env</code> following <code>README.md</code>.
                </p>
              </div>
            )}

            <div style={{ marginTop: 20, display: 'flex', gap: 10 }}>
              <Link to="/signup" className="btn btn-cyan">Start Interview</Link>
              <Link to="/login" className="btn btn-outline">Login</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
