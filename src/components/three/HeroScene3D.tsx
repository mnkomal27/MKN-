import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const _pointerTarget = new THREE.Vector2(0, 0);
const _pointerSmoothed = new THREE.Vector2(0, 0);

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.35, 'rgba(168, 85, 247, 0.75)');
    grad.addColorStop(1, 'rgba(139, 92, 246, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function HeroScene3D() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const probeCanvas = document.createElement('canvas');
    const hasWebgl = Boolean(probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl'));
    if (!hasWebgl) {
      setFallbackMode(true);
      return;
    }

    const isSoftwareGl = detectSoftwareGl();
    const isCompactViewport = window.innerWidth < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackMode(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isCompactViewport ? 1.5 : 2)
    );
    renderer.shadowMap.enabled = false;
    renderer.setClearColor(0x050505, 0);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050505, 0.042);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 0.15, isCompactViewport ? 9.4 : 7.8);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Three-point studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xd8b4fe, 0x09090d, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.2);
    keyLight.position.set(4.5, 5.5, 5.0);
    scene.add(keyLight);

    const violetRimLight = new THREE.PointLight(0xa855f7, 26, 20, 2);
    violetRimLight.position.set(-4.2, 2.6, -2.5);
    scene.add(violetRimLight);

    const indigoFillLight = new THREE.PointLight(0x8b5cf6, 18, 18, 2);
    indigoFillLight.position.set(3.8, -3.0, 2.8);
    scene.add(indigoFillLight);

    // Composite 8-part hero sculpture group
    const sculptureGroup = new THREE.Group();
    sculptureGroup.position.set(isCompactViewport ? 0 : 1.75, 0.05, 0);
    scene.add(sculptureGroup);

    // 1. Primary sculptural purple metallic-glass knot
    const knotGeom = new THREE.TorusKnotGeometry(
      1.38,
      0.34,
      isCompactViewport ? 120 : 196,
      isCompactViewport ? 20 : 32,
      2,
      3
    );
    const knotMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#8B5CF6'),
      metalness: isSoftwareGl ? 0.82 : 0.28,
      roughness: 0.14,
      transmission: isSoftwareGl ? 0 : 0.72,
      transparent: isSoftwareGl,
      opacity: isSoftwareGl ? 0.88 : 1,
      ior: 1.75,
      thickness: 1.4,
      attenuationColor: new THREE.Color('#6D28D9'),
      attenuationDistance: 1.8,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      iridescence: 0.85,
      iridescenceIOR: 1.35,
      envMapIntensity: 1.45,
    });
    const knotMesh = new THREE.Mesh(knotGeom, knotMat);
    sculptureGroup.add(knotMesh);

    // 2. Inner brushed titanium faceted core
    const coreGeom = new THREE.IcosahedronGeometry(0.76, 1);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#181820'),
      metalness: 0.94,
      roughness: 0.24,
      anisotropy: 0.75,
      clearcoat: 0.6,
      envMapIntensity: 1.3,
    });
    const coreMesh = new THREE.Mesh(coreGeom, coreMat);
    sculptureGroup.add(coreMesh);

    // 3. Subtle glowing wireframe outline around core
    const edgesGeom = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.02, 1), 12);
    const edgesMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#A855F7'),
      transparent: true,
      opacity: 0.36,
    });
    const edgeCage = new THREE.LineSegments(edgesGeom, edgesMat);
    sculptureGroup.add(edgeCage);

    // 4 & 5. Dual precision orbital metallic rings
    const ringOuterGeom = new THREE.TorusGeometry(2.35, 0.022, 16, 120);
    const ringOuterMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#C4B5FD'),
      metalness: 0.9,
      roughness: 0.18,
      emissive: new THREE.Color('#8B5CF6'),
      emissiveIntensity: 0.35,
    });
    const ringOuter = new THREE.Mesh(ringOuterGeom, ringOuterMat);
    ringOuter.rotation.set(Math.PI / 3, Math.PI / 6, 0);
    sculptureGroup.add(ringOuter);

    const ringInnerGeom = new THREE.TorusGeometry(1.96, 0.018, 16, 100);
    const ringInnerMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#E4E4E7'),
      metalness: 0.95,
      roughness: 0.15,
    });
    const ringInner = new THREE.Mesh(ringInnerGeom, ringInnerMat);
    ringInner.rotation.set(-Math.PI / 4, Math.PI / 3, 0);
    sculptureGroup.add(ringInner);

    // 6, 7, 8. Orbiting optical prism satellites
    const satGeom = new THREE.OctahedronGeometry(0.16, 0);
    const satMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#DDD6FE'),
      metalness: 0.45,
      roughness: 0.1,
      clearcoat: 1.0,
      emissive: new THREE.Color('#7C3AED'),
      emissiveIntensity: 0.4,
    });
    const satellites: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const sat = new THREE.Mesh(satGeom, satMat);
      satellites.push(sat);
      sculptureGroup.add(sat);
    }

    // Atmospheric particles
    const particleCount = isCompactViewport ? 140 : 280;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 18;
      particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 11;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 10 - 1.5;
    }
    const particleGeom = new THREE.BufferGeometry();
    particleGeom.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleTex = createParticleTexture();
    const particleMat = new THREE.PointsMaterial({
      size: 0.11,
      map: particleTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const particleField = new THREE.Points(particleGeom, particleMat);
    scene.add(particleField);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      _pointerTarget.set(nx, ny);
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        const t = e.touches[0];
        const nx = (t.clientX / window.innerWidth) * 2 - 1;
        const ny = -(t.clientY / window.innerHeight) * 2 + 1;
        _pointerTarget.set(nx, ny);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const compact = w < 768;
      camera.aspect = w / h;
      camera.position.z = compact ? 9.4 : 7.8;
      camera.updateProjectionMatrix();
      sculptureGroup.position.x = compact ? 0 : 1.75;
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const onContextLost = (event: Event) => {
      event.preventDefault();
      setFallbackMode(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      if (!prefersReducedMotion) {
        _pointerSmoothed.x = THREE.MathUtils.damp(_pointerSmoothed.x, _pointerTarget.x, 4.5, delta);
        _pointerSmoothed.y = THREE.MathUtils.damp(_pointerSmoothed.y, _pointerTarget.y, 4.5, delta);

        knotMesh.rotation.x = elapsed * 0.14 + _pointerSmoothed.y * 0.35;
        knotMesh.rotation.y = elapsed * 0.22 + _pointerSmoothed.x * 0.45;

        coreMesh.rotation.y = -elapsed * 0.28;
        coreMesh.rotation.z = elapsed * 0.12;
        edgeCage.rotation.y = elapsed * 0.16;
        edgeCage.rotation.x = -elapsed * 0.1;

        ringOuter.rotation.z = elapsed * 0.18;
        ringInner.rotation.z = -elapsed * 0.24;

        sculptureGroup.position.y = 0.05 + Math.sin(elapsed * 0.9) * 0.14;

        for (let i = 0; i < satellites.length; i++) {
          const angle = elapsed * (0.55 + i * 0.15) + (i * Math.PI * 2) / 3;
          const radius = 2.28 + (i % 2) * 0.25;
          satellites[i].position.set(
            Math.cos(angle) * radius,
            Math.sin(angle * 1.3) * 0.65,
            Math.sin(angle) * radius
          );
          satellites[i].rotation.x = elapsed * 0.9 + i;
          satellites[i].rotation.y = elapsed * 0.7;
        }

        particleField.rotation.y = elapsed * 0.025 + _pointerSmoothed.x * 0.08;
        particleField.rotation.x = _pointerSmoothed.y * 0.05;

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _pointerSmoothed.x * 0.42, 3.2, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.15 + _pointerSmoothed.y * 0.28, 3.2, delta);
        camera.lookAt(0, 0, 0);
      }

      renderer.render(scene, camera);

      if (prefersReducedMotion) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      knotGeom.dispose();
      knotMat.dispose();
      coreGeom.dispose();
      coreMat.dispose();
      edgesGeom.dispose();
      edgesMat.dispose();
      ringOuterGeom.dispose();
      ringOuterMat.dispose();
      ringInnerGeom.dispose();
      ringInnerMat.dispose();
      satGeom.dispose();
      satMat.dispose();
      particleGeom.dispose();
      particleMat.dispose();
      particleTex.dispose();
      envTarget.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none" aria-hidden="true">
      {/* Atmospheric radial light bed */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(65% 60% at 68% 45%, rgba(139, 92, 246, 0.18) 0%, rgba(168, 85, 247, 0.06) 40%, rgba(5, 5, 5, 0) 75%)',
        }}
      />
      {fallbackMode ? (
        <div className="absolute right-[8%] top-1/2 -translate-y-1/2 w-[360px] h-[360px] rounded-full border border-[#8B5CF6]/30 bg-gradient-to-br from-[#8B5CF6]/20 via-[#101014] to-[#050505]" />
      ) : (
        <div ref={mountRef} className="w-full h-full" />
      )}
      {/* Bottom vignette so hero flows cleanly into next section */}
      <div
        className="absolute inset-x-0 bottom-0 h-40"
        style={{
          background: 'linear-gradient(to top, #050505 0%, rgba(5, 5, 5, 0) 100%)',
        }}
      />
    </div>
  );
}
