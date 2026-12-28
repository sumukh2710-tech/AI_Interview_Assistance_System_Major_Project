import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  BrainCircuit,
  Code2,
  Bot,
  BarChart3,
  CheckCircle2,
  Clock,
  Circle,
  Save,
  ArrowRight,
  UserCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const STATUS_BADGE = {
  completed: { cls: 'chip-green', label: 'Completed', icon: <CheckCircle2 size={13} /> },
  in_progress: { cls: 'chip-amber', label: 'In Progress', icon: <Clock size={13} /> },
  pending: { cls: '', label: 'Pending', icon: <Circle size={13} /> },
};

export default function CandidateDashboard() {
  const { user, profile, refreshProfile } = useAuth();
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    education: '',
    college: '',
    graduationYear: '',
    experienceLevel: 'Fresher',
    targetRole: 'Software Developer',
    preferredDomain: 'Full-Stack Development',
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    setForm({
      fullName: user?.fullName || '',
      phone: profile?.phone || '',
      education: profile?.education || '',
      college: profile?.college || '',
      graduationYear: profile?.graduationYear || '',
      experienceLevel: profile?.experienceLevel || 'Fresher',
      targetRole: profile?.targetRole || 'Software Developer',
      preferredDomain: profile?.preferredDomain || 'Full-Stack Development',
    });
  }, [user, profile]);

  const progress = profile?.moduleProgress || {};

  const modules = [
    {
      key: 'resumeAnalysis',
      title: 'Resume Analyzer',
      desc: 'Upload PDF, DOC, or DOCX resume for Gemini skill extraction & ATS scoring.',
      to: '/resume-analyzer',
      icon: <FileText size={22} />,
      status: progress.resumeAnalysis || 'pending',
    },
    {
      key: 'aptitudeTest',
      title: 'Aptitude Test',
      desc: 'Timed Quantitative, Logical & Verbal assessments across 3 difficulty levels.',
      to: '/aptitude-test',
      icon: <BrainCircuit size={22} />,
      status: progress.aptitudeTest || 'pending',
    },
    {
      key: 'codingRound',
      title: 'Technical Coding Round',
      desc: 'Solve algorithmic problems in Monaco IDE with sandboxed test execution.',
      to: '/coding-round',
      icon: <Code2 size={22} />,
      status: progress.codingRound || 'pending',
    },
    {
      key: 'aiInterview',
      title: '3D AI Interviewer',
      desc: 'Realistic voice & text interview powered by Three.js and Google Gemini.',
      to: '/ai-interview',
      icon: <Bot size={22} />,
      status: progress.aiInterview || 'pending',
    },
    {
      key: 'finalReport',
      title: 'Final Performance Report',
      desc: 'View consolidated weighted readiness scores, radar chart & download PDF.',
      to: '/report',
      icon: <BarChart3 size={22} />,
      status: progress.finalReport || 'pending',
    },
  ];

  const completedCount = modules.filter((m) => m.status === 'completed').length;
  const pct = Math.round((completedCount / modules.length) * 100);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setErr('');
    try {
      await api.put('/auth/profile', form);
      await refreshProfile();
      setMsg('Profile saved successfully.');
    } catch (error) {
      setErr(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="lavender-page">
      <div className="container">
        <div className="breadcrumb-bar">
          <Link to="/">← Back to Home</Link>
          <span>▸</span>
          <span className="current">Candidate Dashboard</span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16, marginBottom: 22 }}>
          <div>
            <h1 className="page-title">Welcome, {user?.fullName || 'Candidate'}</h1>
            <p className="page-subtitle" style={{ marginBottom: 0 }}>
              Track your interview preparation progress and launch any assessment module below.
            </p>
          </div>
          <Link to="/report" className="btn btn-purple">
            View Final Report <ArrowRight size={16} />
          </Link>
        </div>

        {/* Overall Journey Progress Bar */}
        <div className="glass-card" style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontWeight: 700, color: '#191c4b' }}>Overall Interview Journey Progress</span>
            <span className="chip chip-cyan">{completedCount} of {modules.length} Completed ({pct}%)</span>
          </div>
          <div style={{ height: 12, background: 'rgba(111,91,247,0.14)', borderRadius: 999, overflow: 'hidden' }}>
            <div
              style={{
                width: `${pct}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #14d2eb 0%, #6f5bf7 100%)',
                borderRadius: 999,
                transition: 'width 0.5s ease',
              }}
            />
          </div>
        </div>

        {/* Module Launch Cards */}
        <div className="grid-3" style={{ marginBottom: 28 }}>
          {modules.map((m) => {
            const badge = STATUS_BADGE[m.status] || STATUS_BADGE.pending;
            return (
              <div key={m.key} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ width: 42, height: 42, borderRadius: 12, background: 'linear-gradient(135deg, rgba(20,210,235,0.18), rgba(111,91,247,0.2))', color: '#4637b0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {m.icon}
                  </div>
                  <span className={`chip ${badge.cls}`}>{badge.icon} {badge.label}</span>
                </div>
                <div>
                  <h3 style={{ fontSize: '1.04rem', fontWeight: 700, marginBottom: 4 }}>{m.title}</h3>
                  <p style={{ fontSize: '0.85rem', color: '#525985', lineHeight: 1.45 }}>{m.desc}</p>
                </div>
                <Link to={m.to} className="btn btn-outline" style={{ marginTop: 'auto', padding: '9px 16px', fontSize: '0.86rem' }}>
                  {m.status === 'completed' ? 'Review / Retake' : 'Start Module'} <ArrowRight size={14} />
                </Link>
              </div>
            );
          })}
        </div>

        {/* Candidate Profile Management */}
        <div className="glass-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
            <UserCircle size={22} color="#6f5bf7" />
            <h2 style={{ fontSize: '1.18rem', fontWeight: 700 }}>Candidate Profile & Target Role</h2>
          </div>

          {msg && <div className="alert alert-success">{msg}</div>}
          {err && <div className="alert alert-error">{err}</div>}

          <form onSubmit={handleSaveProfile}>
            <div className="grid-4" style={{ gap: 14, marginBottom: 16 }}>
              <div>
                <label className="field-label">Full Name</label>
                <input className="field-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
              </div>
              <div>
                <label className="field-label">Phone (Optional)</label>
                <input className="field-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div>
                <label className="field-label">Target Job Role</label>
                <input className="field-input" value={form.targetRole} onChange={(e) => setForm({ ...form, targetRole: e.target.value })} />
              </div>
              <div>
                <label className="field-label">Preferred Domain</label>
                <input className="field-input" value={form.preferredDomain} onChange={(e) => setForm({ ...form, preferredDomain: e.target.value })} />
              </div>
              <div>
                <label className="field-label">Education</label>
                <input className="field-input" placeholder="e.g. BE Computer Science" value={form.education} onChange={(e) => setForm({ ...form, education: e.target.value })} />
              </div>
              <div>
                <label className="field-label">College</label>
                <input className="field-input" value={form.college} onChange={(e) => setForm({ ...form, college: e.target.value })} />
              </div>
              <div>
                <label className="field-label">Graduation Year</label>
                <input className="field-input" placeholder="e.g. 2026" value={form.graduationYear} onChange={(e) => setForm({ ...form, graduationYear: e.target.value })} />
              </div>
              <div>
                <label className="field-label">Experience Level</label>
                <select className="field-select" value={form.experienceLevel} onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}>
                  <option value="Fresher">Fresher</option>
                  <option value="0-1 Years">0-1 Years</option>
                  <option value="1-3 Years">1-3 Years</option>
                  <option value="3-5 Years">3-5 Years</option>
                  <option value="5+ Years">5+ Years</option>
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-purple" disabled={saving}>
              <Save size={16} /> {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
