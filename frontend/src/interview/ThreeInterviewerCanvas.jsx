import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import avatarPortrait from '../assets/card-3d-avatar.jpg';

export default function ThreeInterviewerCanvas({
  isSpeaking = false,
  state = 'idle',
  cameraStream = null,
  audioLevel = 0,
}) {
  const canvasHostRef = useRef(null);
  const videoRef = useRef(null);
  const speakingRef = useRef(isSpeaking);
  const stateRef = useRef(state);
  const audioRef = useRef(audioLevel);

  useEffect(() => {
    speakingRef.current = isSpeaking;
  }, [isSpeaking]);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    audioRef.current = audioLevel;
  }, [audioLevel]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = cameraStream || null;
    }
  }, [cameraStream]);

  useEffect(() => {
    const container = canvasHostRef.current;
    if (!container) return undefined;

    let renderer;
    let frameId;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (_err) {
      return undefined;
    }

    const width = container.clientWidth || 780;
    const height = container.clientHeight || 420;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0, 5.2);

    // Floating holographic rings
    const ring1Mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.25,
    });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.014, 16, 128), ring1Mat);
    ring1.position.set(0, 0.2, -1.2);
    scene.add(ring1);

    const ring2Mat = new THREE.MeshBasicMaterial({
      color: 0xa78bfa,
      transparent: true,
      opacity: 0.22,
    });
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.012, 16, 128), ring2Mat);
    ring2.position.set(0, 0.2, -1.5);
    scene.add(ring2);

    // Subtle 3D flowing wave ribbon
    const wavePoints = 84;
    const waveGeo = new THREE.BufferGeometry();
    const wavePos = new Float32Array(wavePoints * 3);
    for (let i = 0; i < wavePoints; i += 1) {
      wavePos[i * 3] = (i / (wavePoints - 1) - 0.5) * 11;
      wavePos[i * 3 + 1] = -0.25;
      wavePos[i * 3 + 2] = -0.9;
    }
    waveGeo.setAttribute('position', new THREE.BufferAttribute(wavePos, 3));
    const waveLine = new THREE.Line(
      waveGeo,
      new THREE.LineBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0.45,
      })
    );
    scene.add(waveLine);

    const wave2Geo = waveGeo.clone();
    const wave2Line = new THREE.Line(
      wave2Geo,
      new THREE.LineBasicMaterial({
        color: 0xc084fc,
        transparent: true,
        opacity: 0.36,
      })
    );
    wave2Line.position.y = 0.22;
    scene.add(wave2Line);

    // Luminous floating particles
    const count = 120;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      pPos[i * 3] = (Math.random() - 0.5) * 12;
      pPos[i * 3 + 1] = (Math.random() - 0.5) * 6;
      pPos[i * 3 + 2] = -Math.random() * 4 - 0.2;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const particles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({
        color: 0x7dd3fc,
        size: 0.045,
        transparent: true,
        opacity: 0.72,
      })
    );
    scene.add(particles);

    const clock = new THREE.Clock();
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const speaking = speakingRef.current;
      const thinking = stateRef.current === 'thinking';
      const micEnergy = Math.min(1, audioRef.current / 70);

      const wArr = waveGeo.attributes.position.array;
      const w2Arr = wave2Geo.attributes.position.array;
      const amp = speaking ? 0.48 : thinking ? 0.24 : 0.14 + micEnergy * 0.45;
      const speed = speaking ? 5.6 : thinking ? 2.5 : 1.2 + micEnergy * 2.4;

      for (let i = 0; i < wavePoints; i += 1) {
        const x = wArr[i * 3];
        wArr[i * 3 + 1] = Math.sin(x * 0.85 + t * speed) * amp - 0.15;
        w2Arr[i * 3 + 1] = Math.cos(x * 0.7 - t * speed * 0.9) * (amp * 0.85) + 0.05;
      }
      waveGeo.attributes.position.needsUpdate = true;
      wave2Geo.attributes.position.needsUpdate = true;

      ring1.rotation.z = t * (speaking ? 0.42 : 0.1);
      ring2.rotation.z = -t * (speaking ? 0.28 : 0.06);
      const ringScale = 1 + (speaking ? Math.sin(t * 9) * 0.03 : micEnergy * 0.05);
      ring1.scale.set(ringScale, ringScale, 1);
      ring1Mat.opacity = speaking ? 0.56 : thinking ? 0.36 : 0.2 + micEnergy * 0.35;
      ring2Mat.opacity = speaking ? 0.42 : 0.2;

      particles.rotation.y = Math.sin(t * 0.14) * 0.09;
      particles.position.y = Math.sin(t * 0.35) * 0.08;

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 780;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: 420,
        overflow: 'hidden',
        background:
          'radial-gradient(circle at 50% 35%, rgba(64, 78, 188, 0.52) 0%, rgba(26, 29, 80, 0.94) 56%, rgba(13, 15, 42, 0.99) 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Ambient panoramic backdrop glow */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 20% 45%, rgba(165, 92, 249, 0.32), transparent 52%), radial-gradient(ellipse at 82% 40%, rgba(20, 210, 235, 0.26), transparent 50%)',
          pointerEvents: 'none',
        }}
      />

      {/* Seamlessly Blended AI Humanoid Interviewer with Talking Animation */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          height: 390,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          animation: isSpeaking
            ? 'aiTalkMotion 0.95s ease-in-out infinite'
            : 'aiBreathe 4.2s ease-in-out infinite',
        }}
      >
        <img
          src={avatarPortrait}
          alt="3D AI Interviewer"
          style={{
            height: 385,
            width: 'auto',
            objectFit: 'contain',
            // Soft elliptical vignette removes the square box edges cleanly!
            maskImage:
              'radial-gradient(ellipse 68% 78% at 50% 48%, rgba(0,0,0,1) 58%, rgba(0,0,0,0) 99%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 68% 78% at 50% 48%, rgba(0,0,0,1) 58%, rgba(0,0,0,0) 99%)',
            filter: isSpeaking
              ? 'drop-shadow(0 0 26px rgba(34, 211, 238, 0.45)) brightness(1.06)'
              : state === 'thinking'
              ? 'drop-shadow(0 0 22px rgba(167, 139, 250, 0.42))'
              : 'drop-shadow(0 18px 34px rgba(6, 8, 28, 0.6))',
            transition: 'filter 0.3s ease',
          }}
        />

        {/* Natural Eyelid Blink Overlay aligned to the robot's glowing eyes */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: '30.5%',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 82,
            height: 16,
            display: 'flex',
            justifyContent: 'space-between',
            pointerEvents: 'none',
          }}
        >
          <span
            style={{
              width: 24,
              height: 10,
              borderRadius: '50%',
              background: 'rgba(205, 218, 236, 0.92)',
              opacity: 0,
              animation: 'aiEyeBlink 4.4s ease-in-out infinite',
            }}
          />
          <span
            style={{
              width: 24,
              height: 10,
              borderRadius: '50%',
              background: 'rgba(205, 218, 236, 0.92)',
              opacity: 0,
              animation: 'aiEyeBlink 4.4s ease-in-out infinite',
            }}
          />
        </div>

        {/* Realistic Articulated Lip & Jaw Movement Overlay synced when speaking */}
        {isSpeaking && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: '39.6%',
              left: '50%',
              transform: 'translateX(-50%)',
              width: 46,
              height: 22,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            <svg width="46" height="22" viewBox="0 0 46 22" style={{ overflow: 'visible' }}>
              <defs>
                <linearGradient id="mouthGlowGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0f172a" />
                  <stop offset="50%" stopColor="#1e3a5f" />
                  <stop offset="100%" stopColor="#0ea5e9" />
                </linearGradient>
              </defs>
              {/* Moving lower jaw shadow */}
              <ellipse
                cx="23"
                cy="11"
                rx="15"
                ry="2.5"
                fill="url(#mouthGlowGrad)"
                stroke="rgba(125, 211, 252, 0.85)"
                strokeWidth="1.2"
                style={{
                  transformOrigin: '23px 11px',
                  animation: 'aiMouthOpen 0.24s ease-in-out infinite alternate',
                }}
              />
              {/* Inner glowing voice teeth/bar */}
              <rect
                x="14"
                y="9.5"
                width="18"
                height="2.2"
                rx="1.1"
                fill="#7dd3fc"
                opacity="0.8"
                style={{
                  transformOrigin: '23px 10.6px',
                  animation: 'aiInnerVoice 0.24s ease-in-out infinite alternate',
                }}
              />
              {/* Subtle upper lip highlight */}
              <path
                d="M 9 9.5 Q 23 7 37 9.5"
                fill="none"
                stroke="rgba(226, 232, 240, 0.72)"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          </div>
        )}
      </div>

      {/* Live Three.js WebGL Holographic Rings, Waves & Particles */}
      <div
        ref={canvasHostRef}
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 3,
          pointerEvents: 'none',
        }}
      />

      {/* Optional Candidate Camera Self-View (PiP) */}
      {cameraStream && (
        <div
          style={{
            position: 'absolute',
            right: 16,
            bottom: 44,
            zIndex: 6,
            width: 158,
            height: 112,
            borderRadius: 12,
            overflow: 'hidden',
            border: '2px solid rgba(34, 211, 238, 0.72)',
            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.55)',
            background: '#0f172a',
          }}
        >
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: 'scaleX(-1)',
            }}
          />
          <span
            style={{
              position: 'absolute',
              top: 6,
              left: 6,
              background: 'rgba(15, 23, 42, 0.75)',
              color: '#a7f3d0',
              fontSize: '0.64rem',
              fontWeight: 700,
              padding: '2px 7px',
              borderRadius: 999,
            }}
          >
            ● You
          </span>
        </div>
      )}

      {/* Voice / Status Wave Indicator above Desk */}
      <div
        style={{
          position: 'absolute',
          bottom: 42,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 5,
          display: 'flex',
          alignItems: 'center',
          gap: 5,
          padding: '6px 14px',
          borderRadius: 999,
          background: 'rgba(13, 17, 46, 0.78)',
          border: isSpeaking
            ? '1px solid rgba(34, 211, 238, 0.78)'
            : '1px solid rgba(167, 139, 250, 0.35)',
          backdropFilter: 'blur(8px)',
        }}
      >
        {[0, 1, 2, 3, 4].map((bar) => (
          <span
            key={bar}
            style={{
              width: 4,
              height: isSpeaking ? 16 : 6,
              borderRadius: 99,
              background: isSpeaking ? '#22d3ee' : state === 'thinking' ? '#a78bfa' : '#64748b',
              transition: 'height 0.2s ease',
              animation: isSpeaking
                ? `aiVoiceBar 0.55s ease-in-out ${bar * 0.08}s infinite alternate`
                : 'none',
            }}
          />
        ))}
        <span
          style={{
            fontSize: '0.73rem',
            fontWeight: 700,
            color: isSpeaking ? '#67e8f9' : '#cbd5f5',
            marginLeft: 4,
          }}
        >
          {isSpeaking ? 'AI Speaking' : state === 'thinking' ? 'AI Evaluating...' : 'AI Listening'}
        </span>
      </div>

      {/* Sleek Dark Glass Conference Desk Edge */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 30,
          zIndex: 4,
          background:
            'linear-gradient(180deg, rgba(24, 30, 74, 0.9) 0%, rgba(12, 15, 40, 0.98) 100%)',
          borderTop: '2px solid rgba(34, 211, 238, 0.78)',
          boxShadow: '0 -6px 26px rgba(34, 211, 238, 0.28)',
        }}
      />

      <style>{`
        @keyframes aiBreathe {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-4px) scale(1.012); }
        }
        @keyframes aiTalkMotion {
          0%, 100% { transform: translateY(0px) rotate(0deg) scale(1.01); }
          25% { transform: translateY(-5px) rotate(-0.6deg) scale(1.025); }
          50% { transform: translateY(-2px) rotate(0.4deg) scale(1.018); }
          75% { transform: translateY(-6px) rotate(0.7deg) scale(1.028); }
        }
        @keyframes aiEyeBlink {
          0%, 92%, 100% { opacity: 0; transform: scaleY(0.1); }
          95%, 97% { opacity: 0.95; transform: scaleY(1); }
        }
        @keyframes aiMouthOpen {
          0% { transform: scaleY(0.45) scaleX(0.92); opacity: 0.65; }
          45% { transform: scaleY(1.9) scaleX(1.04); opacity: 0.95; }
          75% { transform: scaleY(1.1) scaleX(0.98); opacity: 0.85; }
          100% { transform: scaleY(2.3) scaleX(1.08); opacity: 0.98; }
        }
        @keyframes aiInnerVoice {
          0% { opacity: 0.2; transform: scaleX(0.5); }
          100% { opacity: 0.95; transform: scaleX(1.05); }
        }
        @keyframes aiVoiceBar {
          0% { height: 5px; }
          100% { height: 18px; }
        }
      `}</style>
    </div>
  );
}
