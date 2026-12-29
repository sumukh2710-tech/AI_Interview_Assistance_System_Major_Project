import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Video,
  VideoOff,
  Radio,
  Send,
  ArrowRight,
  Clock,
  MessageSquare,
  AlertCircle,
  CheckCircle2,
  Play,
} from 'lucide-react';
import ThreeInterviewerCanvas from './ThreeInterviewerCanvas';
import CircularGauge from '../components/CircularGauge';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = ['Mixed Interview', 'Technical Interview', 'HR Interview', 'Behavioral Interview'];

function formatTimer(secs) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function InterviewPage() {
  const { profile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [phase, setPhase] = useState('setup'); // setup | live | summary
  const [setup, setSetup] = useState({
    targetRole: profile?.targetRole || 'Software Developer',
    technicalDomain: profile?.preferredDomain || 'Full-Stack Development',
    experienceLevel: profile?.experienceLevel || 'Fresher',
    category: 'Mixed Interview',
    durationMinutes: 15,
  });

  const [session, setSession] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [answerText, setAnswerText] = useState('');
  const [inputMode, setInputMode] = useState('text');
  const [transcript, setTranscript] = useState([]);
  const [liveEval, setLiveEval] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [answerStartedAt, setAnswerStartedAt] = useState(Date.now());

  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsMuted, setTtsMuted] = useState(false);

  // Camera & Ambient Sound Monitor state
  const [cameraStream, setCameraStream] = useState(null);
  const [audioMonitorOn, setAudioMonitorOn] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0); // 0 - 100
  const [noiseAlerts, setNoiseAlerts] = useState(0);
  const [avgAudioLevel, setAvgAudioLevel] = useState(0);
  const audioSamplesRef = useRef([]);
  const lastAlertRef = useRef(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const recognitionRef = useRef(null);
  const audioStreamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const audioRafRef = useRef(null);
  const speakFallbackTimerRef = useRef(null);
  const isListeningRef = useRef(false);
  const isSpeakingRef = useRef(false);

  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
  }, [isSpeaking]);

  // Cleanup camera & audio streams on unmount
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((t) => t.stop());
      }
      if (audioRafRef.current) cancelAnimationFrame(audioRafRef.current);
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      if (speakFallbackTimerRef.current) clearTimeout(speakFallbackTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Elapsed timer during live interview
  useEffect(() => {
    if (phase !== 'live') return undefined;
    const id = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);

  // Text-to-speech with visible talking animation & voice selection
  const speakQuestion = (text, force = false) => {
    if ((!force && ttsMuted) || !text) return;
    if (!('speechSynthesis' in window)) {
      // Visual talking animation fallback even if TTS isn't supported
      setIsSpeaking(true);
      if (speakFallbackTimerRef.current) clearTimeout(speakFallbackTimerRef.current);
      speakFallbackTimerRef.current = setTimeout(() => setIsSpeaking(false), 3200);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => /en-(IN|US|GB)/i.test(v.lang) && /natural|neural|google|microsoft|zira|aria|david/i.test(v.name)) ||
        voices.find((v) => /^en/i.test(v.lang));
      if (preferred) utter.voice = preferred;

      utter.rate = 0.98;
      utter.pitch = 1.0;

      // Start talking animation immediately so user sees movement even if browser delays onstart
      setIsSpeaking(true);
      if (speakFallbackTimerRef.current) clearTimeout(speakFallbackTimerRef.current);
      const estDurationMs = Math.min(18000, Math.max(3000, text.length * 68));
      speakFallbackTimerRef.current = setTimeout(() => setIsSpeaking(false), estDurationMs);

      utter.onstart = () => setIsSpeaking(true);
      utter.onend = () => {
        if (speakFallbackTimerRef.current) clearTimeout(speakFallbackTimerRef.current);
        setIsSpeaking(false);
      };
      utter.onerror = () => {
        if (speakFallbackTimerRef.current) clearTimeout(speakFallbackTimerRef.current);
        setIsSpeaking(false);
      };

      window.speechSynthesis.speak(utter);
    } catch (_ignore) {
      setIsSpeaking(false);
    }
  };

  useEffect(() => {
    if (phase === 'live' && currentQuestion?.questionText) {
      speakQuestion(currentQuestion.questionText);
      setAnswerStartedAt(Date.now());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestion?._id, phase]);

  // Toggle Candidate Camera (PiP preview)
  const toggleCamera = async () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
      setCameraStream(null);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera API is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      setCameraStream(stream);
      setError('');
    } catch (_err) {
      setError('Camera permission was denied. Allow camera access in your browser address bar to enable self-view.');
    }
  };

  // Toggle Ambient Sound / 360° Noise Monitor (Web Audio AnalyserNode)
  const toggleAudioMonitor = async () => {
    if (audioMonitorOn) {
      if (audioRafRef.current) cancelAnimationFrame(audioRafRef.current);
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach((t) => t.stop());
        audioStreamRef.current = null;
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      setAudioMonitorOn(false);
      setAudioLevel(0);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone monitoring is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      audioStreamRef.current = stream;
      audioCtxRef.current = ctx;
      setAudioMonitorOn(true);
      setError('');

      const data = new Uint8Array(analyser.frequencyBinCount);
      audioSamplesRef.current = [];
      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((sum, v) => sum + v, 0) / data.length;
        const level = Math.min(100, Math.round(avg * 1.6));
        setAudioLevel(level);

        // Only count ambient noise & trigger alerts when NEITHER the user is answering NOR the AI is speaking
        const ignoreExpectedVoice = isListeningRef.current || isSpeakingRef.current;
        if (!ignoreExpectedVoice) {
          audioSamplesRef.current.push(level);
          if (audioSamplesRef.current.length > 60) {
            audioSamplesRef.current.shift();
          }
          const runningAvg = Math.round(
            audioSamplesRef.current.reduce((s, n) => s + n, 0) / audioSamplesRef.current.length
          );
          setAvgAudioLevel(runningAvg);

          if (level >= 68 && Date.now() - lastAlertRef.current > 4000) {
            lastAlertRef.current = Date.now();
            setNoiseAlerts((c) => c + 1);
          }
        }
        audioRafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch (_err) {
      setError('Microphone permission was denied. Allow mic access to enable ambient sound monitoring.');
    }
  };

  // Toggle Speech-to-Text
  const toggleListening = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Speech recognition is not supported in this browser. Please use Chrome/Edge or type directly below.');
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.onresult = (event) => {
      let finalStr = '';
      for (let i = 0; i < event.results.length; i += 1) {
        finalStr += event.results[i][0].transcript + ' ';
      }
      setAnswerText(finalStr.trim());
      setInputMode('voice');
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
    setError('');
  };

  const handleStartInterview = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/interviews/start', setup);
      setSession(data.session);
      setCurrentQuestion(data.currentQuestion);
      setTranscript([]);
      setLiveEval(null);
      setElapsedSeconds(0);
      setNoiseAlerts(0);
      setAvgAudioLevel(0);
      setPhase('live');
      // Auto-start ambient sound monitoring when interview begins
      if (!audioMonitorOn) {
        setTimeout(() => {
          toggleAudioMonitor().catch(() => {});
        }, 250);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!answerText.trim() || !session || !currentQuestion) return;
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }

    setLoading(true);
    setError('');
    const durationSeconds = Math.max(1, Math.round((Date.now() - answerStartedAt) / 1000));
    try {
      const { data } = await api.post(`/interviews/${session._id}/answer`, {
        questionId: currentQuestion._id,
        answerText: answerText.trim(),
        inputMode,
        durationSeconds,
      });

      setLiveEval(data.response.evaluation);
      setTranscript((prev) => [
        ...prev,
        { question: currentQuestion, response: data.response },
      ]);
      setAnswerText('');
      setInputMode('text');

      if (data.nextQuestion) {
        setCurrentQuestion(data.nextQuestion);
      } else {
        setCurrentQuestion(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFinish = async () => {
    if (!session) return;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
      setCameraStream(null);
    }
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post(`/interviews/${session._id}/finish`);
      setSession(data.session);
      setTranscript(data.transcript || transcript);
      setPhase('summary');
      await refreshProfile();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const noiseLabel = isListening
    ? { text: "Paused (You're Speaking)", color: '#38bdf8' }
    : isSpeaking
    ? { text: 'Paused (AI Speaking)', color: '#c4b5fd' }
    : audioLevel >= 68
    ? { text: 'Background Noise Alert!', color: '#f87171' }
    : audioLevel >= 30
    ? { text: 'Moderate Background Sound', color: '#fbbf24' }
    : { text: 'Quiet Room', color: '#34d399' };

  return (
    <div
      style={{
        minHeight: 'calc(100vh - 70px)',
        background:
          phase === 'live'
            ? 'radial-gradient(circle at 22% 18%, rgba(88, 70, 210, 0.45), transparent 44%), radial-gradient(circle at 82% 30%, rgba(20, 210, 235, 0.25), transparent 42%), linear-gradient(180deg, #161a44 0%, #23245e 55%, #372c78 100%)'
            : undefined,
        padding: '24px 0 56px',
      }}
      className={phase === 'live' ? '' : 'lavender-page'}
    >
      <div className="container">
        <div className="breadcrumb-bar" style={{ color: phase === 'live' ? '#cbd5f5' : undefined }}>
          <Link to="/">← Back to Home</Link>
          <span>▸</span>
          <Link to="/coding-round">Coding Round</Link>
          <span>▸</span>
          <span className="current" style={{ color: phase === 'live' ? '#fff' : undefined }}>
            3D AI Interviewer
          </span>
        </div>

        {error && (
          <div
            className="alert alert-error"
            style={
              phase === 'live'
                ? {
                    background: 'rgba(239, 68, 68, 0.22)',
                    borderColor: 'rgba(248, 113, 113, 0.55)',
                    color: '#fecaca',
                  }
                : undefined
            }
          >
            <AlertCircle size={17} /> <span>{error}</span>
          </div>
        )}

        {/* SETUP PHASE */}
        {phase === 'setup' && (
          <div className="grid-2" style={{ alignItems: 'center', gap: 28 }}>
            <div className="glass-card" style={{ padding: '28px 30px' }}>
              <h1 className="page-title" style={{ fontSize: '1.75rem' }}>3D AI Interview Setup</h1>
              <p className="page-subtitle">
                Every interview begins with a self-introduction, followed by dynamic Gemini questions tailored to your resume, skills, and answers.
              </p>

              <form onSubmit={handleStartInterview} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label className="field-label">Target Job Role</label>
                  <input
                    className="field-input"
                    value={setup.targetRole}
                    onChange={(e) => setSetup({ ...setup, targetRole: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="field-label">Technical Domain</label>
                  <input
                    className="field-input"
                    value={setup.technicalDomain}
                    onChange={(e) => setSetup({ ...setup, technicalDomain: e.target.value })}
                    required
                  />
                </div>
                <div className="grid-2">
                  <div>
                    <label className="field-label">Experience Level</label>
                    <select
                      className="field-select"
                      value={setup.experienceLevel}
                      onChange={(e) => setSetup({ ...setup, experienceLevel: e.target.value })}
                    >
                      <option>Fresher</option>
                      <option>0-1 Years</option>
                      <option>1-3 Years</option>
                      <option>3-5 Years</option>
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Duration (Minutes)</label>
                    <input
                      type="number"
                      min={5}
                      max={60}
                      className="field-input"
                      value={setup.durationMinutes}
                      onChange={(e) => setSetup({ ...setup, durationMinutes: Number(e.target.value) })}
                    />
                  </div>
                </div>
                <div>
                  <label className="field-label">Interview Category</label>
                  <select
                    className="field-select"
                    value={setup.category}
                    onChange={(e) => setSetup({ ...setup, category: e.target.value })}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <button type="submit" className="btn btn-purple" disabled={loading} style={{ marginTop: 6 }}>
                  {loading ? 'Connecting to 3D AI Interviewer...' : 'Start 3D AI Interview'} <ArrowRight size={16} />
                </button>
              </form>
            </div>

            <div className="dark-glass-card" style={{ overflow: 'hidden', minHeight: 420 }}>
              <ThreeInterviewerCanvas isSpeaking={false} state="idle" />
            </div>
          </div>
        )}

        {/* LIVE STUDIO PHASE */}
        {phase === 'live' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.85fr) 320px', gap: 20, alignItems: 'stretch' }}>
            {/* Main 3D Stage */}
            <div className="dark-glass-card" style={{ position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: 590 }}>
              {/* Top-left Status Pills */}
              <div style={{ position: 'absolute', top: 14, left: 16, zIndex: 10, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ background: 'rgba(16,185,129,0.22)', border: '1px solid rgba(52,211,153,0.5)', color: '#a7f3d0', padding: '4px 12px', borderRadius: 999, fontSize: '0.76rem', fontWeight: 700 }}>
                  ● LIVE AI
                </span>
                <span style={{ background: 'rgba(255,255,255,0.14)', color: '#fff', padding: '4px 12px', borderRadius: 999, fontSize: '0.78rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Clock size={13} /> {formatTimer(elapsedSeconds)}
                </span>
                <button
                  type="button"
                  onClick={toggleCamera}
                  style={{
                    background: cameraStream ? 'rgba(16,185,129,0.25)' : 'rgba(255,255,255,0.14)',
                    border: cameraStream ? '1px solid rgba(52,211,153,0.5)' : '1px solid rgba(255,255,255,0.22)',
                    color: '#fff',
                    padding: '4px 12px',
                    borderRadius: 999,
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    cursor: 'pointer',
                  }}
                >
                  {cameraStream ? <Video size={13} /> : <VideoOff size={13} />}
                  {cameraStream ? 'Camera On' : 'Enable Camera'}
                </button>
                <button
                  type="button"
                  onClick={toggleAudioMonitor}
                  style={{
                    background: audioMonitorOn ? 'rgba(20,210,235,0.24)' : 'rgba(255,255,255,0.14)',
                    border: audioMonitorOn ? '1px solid rgba(34,211,238,0.6)' : '1px solid rgba(255,255,255,0.22)',
                    color: '#fff',
                    padding: '4px 12px',
                    borderRadius: 999,
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    cursor: 'pointer',
                  }}
                >
                  <Radio size={13} />
                  {audioMonitorOn ? 'Sound Monitor On' : 'Sound Monitor'}
                </button>
              </div>

              {/* 3D Humanoid Canvas */}
              <div style={{ flex: 1, minHeight: 390 }}>
                <ThreeInterviewerCanvas
                  isSpeaking={isSpeaking}
                  state={loading ? 'thinking' : 'idle'}
                  cameraStream={cameraStream}
                  audioLevel={audioLevel}
                />
              </div>

              {/* Question Overlay & Spacious Answer Box */}
              <div style={{ position: 'relative', zIndex: 10, padding: '16px 20px', background: 'rgba(14, 17, 44, 0.9)', borderTop: '1px solid rgba(138,130,255,0.28)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
                  <div>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#5ee7ff', marginBottom: 4 }}>
                      {currentQuestion
                        ? `Question ${currentQuestion.orderIndex} of ${session?.maxQuestions} • ${currentQuestion.category}`
                        : 'All scheduled questions answered! Click Finish Interview to generate your report.'}
                    </div>
                    <p style={{ fontSize: '1.02rem', fontWeight: 600, color: '#fff', lineHeight: 1.45 }}>
                      {currentQuestion?.questionText || 'Thank you for completing all questions.'}
                    </p>
                  </div>
                  {currentQuestion && (
                    <button
                      type="button"
                      onClick={() => speakQuestion(currentQuestion.questionText, true)}
                      className="btn btn-glass"
                      style={{ padding: '7px 13px', fontSize: '0.78rem', flexShrink: 0 }}
                      title="Hear AI interviewer speak this question"
                    >
                      <Play size={13} /> Hear Question
                    </button>
                  )}
                </div>

                {currentQuestion && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <textarea
                      rows={4}
                      value={answerText}
                      onChange={(e) => setAnswerText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !loading) {
                          e.preventDefault();
                          handleSubmitAnswer();
                        }
                      }}
                      placeholder={
                        isListening
                          ? 'Listening carefully... speak your answer and watch your words appear here live!'
                          : 'Click Speak to dictate your answer, or type your full response here so you can clearly review what you say (Ctrl+Enter to send)...'
                      }
                      style={{
                        width: '100%',
                        minHeight: 112,
                        resize: 'vertical',
                        background: isListening
                          ? 'rgba(20, 210, 235, 0.14)'
                          : 'rgba(255, 255, 255, 0.1)',
                        color: '#ffffff',
                        border: isListening
                          ? '1.5px solid #22d3ee'
                          : '1px solid rgba(138, 130, 255, 0.42)',
                        borderRadius: 14,
                        padding: '13px 16px',
                        fontSize: '0.96rem',
                        lineHeight: 1.55,
                        outline: 'none',
                        boxShadow: isListening
                          ? '0 0 22px rgba(34, 211, 238, 0.28)'
                          : 'inset 0 2px 10px rgba(8, 10, 30, 0.25)',
                      }}
                    />

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <button
                          type="button"
                          onClick={toggleListening}
                          className={`btn ${isListening ? 'btn-danger' : 'btn-glass'}`}
                          style={{ padding: '9px 14px', fontSize: '0.84rem' }}
                        >
                          {isListening ? <MicOff size={16} /> : <Mic size={16} />}
                          <span>{isListening ? 'Stop Mic' : 'Speak'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTtsMuted((m) => !m);
                            if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                            setIsSpeaking(false);
                          }}
                          className="btn btn-glass"
                          style={{ padding: '9px 13px' }}
                          title="Toggle AI Voice"
                        >
                          {ttsMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                        </button>
                        <span style={{ fontSize: '0.78rem', color: isListening ? '#67e8f9' : '#94a3b8' }}>
                          {isListening
                            ? '● Recording live transcript...'
                            : `${answerText.trim() ? answerText.trim().split(/\s+/).length : 0} words • Ctrl+Enter to send`}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={handleSubmitAnswer}
                        disabled={loading || !answerText.trim()}
                        className="btn btn-cyan"
                        style={{ padding: '10px 22px' }}
                      >
                        <Send size={16} /> {loading ? 'Evaluating...' : 'Submit Answer'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Floating Live Feedback & Ambient Audio Panel */}
            <aside className="dark-glass-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#fff', marginBottom: 4 }}>Live Feedback</h2>
                <p style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                  Observable answer & delivery indicators evaluated by Gemini (not emotional state detection).
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 11, background: 'rgba(255,255,255,0.05)', borderRadius: 14, padding: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#e2e8f0' }}>Relevance</span>
                  <span style={{ fontWeight: 800, color: '#5ee7ff' }}>{liveEval ? `${liveEval.relevance}%` : '—'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#e2e8f0' }}>Technical Accuracy</span>
                  <span style={{ fontWeight: 800, color: '#a78bfa' }}>{liveEval ? `${liveEval.technicalAccuracy}%` : '—'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#e2e8f0' }}>Communication Clarity</span>
                  <span style={{ fontWeight: 800, color: '#34d399' }}>{liveEval ? `${liveEval.communicationClarity}%` : '—'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#e2e8f0' }}>Delivery Indicators</span>
                  <span style={{ fontWeight: 800, color: '#38bdf8' }}>{liveEval ? `${liveEval.deliveryIndicators}%` : '—'}</span>
                </div>
              </div>

              {/* Ambient Sound Activity & Analysis Meter */}
              <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 14, padding: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#e2e8f0' }}>Ambient Sound Monitor</span>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: audioMonitorOn ? noiseLabel.color : '#94a3b8' }}>
                    {audioMonitorOn ? noiseLabel.text : 'Off'}
                  </span>
                </div>
                <div style={{ height: 8, borderRadius: 99, background: 'rgba(255,255,255,0.1)', overflow: 'hidden', marginBottom: 8 }}>
                  <div
                    style={{
                      width: `${audioMonitorOn ? audioLevel : 0}%`,
                      height: '100%',
                      borderRadius: 99,
                      background: `linear-gradient(90deg, #34d399, ${noiseLabel.color})`,
                      transition: 'width 0.1s linear',
                    }}
                  />
                </div>
                {audioMonitorOn && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#cbd5f5', marginBottom: 6 }}>
                    <span>Avg: <strong>{avgAudioLevel}%</strong></span>
                    <span>Peak Alerts: <strong style={{ color: noiseAlerts > 0 ? '#fca5a5' : '#6ee7b7' }}>{noiseAlerts}</strong></span>
                  </div>
                )}
                <p style={{ fontSize: '0.68rem', color: '#94a3b8', lineHeight: 1.35 }}>
                  Auto-monitors overall room sound level from your browser mic. True 360° directional detection requires a multi-mic hardware array.
                </p>
              </div>

              {liveEval?.feedback && (
                <div style={{ background: 'rgba(111,91,247,0.16)', border: '1px solid rgba(167,139,250,0.3)', borderRadius: 12, padding: 12, fontSize: '0.82rem', color: '#e2e8f0', lineHeight: 1.5 }}>
                  <strong style={{ color: '#c4b5fd', display: 'block', marginBottom: 4 }}>Last Answer Feedback</strong>
                  {liveEval.feedback}
                </div>
              )}

              <div style={{ fontSize: '0.82rem', color: '#cbd5f5', display: 'flex', alignItems: 'center', gap: 6 }}>
                <MessageSquare size={15} color="#5ee7ff" />
                Answered: <strong>{transcript.length}</strong> / {session?.maxQuestions}
              </div>

              <button
                type="button"
                onClick={handleFinish}
                disabled={loading || transcript.length === 0}
                className="btn btn-purple"
                style={{ marginTop: 'auto', width: '100%' }}
              >
                Finish Interview & Get Report
              </button>
            </aside>
          </div>
        )}

        {/* SUMMARY PHASE */}
        {phase === 'summary' && session && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="glass-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                <div>
                  <span className="chip chip-green" style={{ marginBottom: 8 }}><CheckCircle2 size={14} /> Interview Completed</span>
                  <h1 className="page-title" style={{ marginBottom: 4 }}>AI Interview Evaluation Summary</h1>
                  <p style={{ color: '#525985', fontSize: '0.92rem' }}>{session.summaryNote}</p>
                </div>
                <button type="button" onClick={() => navigate('/report')} className="btn btn-purple">
                  View Final Performance Report <ArrowRight size={16} />
                </button>
              </div>
            </div>

            <div className="grid-4">
              <div className="glass-card"><CircularGauge value={session.overallScore} label="Overall Score" size={118} /></div>
              <div className="glass-card"><CircularGauge value={session.communicationScore} label="Communication" size={118} startColor="#34d399" endColor="#0ea5e9" /></div>
              <div className="glass-card"><CircularGauge value={session.technicalScore} label="Technical Depth" size={118} startColor="#a78bfa" endColor="#6f5bf7" /></div>
              <div className="glass-card"><CircularGauge value={session.problemSolvingScore} label="Problem Solving" size={118} startColor="#38bdf8" endColor="#818cf8" /></div>
            </div>

            <div className="grid-2">
              <div className="glass-card">
                <h3 style={{ fontWeight: 700, marginBottom: 10 }}>Strengths</h3>
                <ul style={{ paddingLeft: 18, fontSize: '0.88rem', lineHeight: 1.55, color: '#3b4270' }}>
                  {(session.strengths || []).map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
              <div className="glass-card">
                <h3 style={{ fontWeight: 700, marginBottom: 10 }}>Topics to Study Next</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                  {(session.recommendedTopics || []).map((t, i) => <span key={i} className="chip">{t}</span>)}
                </div>
                <ul style={{ paddingLeft: 18, fontSize: '0.88rem', lineHeight: 1.55, color: '#3b4270' }}>
                  {(session.weaknesses || []).map((w, i) => <li key={i}>{w}</li>)}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
