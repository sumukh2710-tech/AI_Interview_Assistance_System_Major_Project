import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export default function ThreeInterviewerCanvas({ isSpeaking = false, state = 'idle' }) {
  const mountRef = useRef(null);
  const speakingRef = useRef(isSpeaking);
  const stateRef = useRef(state);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    speakingRef.current = isSpeaking;
  }, [isSpeaking]);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    let renderer;
    let frameId;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (_err) {
      setWebglError(true);
      return undefined;
    }

    const width = container.clientWidth || 760;
    const height = container.clientHeight || 460;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 1.35, 3.85);
    camera.lookAt(0, 1.15, 0);

    // Studio Lighting (cool cyan rim + warm key + purple ambient)
    const ambient = new THREE.AmbientLight(0x8892ff, 0.9);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xeef6ff, 1.8);
    keyLight.position.set(2.5, 4, 3.5);
    scene.add(keyLight);

    const cyanRim = new THREE.PointLight(0x14d2eb, 4.2, 12);
    cyanRim.position.set(-2.4, 1.8, 1.4);
    scene.add(cyanRim);

    const purpleRim = new THREE.PointLight(0xa55cf9, 3.6, 12);
    purpleRim.position.set(2.6, 2.1, -0.5);
    scene.add(purpleRim);

    // Background Glowing Holo Rings & Particles
    const ringGeo = new THREE.TorusGeometry(2.1, 0.015, 16, 120);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.3 });
    const bgRing = new THREE.Mesh(ringGeo, ringMat);
    bgRing.position.set(0, 1.3, -1.6);
    scene.add(bgRing);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(2.55, 0.01, 16, 120),
      new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.26 })
    );
    ring2.position.set(0, 1.3, -1.9);
    scene.add(ring2);

    const particleCount = 140;
    const pGeo = new THREE.BufferGeometry();
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      pPositions[i * 3] = (Math.random() - 0.5) * 9;
      pPositions[i * 3 + 1] = Math.random() * 4.5 - 0.3;
      pPositions[i * 3 + 2] = -Math.random() * 4 - 0.8;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0x7dd3fc, size: 0.035, transparent: true, opacity: 0.65 })
    );
    scene.add(particles);

    // Materials
    const porcelainMat = new THREE.MeshStandardMaterial({
      color: 0xe6ecfa,
      roughness: 0.22,
      metalness: 0.18,
    });
    const suitMat = new THREE.MeshStandardMaterial({
      color: 0x1d2342,
      roughness: 0.55,
      metalness: 0.25,
    });
    const shirtMat = new THREE.MeshStandardMaterial({
      color: 0xdde5f6,
      roughness: 0.6,
      metalness: 0.05,
    });
    const darkJointMat = new THREE.MeshStandardMaterial({
      color: 0x11152c,
      roughness: 0.35,
      metalness: 0.7,
    });
    const cyanGlowMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });

    // Humanoid Interviewer Group
    const avatar = new THREE.Group();
    scene.add(avatar);

    // Torso / Tailored Dark Suit Blazer
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.34, 1.05, 32), suitMat);
    torso.position.y = 0.55;
    torso.scale.set(1.18, 1, 0.62);
    avatar.add(torso);

    // Sleek Suit Shoulders
    const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.64, 16, 24), suitMat);
    shoulders.rotation.z = Math.PI / 2;
    shoulders.position.set(0, 0.9, 0);
    shoulders.scale.set(1, 1, 0.82);
    avatar.add(shoulders);

    // Suit Lapels
    const lapelGeo = new THREE.BoxGeometry(0.11, 0.56, 0.04);
    const leftLapel = new THREE.Mesh(lapelGeo, darkJointMat);
    leftLapel.position.set(-0.15, 0.82, 0.27);
    leftLapel.rotation.z = -0.32;
    avatar.add(leftLapel);

    const rightLapel = new THREE.Mesh(lapelGeo, darkJointMat);
    rightLapel.position.set(0.15, 0.82, 0.27);
    rightLapel.rotation.z = 0.32;
    avatar.add(rightLapel);

    // Inner Shirt V & Cyan Tie Accent
    const shirt = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.54, 16), shirtMat);
    shirt.rotation.x = Math.PI;
    shirt.position.set(0, 0.86, 0.26);
    shirt.scale.set(1, 1, 0.28);
    avatar.add(shirt);

    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.38, 0.02), cyanGlowMat);
    tie.position.set(0, 0.78, 0.285);
    avatar.add(tie);

    // Neck with glowing cyan circuits
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 0.34, 24), darkJointMat);
    neck.position.y = 1.18;
    avatar.add(neck);

    const neckRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.012, 12, 32), cyanGlowMat);
    neckRing1.rotation.x = Math.PI / 2;
    neckRing1.position.y = 1.12;
    avatar.add(neckRing1);

    const neckRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.01, 12, 32), cyanGlowMat);
    neckRing2.rotation.x = Math.PI / 2;
    neckRing2.position.y = 1.22;
    avatar.add(neckRing2);

    // Head Group
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.56, 0);
    avatar.add(headGroup);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.29, 36, 36), porcelainMat);
    cranium.scale.set(0.88, 1.08, 0.94);
    headGroup.add(cranium);

    // Ear audio pods
    const earGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.05, 20);
    const leftEar = new THREE.Mesh(earGeo, darkJointMat);
    leftEar.rotation.z = Math.PI / 2;
    leftEar.position.set(-0.26, 0.02, 0);
    headGroup.add(leftEar);

    const rightEar = new THREE.Mesh(earGeo, darkJointMat);
    rightEar.rotation.z = Math.PI / 2;
    rightEar.position.set(0.26, 0.02, 0);
    headGroup.add(rightEar);

    const leftEarGlow = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.008, 12, 24), cyanGlowMat);
    leftEarGlow.rotation.y = Math.PI / 2;
    leftEarGlow.position.set(-0.29, 0.02, 0);
    headGroup.add(leftEarGlow);

    const rightEarGlow = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.008, 12, 24), cyanGlowMat);
    rightEarGlow.rotation.y = Math.PI / 2;
    rightEarGlow.position.set(0.29, 0.02, 0);
    headGroup.add(rightEarGlow);

    // Eyes
    const eyeGeo = new THREE.SphereGeometry(0.032, 16, 16);
    const leftEye = new THREE.Mesh(eyeGeo, cyanGlowMat);
    leftEye.position.set(-0.088, 0.035, 0.245);
    leftEye.scale.set(1.15, 0.72, 0.5);
    headGroup.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeo, cyanGlowMat);
    rightEye.position.set(0.088, 0.035, 0.245);
    rightEye.scale.set(1.15, 0.72, 0.5);
    headGroup.add(rightEye);

    // Animated Mouth / Voice Bar
    const mouth = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.014, 0.07, 8, 12),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.9,
        roughness: 0.3,
      })
    );
    mouth.rotation.z = Math.PI / 2;
    mouth.position.set(0, -0.095, 0.252);
    headGroup.add(mouth);

    // Forearms resting politely on glass desk
    const armGeo = new THREE.CylinderGeometry(0.095, 0.08, 0.65, 16);
    const leftArm = new THREE.Mesh(armGeo, suitMat);
    leftArm.position.set(-0.52, 0.42, 0.32);
    leftArm.rotation.set(Math.PI / 2.2, 0, -0.45);
    avatar.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, suitMat);
    rightArm.position.set(0.52, 0.42, 0.32);
    rightArm.rotation.set(Math.PI / 2.2, 0, 0.45);
    avatar.add(rightArm);

    // Sleek Reflective Dark Glass Desk
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 0.08, 1.5),
      new THREE.MeshStandardMaterial({
        color: 0x151a3b,
        roughness: 0.14,
        metalness: 0.78,
        transparent: true,
        opacity: 0.9,
      })
    );
    desk.position.set(0, 0.18, 0.85);
    scene.add(desk);

    const deskGlowEdge = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 0.022, 0.03),
      cyanGlowMat
    );
    deskGlowEdge.position.set(0, 0.21, 0.12);
    scene.add(deskGlowEdge);

    // Animation loop
    const clock = new THREE.Clock();
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Subtle breathing motion
      avatar.position.y = Math.sin(t * 1.6) * 0.018;

      // Head natural sway / listening nod
      const thinking = stateRef.current === 'thinking';
      headGroup.rotation.y = Math.sin(t * 0.7) * (thinking ? 0.12 : 0.06);
      headGroup.rotation.x = Math.sin(t * 1.1) * 0.03 + (speakingRef.current ? Math.sin(t * 5.2) * 0.025 : 0);

      // Blinking
      const blinkCycle = t % 4.2;
      const eyeScaleY = blinkCycle > 4.05 ? 0.1 : 0.72;
      leftEye.scale.y = eyeScaleY;
      rightEye.scale.y = eyeScaleY;

      // Speaking lip/glow animation
      if (speakingRef.current) {
        const speakPulse = 0.8 + Math.abs(Math.sin(t * 14)) * 2.1;
        mouth.scale.set(speakPulse, 1, 1);
        mouth.material.emissiveIntensity = 1.2 + Math.abs(Math.sin(t * 14)) * 1.6;
        cyanGlowMat.emissiveIntensity = 1.5 + Math.abs(Math.sin(t * 6)) * 0.9;
      } else {
        mouth.scale.set(0.65, 1, 1);
        mouth.material.emissiveIntensity = 0.45;
        cyanGlowMat.emissiveIntensity = thinking ? 2.2 : 1.3;
      }

      bgRing.rotation.z = t * 0.08;
      ring2.rotation.z = -t * 0.05;
      particles.rotation.y = Math.sin(t * 0.12) * 0.08;

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 760;
      const h = container.clientHeight || 460;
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

  if (webglError) {
    return (
      <div
        style={{
          height: '100%',
          minHeight: 360,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#e2e8f0',
          padding: 24,
          textAlign: 'center',
        }}
      >
        <p style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: 6 }}>
          3D WebGL Preview Unavailable
        </p>
        <p style={{ fontSize: '0.86rem', color: '#94a3b8' }}>
          Your browser or GPU disabled WebGL. Voice and AI interview features remain fully functional.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      style={{
        width: '100%',
        height: '100%',
        minHeight: 420,
        position: 'relative',
      }}
    />
  );
}
