import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, BrainCircuit, Code2, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import heroRobot from '../assets/hero-robot.jpg';
import card3dAvatar from '../assets/card-3d-avatar.jpg';

const FEATURES = [
  {
    title: 'Resume Analyzer',
    desc: 'Get instant AI feedback on your CV and ATS score.',
    to: '/resume-analyzer',
    icon: <FileText size={26} color="#5ee7ff" />,
  },
  {
    title: 'Aptitude Test',
    desc: 'Test your problem-solving skills with adaptive timers.',
    to: '/aptitude-test',
    icon: <BrainCircuit size={26} color="#a78bfa" />,
  },
  {
    title: 'Coding Interview',
    desc: 'Practice coding challenges in a sandboxed IDE.',
    to: '/coding-round',
    icon: <Code2 size={26} color="#38bdf8" />,
  },
  {
    title: '3D AI Interviewer',
    desc: 'Interview with a virtual AI powered by Gemini.',
    to: '/ai-interview',
    image: card3dAvatar,
  },
];

const JOURNEY_STEPS = [
  { num: '01', title: 'Upload Resume', desc: 'Securely upload PDF, DOC, or DOCX for Gemini-powered skill & ATS analysis.' },
  { num: '02', title: 'Aptitude Round', desc: 'Timed Quantitative, Logical & Verbal tests with instant topic-wise feedback.' },
  { num: '03', title: 'Coding Assessment', desc: 'Monaco IDE with Python, Java, C, C++ & JS executed inside a secure sandbox.' },
  { num: '04', title: '3D AI Interview', desc: 'Voice-enabled humanoid interviewer generating questions from your resume.' },
  { num: '05', title: 'Readiness Report', desc: 'Consolidated weighted scorecard, radar chart & downloadable PDF report.' },
];

export default function HomePage() {
  return (
    <div>
      {/* Hero Section matching reference screenshot */}
      <section
        className="hero-section"
        style={{ backgroundImage: `url(${heroRobot})` }}
      >
        <div className="hero-overlay" />

        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          <div className="hero-content">
            <h1 className="hero-title">
              Your AI-Powered <span className="highlight">Interview Companion –</span> From Resume to Real Interview
            </h1>
            <p className="hero-subtitle">
              Simulate the complete interview process with AI: Resume analysis, skill assessments, and realistic 3D interview sessions tailored to your target job role.
            </p>
            <div className="hero-cta-row">
              <Link to="/signup" className="btn btn-cyan" style={{ padding: '13px 30px', fontSize: '1rem' }}>
                Start Interview <ArrowRight size={18} />
              </Link>
              <Link to="/demo" className="btn btn-glass" style={{ padding: '13px 28px', fontSize: '1rem' }}>
                View Demo
              </Link>
            </div>
          </div>
        </div>

        {/* 4 Floating Feature Cards */}
        <div className="feature-strip" id="features">
          <div className="container">
            <div className="feature-grid">
              {FEATURES.map((f) => (
                <Link key={f.title} to={f.to} className="hero-feature-card">
                  <div className="feature-icon-box">
                    {f.image ? <img src={f.image} alt={f.title} /> : f.icon}
                  </div>
                  <div>
                    <h3>{f.title}</h3>
                    <p>{f.desc}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Complete End-to-End Pipeline Section */}
      <section className="lavender-page" style={{ minHeight: 'auto', padding: '56px 0 64px' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 680, margin: '0 auto 38px' }}>
            <span className="chip" style={{ marginBottom: 12 }}>
              <Sparkles size={13} /> Complete 5-Stage Recruitment Simulation
            </span>
            <h2 style={{ fontSize: '2rem', fontWeight: 800, color: '#181c47', marginBottom: 10 }}>
              One Integrated Platform From Resume to Offer
            </h2>
            <p style={{ color: '#4b527e', fontSize: '0.96rem', lineHeight: 1.6 }}>
              Every module shares real data stored in MongoDB Atlas and evaluated by Google Gemini AI so your final readiness report reflects your actual performance.
            </p>
          </div>

          <div className="grid-3" style={{ gap: 20 }}>
            {JOURNEY_STEPS.map((s) => (
              <div key={s.num} className="glass-card" style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                <span
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    background: 'linear-gradient(135deg, #14d2eb, #6f5bf7)',
                    color: '#fff',
                    fontWeight: 800,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {s.num}
                </span>
                <div>
                  <h3 style={{ fontSize: '1.02rem', fontWeight: 700, marginBottom: 5 }}>{s.title}</h3>
                  <p style={{ fontSize: '0.88rem', color: '#4d5380', lineHeight: 1.5 }}>{s.desc}</p>
                </div>
              </div>
            ))}
            <div
              className="glass-card"
              style={{
                background: 'linear-gradient(135deg, #1c2463, #4a3fb8)',
                color: '#fff',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <CheckCircle2 size={20} color="#5ee7ff" />
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Ready to begin?</h3>
              </div>
              <p style={{ fontSize: '0.86rem', color: 'rgba(235,240,255,0.88)', marginBottom: 16 }}>
                Create your candidate profile, upload your resume, and start your personalized AI interview session.
              </p>
              <Link to="/signup" className="btn btn-cyan" style={{ alignSelf: 'flex-start', padding: '9px 20px', fontSize: '0.88rem' }}>
                Launch Free Session
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
