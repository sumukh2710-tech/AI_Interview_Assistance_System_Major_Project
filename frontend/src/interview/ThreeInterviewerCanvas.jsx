import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import avatarPortrait from '../assets/card-3d-avatar.jpg';

export default function ThreeInterviewerCanvas({ isSpeaking = false, state = 'idle' }) {
  const canvasHostRef = useRef(null);
  const speakingRef = useRef(isSpeaking);
  const stateRef = useRef(state);

  useEffect(() => {
    speakingRef.current = isSpeaking;
  }, [isSpeaking]);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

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
      opacity: 0.24,
    });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.014, 16, 128), ring1Mat);
    ring1.position.set(0, 0.2, -1.2);
    scene.add(ring1);

    const ring2Mat = new THREE.MeshBasicMaterial({
      color: 0xa78bfa,
      transparent: true,
      opacity: 0.22,
    });
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.01, 16, 128), ring2Mat);
    ring2.position.set(0, 0.2, -1.5);
    scene.add(ring2);

    // Subtle 3D flowing wave ribbon
    const wavePoints = 80;
    const waveGeo = new THREE.BufferGeometry();
    const wavePos = new Float32Array(wavePoints * 3);
    for (let i = 0; i < wavePoints; i += 1) {
      wavePos[i * 3] = (i / (wavePoints - 1) - 0.5) * 11;
      wavePos[i * 3 + 1] = -0.35;
      wavePos[i * 3 + 2] = -0.9;
    }
    waveGeo.setAttribute('position', new THREE.BufferAttribute(wavePos, 3));
    const waveMat = new THREE.LineBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.42,
    });
    const waveLine = new THREE.Line(waveGeo, waveMat);
    scene.add(waveLine);

    const wave2Geo = waveGeo.clone();
    const wave2Mat = new THREE.LineBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.36,
    });
    const wave2Line = new THREE.Line(wave2Geo, wave2Mat);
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
        size: 0.042,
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

      const wArr = waveGeo.attributes.position.array;
      const w2Arr = wave2Geo.attributes.position.array;
      const amp = speaking ? 0.38 : thinking ? 0.22 : 0.12;
      const speed = speaking ? 4.8 : thinking ? 2.5 : 1.1;

      for (let i = 0; i < wavePoints; i += 1) {
        const x = wArr[i * 3];
        wArr[i * 3 + 1] = Math.sin(x * 0.85 + t * speed) * amp - 0.15;
        w2Arr[i * 3 + 1] = Math.cos(x * 0.7 - t * speed * 0.9) * (amp * 0.85) + 0.05;
      }
      waveGeo.attributes.position.needsUpdate = true;
      wave2Geo.attributes.position.needsUpdate = true;

      ring1.rotation.z = t * (speaking ? 0.32 : 0.09);
      ring2.rotation.z = -t * (speaking ? 0.22 : 0.06);
      ring1Mat.opacity = speaking ? 0.45 : thinking ? 0.36 : 0.2;
      ring2Mat.opacity = speaking ? 0.38 : 0.2;

      particles.rotation.y = Math.sin(t * 0.12) * 0.08;
      particles.position.y = Math.sin(t * 0.3) * 0.08;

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
        minHeight: 410,
        overflow: 'hidden',
        background:
          'radial-gradient(circle at 50% 35%, rgba(64, 78, 188, 0.55) 0%, rgba(28, 30, 82, 0.92) 56%, rgba(14, 16, 44, 0.98) 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Ambient panoramic city-glow backdrop */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 20% 45%, rgba(165, 92, 249, 0.32), transparent 52%), radial-gradient(ellipse at 82% 40%, rgba(20, 210, 235, 0.26), transparent 50%)',
          pointerEvents: 'none',
        }}
      />

      {/* Photorealistic AI Humanoid Interviewer with subtle breathing motion */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          height: '100%',
          minHeight: 390,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          paddingTop: 14,
          paddingBottom: 28,
        }}
      >
        <img
          src={avatarPortrait}
          alt="3D AI Interviewer"
          style={{
            height: 365,
            width: 'auto',
            maxWidth: '92%',
            objectFit: 'contain',
            borderRadius: 18,
            boxShadow: isSpeaking
              ? '0 0 48px rgba(34, 211, 238, 0.52), 0 0 92px rgba(139, 92, 246, 0.38)'
              : state === 'thinking'
              ? '0 0 36px rgba(167, 139, 250, 0.45)'
              : '0 20px 60px rgba(8, 10, 32, 0.65)',
            transform: isSpeaking ? 'scale(1.018)' : 'scale(1)',
            transition: 'box-shadow 0.35s ease, transform 0.35s ease',
            maskImage: 'linear-gradient(180deg, rgba(0,0,0,1) 82%, rgba(0,0,0,0) 100%)',
            WebkitMaskImage: 'linear-gradient(180deg, rgba(0,0,0,1) 82%, rgba(0,0,0,0) 100%)',
            animation: 'aiBreathe 4.2s ease-in-out infinite',
          }}
        />
      </div>

      {/* Live Three.js WebGL Holographic Rings, Waves & Particles Overlay */}
      <div
        ref={canvasHostRef}
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 3,
          pointerEvents: 'none',
        }}
      />

      {/* Voice / Status Wave Indicator above Desk */}
      <div
        style={{
          position: 'absolute',
          bottom: 42,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 4,
          display: 'flex',
          alignItems: 'center',
          gap: 5,
          padding: '6px 14px',
          borderRadius: 999,
          background: 'rgba(13, 17, 46, 0.72)',
          border: isSpeaking
            ? '1px solid rgba(34, 211, 238, 0.7)'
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
                ? `aiVoiceBar 0.75s ease-in-out ${bar * 0.1}s infinite alternate`
                : 'none',
            }}
          />
        ))}
        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: isSpeaking ? '#67e8f9' : '#cbd5f5', marginLeft: 4 }}>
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
        @keyframes aiVoiceBar {
          0% { height: 5px; }
          100% { height: 18px; }
        }
      `}</style>
    </div>
  );
}
