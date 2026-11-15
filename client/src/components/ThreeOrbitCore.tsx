// Project Orbit — 3D Interactive WebGL Neural Core
// Powered by Three.js — Neutral Platinum & Obsidian Starlight Aesthetic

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

    // 1. Central Core Wireframe Geometry (Icosahedron in Platinum Titanium)
    const coreGeo = new THREE.IcosahedronGeometry(4.8, 1);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xe4e4e7,
      wireframe: true,
      transparent: true,
      opacity: 0.55
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    scene.add(coreMesh);

    // 2. Surrounding Neural Swarm Particles (Neutral Starlight Silver)
    const particleCount = 420;
    const particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    const baseColor = new THREE.Color(0xd4d4d8);

    for (let i = 0; i < particleCount; i++) {
      const radius = 6.5 + Math.random() * 5.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      colors[i * 3] = baseColor.r + (Math.random() * 0.15 - 0.075);
      colors[i * 3 + 1] = baseColor.g + (Math.random() * 0.15 - 0.075);
      colors[i * 3 + 2] = baseColor.b + (Math.random() * 0.15 - 0.075);
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const particleMat = new THREE.PointsMaterial({
      size: 0.28,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending
    });
    const particleSystem = new THREE.Points(particleGeo, particleMat);
    scene.add(particleSystem);

    // 3. Equatorial Orbital Rings (Titanium Silver)
    const ringGeo = new THREE.RingGeometry(8.2, 8.35, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xa1a1aa,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35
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

    const handleMouseMove = (event: MouseEvent) => {
      const rect = mount.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);

      targetRotationX = y * 0.45;
      targetRotationY = x * 0.45;
    };

    window.addEventListener('mousemove', handleMouseMove);

    // Responsive Resize Handler
    const handleResize = () => {
      if (!mount) return;
      const newWidth = mount.clientWidth;
      camera.aspect = newWidth / height;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, height);
    };

    window.addEventListener('resize', handleResize);

    // Animation Loop
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const delta = clock.getDelta();

      // State-dependent rotation speed and color transitions
      let targetSpeed = 0.01;
      let targetColor = new THREE.Color(0xd4d4d8);

      if (agentState === 'PLANNING') {
        targetColor.setHex(0x818cf8); // Electric Indigo
        targetSpeed = 0.022;
      } else if (agentState === 'AWAITING_APPROVAL') {
        targetColor.setHex(0xf59e0b); // Warm Amber
        targetSpeed = 0.008;
      } else if (agentState === 'RUNNING') {
        targetColor.setHex(0x38bdf8); // Sky Silver
        targetSpeed = 0.032;
      } else if (agentState === 'COMPLETED') {
        targetColor.setHex(0xffffff); // Pure Pearl White
        targetSpeed = 0.01;
      } else {
        // IDLE
        targetColor.setHex(0xe4e4e7); // Platinum
        targetSpeed = 0.01;
      }

      // Smooth color transition
      coreMat.color.lerp(targetColor, 0.05);

      // Core rotation with interactive mouse parallax
      coreMesh.rotation.x += (targetRotationX - coreMesh.rotation.x) * 0.08 + targetSpeed * 0.6;
      coreMesh.rotation.y += (targetRotationY - coreMesh.rotation.y) * 0.08 + targetSpeed;

      particleSystem.rotation.y += targetSpeed * 0.7;
      particleSystem.rotation.x += targetSpeed * 0.3;

      ring1.rotation.z += targetSpeed * 0.5;
      ring2.rotation.z -= targetSpeed * 0.5;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      if (mount && renderer.domElement) {
        mount.removeChild(renderer.domElement);
      }
      renderer.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
    };
  }, [agentState, height]);

  return (
    <div
      ref={mountRef}
      className={`relative w-full overflow-hidden select-none ${className}`}
      style={{ height: `${height}px` }}
    />
  );
};
