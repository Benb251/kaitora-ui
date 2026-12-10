import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export interface HeroStage3DProps {
  modelUrl: string;
  fallback2DUrl: string;
  mode: '3d' | '2d';
  cameraZ: number;
  targetY: number;
  initialRotY: number;
  rimColor: string;
  keyColor: string;
  pedestalColor: string;
  mouseNorm: { x: number; y: number };
  onLoaded?: () => void;
}

// Module-level cache of cloned-ready GLTF hero scenes so switching between 4 heroes is instant
const HERO_MODEL_CACHE = new Map<string, THREE.Group>();

function createGlowSpriteTexture(innerHex: string, outerHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, innerHex);
  grad.addColorStop(0.35, outerHex);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRunicDiscTexture(accentHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  const grad = ctx.createRadialGradient(256, 256, 24, 256, 256, 246);
  grad.addColorStop(0, 'rgba(255, 224, 148, 0.34)');
  grad.addColorStop(0.55, `${accentHex}55`);
  grad.addColorStop(0.88, `${accentHex}22`);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(256, 256, 248, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(245, 217, 147, 0.72)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(256, 256, 214, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(245, 217, 147, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256, 256, 168, 0, Math.PI * 2);
  ctx.stroke();

  // Radial sacred ticks & 8-point geometric star
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = i % 3 === 0 ? 174 : 190;
    const r1 = 212;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0);
    ctx.lineTo(256 + Math.cos(a) * r1, 256 + Math.sin(a) * r1);
    ctx.stroke();
  }

  ctx.strokeStyle = `${accentHex}99`;
  ctx.lineWidth = 2;
  for (let k = 0; k < 2; k++) {
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const a = (i * Math.PI) / 2 + (k * Math.PI) / 4;
      const x = 256 + Math.cos(a) * 162;
      const y = 256 + Math.sin(a) * 162;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const HeroStage3D: React.FC<HeroStage3DProps> = ({
  modelUrl,
  fallback2DUrl,
  mode,
  cameraZ,
  targetY,
  initialRotY,
  rimColor,
  keyColor,
  pedestalColor,
  mouseNorm,
  onLoaded,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [modelReady, setModelReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [dragging, setDragging] = useState(false);

  // Latest reactive props stored in refs for 60fps animation loop without recreating WebGLRenderer
  const mouseRef = useRef(mouseNorm);
  mouseRef.current = mouseNorm;

  const camTargetRef = useRef({ cameraZ, targetY, initialRotY });
  camTargetRef.current = { cameraZ, targetY, initialRotY };

  const onLoadedRef = useRef(onLoaded);
  onLoadedRef.current = onLoaded;

  // Imperative handles to update lights/models seamlessly
  const sceneHandlesRef = useRef<{
    scene: THREE.Scene;
    heroPivot: THREE.Group;
    rimLight: THREE.DirectionalLight;
    keyLight: THREE.DirectionalLight;
    pedestalMat: THREE.MeshBasicMaterial;
    particleMat: THREE.PointsMaterial;
    targetRotY: number;
    currentRotY: number;
    lastDragTime: number;
  } | null>(null);

  // Initialize Three.js WebGL context once per mount
  useEffect(() => {
    if (mode !== '3d') return;
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 1240;
    const height = container.clientHeight || 1044;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Studio IBL Reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.65;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, camTargetRef.current.targetY + 0.18, camTargetRef.current.cameraZ);
    camera.lookAt(0, camTargetRef.current.targetY, 0);

    // 3-Point Dramatic KAITORA Lighting
    const hemi = new THREE.HemisphereLight('#FFF2DA', '#261822', 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(keyColor, 2.35);
    keyLight.position.set(2.4, 3.8, 3.6);
    scene.add(keyLight);

    const fillLight = new THREE.PointLight('#84B4FF', 1.15, 10);
    fillLight.position.set(-2.6, 1.5, 2.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(rimColor, 3.2);
    rimLight.position.set(-2.2, 2.8, -3.4);
    scene.add(rimLight);

    // Hero Pivot (drag-to-rotate)
    const heroPivot = new THREE.Group();
    heroPivot.rotation.y = camTargetRef.current.initialRotY;
    scene.add(heroPivot);

    // Sacred Pedestal at y = 0
    const pedestalGroup = new THREE.Group();
    scene.add(pedestalGroup);

    const ringGeo1 = new THREE.TorusGeometry(0.92, 0.018, 14, 96);
    const ringMat = new THREE.MeshStandardMaterial({
      color: '#E5BD68',
      metalness: 0.85,
      roughness: 0.22,
      emissive: '#4D320E',
      emissiveIntensity: 0.45,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat);
    ring1.rotation.x = Math.PI / 2;
    ring1.position.y = 0.012;
    pedestalGroup.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(0.74, 0.011, 12, 84);
    const ring2 = new THREE.Mesh(ringGeo2, ringMat);
    ring2.rotation.x = Math.PI / 2;
    ring2.position.y = 0.014;
    pedestalGroup.add(ring2);

    const runicTex = createRunicDiscTexture(pedestalColor);
    const pedestalGeo = new THREE.PlaneGeometry(2.35, 2.35);
    const pedestalMat = new THREE.MeshBasicMaterial({
      map: runicTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.85,
    });
    const runicDisc = new THREE.Mesh(pedestalGeo, pedestalMat);
    runicDisc.rotation.x = -Math.PI / 2;
    runicDisc.position.y = 0.006;
    pedestalGroup.add(runicDisc);

    const shadowTex = createGlowSpriteTexture('rgba(10, 6, 4, 0.65)', 'rgba(10, 6, 4, 0.25)');
    const shadowGeo = new THREE.PlaneGeometry(1.75, 1.75);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.002;
    pedestalGroup.add(shadowDisc);

    // Orbiting 3D Arcane Ember Particles
    const pCount = 72;
    const pPos = new Float32Array(pCount * 3);
    const pSeeds = new Float32Array(pCount);
    for (let i = 0; i < pCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 0.65 + Math.random() * 1.15;
      pPos[i * 3] = Math.cos(ang) * rad;
      pPos[i * 3 + 1] = 0.08 + Math.random() * 2.15;
      pPos[i * 3 + 2] = Math.sin(ang) * rad;
      pSeeds[i] = Math.random() * Math.PI * 2;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const spriteTex = createGlowSpriteTexture('#FFF8E4', rimColor);
    const particleMat = new THREE.PointsMaterial({
      size: 0.075,
      map: spriteTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.85,
      color: '#FFF2C8',
    });
    const particles = new THREE.Points(pGeo, particleMat);
    scene.add(particles);

    sceneHandlesRef.current = {
      scene,
      heroPivot,
      rimLight,
      keyLight,
      pedestalMat,
      particleMat,
      targetRotY: camTargetRef.current.initialRotY,
      currentRotY: camTargetRef.current.initialRotY,
      lastDragTime: 0,
    };

    // Drag-to-rotate handlers
    let isPointerDown = false;
    let lastClientX = 0;

    const onDown = (e: PointerEvent) => {
      isPointerDown = true;
      lastClientX = e.clientX;
      setDragging(true);
      if (sceneHandlesRef.current) {
        sceneHandlesRef.current.lastDragTime = performance.now();
      }
      container.setPointerCapture?.(e.pointerId);
    };

    const onMove = (e: PointerEvent) => {
      if (!isPointerDown || !sceneHandlesRef.current) return;
      const dx = e.clientX - lastClientX;
      lastClientX = e.clientX;
      sceneHandlesRef.current.targetRotY += dx * 0.009;
      sceneHandlesRef.current.lastDragTime = performance.now();
    };

    const onUp = (e: PointerEvent) => {
      isPointerDown = false;
      setDragging(false);
      container.releasePointerCapture?.(e.pointerId);
    };

    container.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 1240;
      const h = container.clientHeight || 1044;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', onResize);

    // 60FPS Animation Loop
    let rafId = 0;
    let prevTime = performance.now();
    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      const handles = sceneHandlesRef.current;
      if (handles) {
        const idleMs = now - handles.lastDragTime;
        if (!isPointerDown && idleMs > 3200) {
          handles.targetRotY += dt * 0.14;
        }
        handles.currentRotY += (handles.targetRotY - handles.currentRotY) * Math.min(1, dt * 8.5);
        handles.heroPivot.rotation.y = handles.currentRotY;
      }

      // Subtle breathing + mouse parallax camera
      const t = now * 0.001;
      runicDisc.rotation.z = t * 0.14;
      const m = mouseRef.current;
      const desiredCamX = m.x * 0.16;
      const desiredCamY = camTargetRef.current.targetY + 0.14 - m.y * 0.09;
      const desiredCamZ = camTargetRef.current.cameraZ;
      camera.position.x += (desiredCamX - camera.position.x) * Math.min(1, dt * 5);
      camera.position.y += (desiredCamY - camera.position.y) * Math.min(1, dt * 5);
      camera.position.z += (desiredCamZ - camera.position.z) * Math.min(1, dt * 5);
      camera.lookAt(0, camTargetRef.current.targetY, 0);

      // Float particles gently upward
      const posAttr = pGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pCount; i++) {
        let py = posAttr.getY(i) + dt * 0.18;
        if (py > 2.35) py = 0.08;
        const px = posAttr.getX(i) + Math.sin(t * 1.4 + pSeeds[i]) * dt * 0.06;
        posAttr.setXY(i, px, py);
      }
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      container.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);

      // Full GPU disposal
      ringGeo1.dispose();
      ringGeo2.dispose();
      ringMat.dispose();
      pedestalGeo.dispose();
      pedestalMat.dispose();
      runicTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      pGeo.dispose();
      particleMat.dispose();
      spriteTex.dispose();
      envRT.dispose();
      renderer.dispose();
      sceneHandlesRef.current = null;
    };
  }, [mode]);

  // Update dynamic lights & load/swap cached GLB hero model when hero changes
  useEffect(() => {
    if (mode !== '3d') return;
    const handles = sceneHandlesRef.current;
    if (!handles) return;

    handles.rimLight.color.set(rimColor);
    handles.keyLight.color.set(keyColor);
    const oldTex = handles.pedestalMat.map;
    handles.pedestalMat.map = createRunicDiscTexture(pedestalColor);
    handles.pedestalMat.needsUpdate = true;
    oldTex?.dispose();

    handles.targetRotY = initialRotY;
    handles.currentRotY = initialRotY;
    handles.lastDragTime = 0;

    let cancelled = false;
    const mountHero = (sourceGroup: THREE.Group) => {
      if (cancelled || !sceneHandlesRef.current) return;
      const pivot = sceneHandlesRef.current.heroPivot;
      while (pivot.children.length > 0) {
        pivot.remove(pivot.children[0]);
      }
      const instance = sourceGroup.clone(true);
      pivot.add(instance);
      setModelReady(true);
      onLoadedRef.current?.();
    };

    const cached = HERO_MODEL_CACHE.get(modelUrl);
    if (cached) {
      mountHero(cached);
      return () => {
        cancelled = true;
      };
    }

    setModelReady(false);
    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf) => {
        const root = gltf.scene;
        root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.frustumCulled = false;
          }
        });
        HERO_MODEL_CACHE.set(modelUrl, root);
        mountHero(root);
      },
      undefined,
      () => {
        if (!cancelled) setWebglFailed(true);
      }
    );

    return () => {
      cancelled = true;
    };
  }, [mode, modelUrl, rimColor, keyColor, pedestalColor, initialRotY]);

  const showFallback2D = mode === '2d' || webglFailed || !modelReady;

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        cursor: mode === '3d' && !webglFailed ? (dragging ? 'grabbing' : 'grab') : 'default',
      }}
    >
      {/* Real-Time WebGL Canvas */}
      {mode === '3d' && !webglFailed && (
        <div
          ref={containerRef}
          style={{
            position: 'absolute',
            inset: 0,
            opacity: modelReady ? 1 : 0,
            transition: 'opacity 360ms var(--k-ease)',
          }}
        />
      )}

      {/* High-Res 2D Render (Active in 2D ART mode OR seamless instant placeholder while GLB streams) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          pointerEvents: 'none',
          opacity: showFallback2D ? 1 : 0,
          transition: 'opacity 320ms var(--k-ease)',
          transform: `translate(${mouseNorm.x * -14}px, ${mouseNorm.y * -8}px)`,
        }}
      >
        <img
          src={fallback2DUrl}
          alt="KAITORA Hero Showcase"
          className="anim-breath"
          style={{
            maxWidth: '94%',
            maxHeight: '92%',
            objectFit: 'contain',
            marginBottom: 16,
            filter: `drop-shadow(-14px 20px 36px rgba(10, 6, 12, 0.72)) drop-shadow(0 0 28px ${rimColor}55)`,
          }}
        />
      </div>

      {/* Streaming Indicator Badge while GLB downloads */}
      {mode === '3d' && !webglFailed && !modelReady && (
        <div
          style={{
            position: 'absolute',
            right: 48,
            top: 28,
            padding: '6px 14px',
            background: 'rgba(28, 18, 12, 0.85)',
            border: '1px solid #D4AE66',
            color: '#F5D993',
            fontSize: 13,
            fontWeight: 600,
            letterSpacing: 1,
            zIndex: 10,
          }}
        >
          ĐANG TẢI MÔ HÌNH 3D...
        </div>
      )}
    </div>
  );
};
