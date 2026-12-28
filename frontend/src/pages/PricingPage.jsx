import React from 'react';
import { Link } from 'react-router-dom';
import { Check, Sparkles } from 'lucide-react';

const PLANS = [
  {
    name: 'Student Free',
    price: '₹0',
    period: 'Academic Project Access',
    highlight: false,
    features: [
      'Resume Upload & ATS Score Analysis',
      'Quantitative, Logical & Verbal Aptitude Tests',
      'Monaco Coding Sandbox (5 Languages)',
      '3D AI Interviewer Sessions',
      'Downloadable Readiness PDF Report',
    ],
    cta: 'Get Started Free',
    to: '/signup',
  },
  {
    name: 'Campus Pro',
    price: '₹499',
    period: 'per month (Preview)',
    highlight: true,
    features: [
      'Unlimited Gemini Resume Re-Analysis',
      'Advanced Role-Specific Interview Tracks',
      'Full Coding Submission History',
      'Priority AI Coaching Plans',
      'Attempt-over-Attempt Comparison',
    ],
    cta: 'Start Preparing',
    to: '/signup',
  },
  {
    name: 'Institution',
    price: 'Custom',
    period: 'For Colleges & Placement Cells',
    highlight: false,
    features: [
      'Dedicated Admin Analytics Dashboard',
      'Custom Aptitude & Coding Banks',
      'Configurable Scoring Weights',
      'Candidate Readiness Monitoring',
      'Batch Placement Reports',
    ],
    cta: 'Open Admin Portal',
    to: '/admin',
  },
];

export default function PricingPage() {
  return (
    <div className="lavender-page">
      <div className="container">
        <div className="breadcrumb-bar">
          <Link to="/">← Back to Home</Link>
          <span>▸</span>
          <span className="current">Pricing</span>
        </div>

        <div style={{ textAlign: 'center', maxWidth: 620, margin: '0 auto 38px' }}>
          <h1 className="page-title">Simple, Student-Friendly Plans</h1>
          <p className="page-subtitle">
            All core features are enabled for academic demonstration and project evaluation.
          </p>
        </div>

        <div className="grid-3">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className="glass-card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                border: plan.highlight ? '2px solid #6f5bf7' : undefined,
                boxShadow: plan.highlight ? '0 22px 52px rgba(111, 91, 247, 0.25)' : undefined,
              }}
            >
              {plan.highlight && (
                <span className="chip" style={{ alignSelf: 'flex-start', marginBottom: 10 }}>
                  <Sparkles size={13} /> Most Popular
                </span>
              )}
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: 6 }}>{plan.name}</h2>
              <div style={{ fontSize: '2.2rem', fontWeight: 800, color: '#191c4b', marginBottom: 2 }}>{plan.price}</div>
              <div style={{ fontSize: '0.84rem', color: '#646b94', marginBottom: 20 }}>{plan.period}</div>

              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24, flex: 1 }}>
                {plan.features.map((f) => (
                  <li key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.88rem', color: '#3b4270' }}>
                    <Check size={16} color="#10b981" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <Link to={plan.to} className={`btn ${plan.highlight ? 'btn-purple' : 'btn-cyan'}`} style={{ width: '100%' }}>
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
