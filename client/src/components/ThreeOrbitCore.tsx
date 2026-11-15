// Project Orbit — 3D Interactive WebGL Neural Core
// Powered by Three.js — Visualizes real-time agent neural states and particle flows

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface ThreeOrbitCoreProps {
  agentState?: 'IDLE' | 'PLANNING' | 'AWAITING_APPROVAL' | 'COMPLETED' | 'RUNNING';
  className?: string;
  height?: number;
}

export const ThreeOrbitCore: React.FC<ThreeOrbitCoreProps> = ({
  agentState = 'IDLE',
  className = '',
  height = 180
}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth || 320;
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.z = 24;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    // 1. Central Core Wireframe Geometry (Icosahedron)
    const coreGeo = new THREE.IcosahedronGeometry(4.8, 1);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      wireframe: true,
      transparent: true,
      opacity: 0.65
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    scene.add(coreMesh);

    // 2. Surrounding Neural Swarm Particles
    const particleCount = 420;
    const particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    const baseColor = new THREE.Color(0x06b6d4);

    for (let i = 0; i < particleCount; i++) {
      const radius = 6.5 + Math.random() * 5.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      colors[i * 3] = baseColor.r + (Math.random() * 0.2 - 0.1);
      colors[i * 3 + 1] = baseColor.g + (Math.random() * 0.2 - 0.1);
      colors[i * 3 + 2] = baseColor.b + (Math.random() * 0.2 - 0.1);
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const particleMat = new THREE.PointsMaterial({
      size: 0.28,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending
    });
    const particleSystem = new THREE.Points(particleGeo, particleMat);
    scene.add(particleSystem);

    // 3. Equatorial Orbital Rings (Cyan & Emerald)
    const ringGeo = new THREE.RingGeometry(8.2, 8.35, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.4
    });
    const ring1 = new THREE.Mesh(ringGeo, ringMat);
    ring1.rotation.x = Math.PI / 3;
    scene.add(ring1);

    const ring2 = new THREE.Mesh(ringGeo, ringMat.clone());
    ring2.rotation.x = -Math.PI / 4;
    ring2.rotation.y = Math.PI / 6;
    scene.add(ring2);

    // Mouse Tracking for Interactive 3D Parallax
    let targetRotationX = 0;
    let targetRotationY = 0;
    let mouseX = 0;
    let mouseY = 0;

    const handleMouseMove = (event: MouseEvent) => {
      const rect = mount.getBoundingClientRect();
      mouseX = ((event.clientX - rect.left) / width) * 2 - 1;
      mouseY = -(((event.clientY - rect.top) / height) * 2 - 1);
      targetRotationY = mouseX * 0.6;
      targetRotationX = mouseY * 0.6;
    };

    mount.addEventListener('mousemove', handleMouseMove);

    // Animation Loop
    let animationId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Dynamic color & speed response to agent state
      let speedMultiplier = 1;
      if (agentState === 'PLANNING' || agentState === 'RUNNING') {
        speedMultiplier = 2.8;
        coreMat.color.setHex(0xf59e0b); // Amber
        (ring1.material as THREE.MeshBasicMaterial).color.setHex(0xf59e0b);
      } else if (agentState === 'AWAITING_APPROVAL') {
        speedMultiplier = 0.8;
        const pulse = 0.5 + Math.sin(elapsedTime * 6) * 0.35;
        coreMat.color.setHex(0xf43f5e); // Rose / Pink
        coreMat.opacity = pulse;
        (ring1.material as THREE.MeshBasicMaterial).color.setHex(0xf43f5e);
      } else if (agentState === 'COMPLETED') {
        speedMultiplier = 1.4;
        coreMat.color.setHex(0x10b981); // Emerald
        (ring1.material as THREE.MeshBasicMaterial).color.setHex(0x10b981);
      } else {
        speedMultiplier = 1;
        coreMat.color.setHex(0x10b981); // Emerald
        (ring1.material as THREE.MeshBasicMaterial).color.setHex(0x06b6d4); // Cyan
      }

      // Smooth rotation with parallax
      coreMesh.rotation.x += 0.006 * speedMultiplier;
      coreMesh.rotation.y += 0.009 * speedMultiplier;

      particleSystem.rotation.y -= 0.003 * speedMultiplier;
      particleSystem.rotation.x += 0.001 * speedMultiplier;

      ring1.rotation.z += 0.008 * speedMultiplier;
      ring2.rotation.z -= 0.006 * speedMultiplier;

      // Inertial damping towards target mouse orientation
      scene.rotation.y += (targetRotationY - scene.rotation.y) * 0.05;
      scene.rotation.x += (targetRotationX - scene.rotation.x) * 0.05;

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!mount) return;
      const w = mount.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
      mount.removeEventListener('mousemove', handleMouseMove);
      renderer.dispose();
      if (mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [agentState, height]);

  return (
    <div
      ref={mountRef}
      className={`relative w-full overflow-hidden flex items-center justify-center pointer-events-auto cursor-grab active:cursor-grabbing ${className}`}
      style={{ height: `${height}px` }}
    />
  );
};
