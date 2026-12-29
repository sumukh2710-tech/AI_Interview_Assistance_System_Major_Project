import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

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

  const [loadState, setLoadState] = useState('loading'); // loading | ready | error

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
      setLoadState('error');
      return undefined;
    }

    const width = container.clientWidth || 780;
    const height = container.clientHeight || 420;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(28, width / height, 0.05, 100);
    camera.position.set(0, 1.56, 1.55);
    camera.lookAt(0, 1.48, 0);

    // Warm natural key light + cool cyan/purple studio rim lights
    const hemi = new THREE.HemisphereLight(0xf1f5ff, 0x3b2c78, 1.5);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.2);
    keyLight.position.set(1.2, 2.6, 2.4);
    scene.add(keyLight);

    const cyanRim = new THREE.DirectionalLight(0x38bdf8, 1.4);
    cyanRim.position.set(-2.2, 1.8, -1.0);
    scene.add(cyanRim);

    const purpleRim = new THREE.DirectionalLight(0xc084fc, 1.3);
    purpleRim.position.set(2.2, 1.8, -1.2);
    scene.add(purpleRim);

    // Background Glowing Holo Rings
    const ring1Mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.25,
    });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.006, 12, 120), ring1Mat);
    ring1.position.set(0, 1.48, -0.75);
    scene.add(ring1);

    const ring2Mat = new THREE.MeshBasicMaterial({
      color: 0xa78bfa,
      transparent: true,
      opacity: 0.2,
    });
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.005, 12, 120), ring2Mat);
    ring2.position.set(0, 1.48, -0.88);
    scene.add(ring2);

    // Flowing 3D Audio Wave Ribbons behind avatar
    const wavePoints = 72;
    const waveGeo = new THREE.BufferGeometry();
    const wavePos = new Float32Array(wavePoints * 3);
    for (let i = 0; i < wavePoints; i += 1) {
      wavePos[i * 3] = (i / (wavePoints - 1) - 0.5) * 4.2;
      wavePos[i * 3 + 1] = 1.45;
      wavePos[i * 3 + 2] = -0.95;
    }
    waveGeo.setAttribute('position', new THREE.BufferAttribute(wavePos, 3));
    const waveLine = new THREE.Line(
      waveGeo,
      new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.4 })
    );
    scene.add(waveLine);

    // Floating Particles
    const pCount = 90;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i += 1) {
      pPos[i * 3] = (Math.random() - 0.5) * 4.5;
      pPos[i * 3 + 1] = Math.random() * 2.4 + 0.5;
      pPos[i * 3 + 2] = -Math.random() * 2.2 - 0.35;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const particles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0x7dd3fc, size: 0.018, transparent: true, opacity: 0.7 })
    );
    scene.add(particles);

    // Track morph target meshes & head/spine bones for real lip-sync, blinking & nods
    const morphTargets = []; // { mesh, dict }
    let headBone = null;
    let neckBone = null;
    let spineBone = null;
    let avatarRoot = null;
    let deskY = 1.15;

    const loader = new GLTFLoader();
    loader.load(
      '/models/interviewer.glb',
      (gltf) => {
        avatarRoot = gltf.scene;

        // Collect all morph targets & bones
        avatarRoot.traverse((obj) => {
          if (obj.isMesh && obj.morphTargetDictionary && obj.morphTargetInfluences) {
            morphTargets.push({ mesh: obj, dict: obj.morphTargetDictionary });
          }
          if (obj.isBone) {
            const n = obj.name.toLowerCase();
            if (!headBone && (n === 'head' || n.includes('head'))) headBone = obj;
            if (!neckBone && (n === 'neck' || n.includes('neck'))) neckBone = obj;
            if (!spineBone && (n.includes('spine1') || n.includes('spine2') || n === 'spine')) {
              spineBone = obj;
            }
          }
        });

        // Auto-frame camera squarely on head & upper torso
        const box = new THREE.Box3().setFromObject(avatarRoot);
        const size = box.getSize(new THREE.Vector3());
        const topY = box.max.y;
        const headCenterY = topY - size.y * 0.125;
        const targetY = topY - size.y * 0.165;
        deskY = topY - size.y * 0.34;

        camera.position.set(0, headCenterY, size.y * 0.52);
        camera.lookAt(0, targetY, 0);

        ring1.position.y = targetY;
        ring2.position.y = targetY;

        scene.add(avatarRoot);
        setLoadState('ready');
      },
      undefined,
      () => {
        setLoadState('error');
      }
    );

    const setMorph = (name, value) => {
      for (let i = 0; i < morphTargets.length; i += 1) {
        const { mesh, dict } = morphTargets[i];
        const idx = dict[name];
        if (idx !== undefined) {
          mesh.morphTargetInfluences[idx] = THREE.MathUtils.lerp(
            mesh.morphTargetInfluences[idx],
            value,
            0.35
          );
        }
      }
    };

    const VISEME_NAMES = ['viseme_aa', 'viseme_E', 'viseme_I', 'viseme_O', 'viseme_U', 'viseme_PP', 'viseme_SS'];

    let nextBlinkAt = 2.6;
    let blinkEndAt = 0;

    const clock = new THREE.Clock();
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const speaking = speakingRef.current;
      const thinking = stateRef.current === 'thinking';
      const micEnergy = Math.min(1, audioRef.current / 70);

      // Real 3D Eyelid Blinking every ~3.2-4.8s
      if (t >= nextBlinkAt) {
        blinkEndAt = t + 0.18;
        nextBlinkAt = t + 3.0 + Math.random() * 2.2;
      }
      const blinkVal = t < blinkEndAt ? 1.0 : 0.0;
      setMorph('eyeBlinkLeft', blinkVal);
      setMorph('eyeBlinkRight', blinkVal);
      setMorph('eyesClosed', blinkVal);

      // Subtle welcoming smile
      setMorph('mouthSmileLeft', speaking ? 0.18 : 0.28);
      setMorph('mouthSmileRight', speaking ? 0.18 : 0.28);
      setMorph('browInnerUp', speaking ? 0.15 + Math.abs(Math.sin(t * 2.8)) * 0.18 : 0.05);

      // REAL 3D Jaw & Lip Movement synced during speech
      if (speaking) {
        const jawWave =
          0.18 +
          Math.abs(Math.sin(t * 9.5)) * 0.42 +
          Math.abs(Math.sin(t * 14.3)) * 0.25;
        setMorph('jawOpen', Math.min(0.82, jawWave));
        setMorph('mouthOpen', Math.min(0.75, jawWave * 0.9));

        // Cycle through Oculus visemes naturally like spoken syllables
        const activeIdx = Math.floor(t * 6.5) % VISEME_NAMES.length;
        VISEME_NAMES.forEach((vName, idx) => {
          setMorph(vName, idx === activeIdx ? 0.65 : 0.0);
        });
      } else {
        setMorph('jawOpen', 0.0);
        setMorph('mouthOpen', 0.0);
        VISEME_NAMES.forEach((vName) => setMorph(vName, 0.0));
      }

      // Natural head nods, breathing & listening tilt
      if (headBone) {
        headBone.rotation.y = Math.sin(t * 0.65) * (speaking ? 0.09 : 0.05);
        headBone.rotation.x =
          (speaking ? Math.sin(t * 4.2) * 0.045 : Math.sin(t * 0.9) * 0.015) +
          (thinking ? 0.05 : 0);
        headBone.rotation.z = Math.sin(t * 0.48) * 0.025;
      }
      if (neckBone) {
        neckBone.rotation.x = Math.sin(t * 1.1) * 0.012;
      }
      if (spineBone) {
        spineBone.rotation.x = Math.sin(t * 1.35) * 0.014;
      }

      // Keep audio-reactive wave ribbon alive behind avatar
      const wArr = waveGeo.attributes.position.array;
      const amp = speaking ? 0.14 : thinking ? 0.08 : 0.04 + micEnergy * 0.12;
      const speed = speaking ? 5.2 : 1.6 + micEnergy * 2.0;
      for (let i = 0; i < wavePoints; i += 1) {
        const x = wArr[i * 3];
        wArr[i * 3 + 1] = deskY + 0.34 + Math.sin(x * 2.1 + t * speed) * amp;
      }
      waveGeo.attributes.position.needsUpdate = true;

      ring1.rotation.z = t * (speaking ? 0.35 : 0.08);
      ring2.rotation.z = -t * (speaking ? 0.22 : 0.05);
      ring1Mat.opacity = speaking ? 0.48 : 0.22 + micEnergy * 0.25;
      particles.rotation.y = Math.sin(t * 0.14) * 0.08;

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
          'radial-gradient(circle at 50% 35%, rgba(68, 82, 198, 0.52) 0%, rgba(26, 29, 80, 0.94) 56%, rgba(13, 15, 42, 0.99) 100%)',
      }}
    >
      {/* Ambient panoramic studio glow */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 20% 45%, rgba(165, 92, 249, 0.34), transparent 52%), radial-gradient(ellipse at 82% 40%, rgba(20, 210, 235, 0.26), transparent 50%)',
          pointerEvents: 'none',
        }}
      />

      {/* Full Three.js 3D Scene */}
      <div
        ref={canvasHostRef}
        style={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          height: '100%',
          minHeight: 420,
        }}
      />

      {/* Loading Indicator */}
      {loadState === 'loading' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 4,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            color: '#cbd5f5',
            fontSize: '0.9rem',
            fontWeight: 600,
          }}
        >
          <span className="spinner" style={{ color: '#22d3ee', width: 28, height: 28 }} />
          <span>Loading 3D AI Interviewer...</span>
        </div>
      )}

      {loadState === 'error' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 4,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fca5a5',
            fontSize: '0.9rem',
            padding: 20,
            textAlign: 'center',
          }}
        >
          Could not load 3D avatar model (`/models/interviewer.glb`). Voice interview features remain fully active.
        </div>
      )}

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

      {/* Live Speaking / Listening Pill */}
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
          background: 'rgba(13, 17, 46, 0.8)',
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
        @keyframes aiVoiceBar {
          0% { height: 5px; }
          100% { height: 18px; }
        }
      `}</style>
    </div>
  );
}
