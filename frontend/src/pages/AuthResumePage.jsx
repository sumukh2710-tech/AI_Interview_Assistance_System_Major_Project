import React, { useState, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { UploadCloud, FileText, AlertCircle, CheckCircle2, Lock } from 'lucide-react';
import authScene from '../assets/auth-scene.jpg';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const TRACKS = ['Developer', 'Analyst', 'Designer'];

export default function AuthResumePage({ mode = 'signup' }) {
  const isLogin = mode === 'login';
  const navigate = useNavigate();
  const location = useLocation();
  const fileInputRef = useRef(null);
  const { register, login, resetPassword } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [applyingTrack, setApplyingTrack] = useState('Developer');
  const [targetRole, setTargetRole] = useState('Software Developer');
  const [selectedFile, setSelectedFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleTrackSelect = (track) => {
    setApplyingTrack(track);
    if (track === 'Developer') setTargetRole('Software Developer');
    else if (track === 'Analyst') setTargetRole('Data Analyst');
    else setTargetRole('UI/UX Designer');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['pdf', 'doc', 'docx'].includes(ext)) {
      setError('Only PDF, DOC, and DOCX files are supported.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Resume file must be smaller than 10 MB.');
      return;
    }
    setError('');
    setSelectedFile(file);
  };

  const handleResetPassword = async () => {
    if (!email) {
      setError('Enter your email address first to receive a password reset link.');
      return;
    }
    setError('');
    setInfo('');
    try {
      const res = await resetPassword(email);
      setInfo(res.message);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!email || !password) {
      setError('Email and password are required.');
      return;
    }
    if (!isLogin) {
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (confirmPassword && password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      let authRes;
      if (isLogin) {
        authRes = await login(email, password);
      } else {
        authRes = await register({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
          confirmPassword: confirmPassword || password,
          applyingTrack,
          targetRole,
        });
      }

      // If user also attached a resume during sign up, immediately analyze it!
      if (!isLogin && selectedFile) {
        try {
          const fd = new FormData();
          fd.append('resume', selectedFile);
          fd.append('targetRole', targetRole);
          await api.post('/resumes/analyze', fd, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
          navigate('/resume-analyzer');
          return;
        } catch (resumeErr) {
          // Account created; redirect to resume analyzer where they can retry with full error message
          navigate('/resume-analyzer', { state: { uploadError: resumeErr.message } });
          return;
        }
      }

      const destination =
        location.state?.from || (authRes?.user?.role === 'admin' ? '/admin' : '/dashboard');
      navigate(destination);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: 'calc(100vh - 70px)',
        backgroundImage: `linear-gradient(90deg, rgba(16, 20, 62, 0.35) 0%, rgba(44, 38, 108, 0.5) 100%), url(${authScene})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        display: 'flex',
        alignItems: 'center',
        padding: '44px 0',
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.15fr) minmax(0, 440px)',
            gap: 32,
            alignItems: 'center',
          }}
        >
          {/* Left visual showcase area (keeps futuristic scene visible) */}
          <div style={{ color: '#fff', padding: '12px 0' }}>
            <span className="chip chip-cyan" style={{ color: '#fff', background: 'rgba(20,210,235,0.22)', borderColor: 'rgba(94,231,255,0.45)', marginBottom: 14 }}>
              AI-Powered Recruitment Studio
            </span>
            <h1 style={{ fontSize: '2.35rem', fontWeight: 800, lineHeight: 1.15, textShadow: '0 6px 28px rgba(10,12,48,0.55)', marginBottom: 14 }}>
              From Your Resume to a Realistic 3D AI Interview
            </h1>
            <p style={{ fontSize: '0.98rem', color: 'rgba(235,240,255,0.92)', maxWidth: 480, lineHeight: 1.6, textShadow: '0 2px 14px rgba(10,12,48,0.55)' }}>
              Sign in or create your candidate profile to unlock resume analysis, adaptive aptitude tests, sandboxed coding rounds, and personalized performance reporting.
            </p>
          </div>

          {/* Right Glassmorphism Card matching reference screenshot */}
          <div
            style={{
              background: 'linear-gradient(180deg, rgba(242, 238, 255, 0.88) 0%, rgba(226, 220, 252, 0.9) 100%)',
              backdropFilter: 'blur(20px)',
              borderRadius: 22,
              border: '1px solid rgba(255, 255, 255, 0.88)',
              boxShadow: '0 24px 60px rgba(16, 18, 62, 0.4)',
              padding: '28px 30px',
            }}
          >
            {/* Step progress indicator */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#555b8a' }}>
                {isLogin ? 'Candidate & Admin Portal' : 'Step 1 of 5: Profile Setup'}
              </span>
              {!isLogin && (
                <div style={{ display: 'flex', gap: 5 }}>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <span
                      key={i}
                      style={{
                        width: i === 1 ? 18 : 8,
                        height: 6,
                        borderRadius: 99,
                        background: i === 1 ? '#6f5bf7' : 'rgba(111,91,247,0.22)',
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#191c4b', marginBottom: 4 }}>
              {isLogin ? 'Welcome Back' : 'Login & Resume upload'}
            </h2>
            <p style={{ fontSize: '0.86rem', color: '#585f8c', marginBottom: 18 }}>
              {isLogin
                ? 'Sign in to continue your interview preparation journey.'
                : 'Enter your details to begin the interview simulation.'}
            </p>

            {error && (
              <div className="alert alert-error">
                <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{error}</span>
              </div>
            )}
            {info && (
              <div className="alert alert-success">
                <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{info}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              {!isLogin && (
                <div>
                  <label className="field-label" htmlFor="fullName">Full Name</label>
                  <input
                    id="fullName"
                    className="field-input"
                    placeholder="e.g. Ananya Sharma"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
              )}

              <div>
                <label className="field-label" htmlFor="email">Email Address</label>
                <input
                  id="email"
                  type="email"
                  className="field-input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="field-label" htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  className="field-input"
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              {!isLogin && (
                <>
                  <div>
                    <label className="field-label" htmlFor="confirmPassword">Confirm Password</label>
                    <input
                      id="confirmPassword"
                      type="password"
                      className="field-input"
                      placeholder="Re-enter password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>

                  <div>
                    <span className="field-label">Applying For</span>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {TRACKS.map((track) => {
                        const active = applyingTrack === track;
                        return (
                          <button
                            key={track}
                            type="button"
                            onClick={() => handleTrackSelect(track)}
                            style={{
                              flex: 1,
                              padding: '8px 12px',
                              borderRadius: 999,
                              border: active ? '1px solid #00a9d4' : '1px solid rgba(111,91,247,0.22)',
                              background: active
                                ? 'linear-gradient(90deg, #16d7ef 0%, #0ea5e9 100%)'
                                : 'rgba(255,255,255,0.7)',
                              color: active ? '#062138' : '#3a4070',
                              fontWeight: 700,
                              fontSize: '0.82rem',
                              cursor: 'pointer',
                            }}
                          >
                            {track}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Upload Resume Dropzone */}
                  <div>
                    <span className="field-label">Upload Resume (Optional now)</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.doc,.docx"
                      style={{ display: 'none' }}
                      onChange={handleFileChange}
                    />
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
                      style={{
                        border: '2px dashed rgba(111, 91, 247, 0.4)',
                        borderRadius: 14,
                        padding: '16px 14px',
                        textAlign: 'center',
                        background: 'rgba(255, 255, 255, 0.58)',
                        cursor: 'pointer',
                      }}
                    >
                      {selectedFile ? (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: '#4637b0', fontWeight: 600, fontSize: '0.86rem' }}>
                          <FileText size={18} />
                          <span>{selectedFile.name}</span>
                        </div>
                      ) : (
                        <>
                          <UploadCloud size={26} color="#6f5bf7" style={{ marginBottom: 4 }} />
                          <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#2b3061' }}>
                            Click to browse resume file
                          </div>
                          <div style={{ fontSize: '0.74rem', color: '#6b729c' }}>
                            PDF, DOCX, DOC format (Max 10MB)
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </>
              )}

              <button type="submit" className="btn btn-cyan" disabled={submitting} style={{ width: '100%', padding: '12px 20px', marginTop: 4 }}>
                {submitting ? (
                  <>
                    <span className="spinner" style={{ color: '#062138' }} />
                    <span>{isLogin ? 'Signing in...' : selectedFile ? 'Creating & Analyzing...' : 'Creating account...'}</span>
                  </>
                ) : isLogin ? (
                  <>
                    <Lock size={16} /> Sign In
                  </>
                ) : selectedFile ? (
                  'Create Account & Analyze Resume'
                ) : (
                  'Create Candidate Account'
                )}
              </button>
            </form>

            <div style={{ textAlign: 'center', marginTop: 14, fontSize: '0.84rem', color: '#4d5380' }}>
              {isLogin ? (
                <>
                  <button
                    type="button"
                    onClick={handleResetPassword}
                    style={{ background: 'none', border: 'none', color: '#5846e6', fontWeight: 600, cursor: 'pointer', marginBottom: 6 }}
                  >
                    Forgot password?
                  </button>
                  <div>
                    New candidate?{' '}
                    <Link to="/signup" style={{ color: '#4c38e0', fontWeight: 700 }}>
                      Create an Account
                    </Link>
                  </div>
                </>
              ) : (
                <div>
                  Already Signed up?{' '}
                  <Link to="/login" style={{ color: '#4c38e0', fontWeight: 700 }}>
                    Login
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
