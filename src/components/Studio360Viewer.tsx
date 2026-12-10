import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Camera,
  Columns2,
  Cpu,
  Expand,
  Layers,
  Pause,
  Play,
  Rotate3d,
  Smartphone,
  Sparkles,
  Upload,
  Zap,
} from 'lucide-react';
import {
  BrandName,
  FLAGSHIP_PHONES,
  FlagshipPhone,
  formatINR,
} from '../data/flagships';
import { createKeynoteStudioEnv, disposeKeynoteStudioEnv } from '../three/StudioEnvironment';
import { buildFlagshipPhoneModel, BuiltPhoneRig } from '../three/PhoneModelBuilder';
import { BrandLogo } from './BrandLogo';

interface Studio360ViewerProps {
  selectedPhoneId: string;
  onSelectPhone: (id: string) => void;
  dualMode: boolean;
  onToggleDualMode: (dual: boolean) => void;
  comparePhoneId: string;
  onSelectComparePhone: (id: string) => void;
}

type CameraAnglePreset = 'hero' | 'front' | 'rear' | 'camera' | 'edge' | 'bottom';

const BRAND_FILTERS: ('All' | BrandName)[] = [
  'All',
  'Apple',
  'Samsung',
  'OnePlus',
  'Vivo',
  'Motorola',
];

export const Studio360Viewer: React.FC<Studio360ViewerProps> = ({
  selectedPhoneId,
  onSelectPhone,
  dualMode,
  onToggleDualMode,
  comparePhoneId,
  onSelectComparePhone,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const phonesGroupRef = useRef<THREE.Group | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const primaryRigRef = useRef<BuiltPhoneRig | null>(null);
  const secondaryRigRef = useRef<BuiltPhoneRig | null>(null);

  const [brandFilter, setBrandFilter] = useState<'All' | BrandName>('All');
  const [finishIndex, setFinishIndex] = useState(0);
  const [compareFinishIndex, setCompareFinishIndex] = useState(0);
  const [selectedSkuIdx, setSelectedSkuIdx] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [explodeT, setExplodeT] = useState(0);
  const [foldT, setFoldT] = useState(0.88);
  const [turntableDeg, setTurntableDeg] = useState(25);
  const [showStudioSheet, setShowStudioSheet] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  const [viewMode, setViewMode] = useState<'3d' | 'photo'>('3d');
  const [customPhotoFrames, setCustomPhotoFrames] = useState<Record<string, string[]>>({});
  const [customGlbUrls, setCustomGlbUrls] = useState<Record<string, string>>({});
  const dragStartXRef = useRef<number | null>(null);
  const glbInputRef = useRef<HTMLInputElement>(null);
  const photosInputRef = useRef<HTMLInputElement>(null);

  const primaryPhone: FlagshipPhone =
    FLAGSHIP_PHONES.find((p) => p.id === selectedPhoneId) ?? FLAGSHIP_PHONES[0];
  const comparePhone: FlagshipPhone =
    FLAGSHIP_PHONES.find((p) => p.id === comparePhoneId) ?? FLAGSHIP_PHONES[2];

  const filteredPhones =
    brandFilter === 'All'
      ? FLAGSHIP_PHONES
      : FLAGSHIP_PHONES.filter((p) => p.brand === brandFilter);

  useEffect(() => {
    setFinishIndex(0);
    setSelectedSkuIdx(0);
    setExplodeT(0);
    setFoldT(primaryPhone.foldableType === 'slab' ? 1 : 0.88);
    setShowStudioSheet(false);
    setTurntableDeg(25);
    const hasCustomPhotos = Boolean(customPhotoFrames[primaryPhone.id]?.length);
    if (!primaryPhone.hasRealStudioPhotos && !hasCustomPhotos) {
      setViewMode('3d');
    }
  }, [selectedPhoneId, primaryPhone.foldableType, primaryPhone.hasRealStudioPhotos, customPhotoFrames]);

  useEffect(() => {
    setCompareFinishIndex(0);
  }, [comparePhoneId]);

  // 1. Mount Persistent WebGLRenderer & Studio Lights ONCE (Zero Context Churn!)
  useEffect(() => {
    const container = mountRef.current;
    const sectionEl = sectionRef.current;
    if (!container || !sectionEl) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      32,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.set(2.1, 0.35, 6.8);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.25));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    rendererRef.current = renderer;
    container.appendChild(renderer.domElement);

    const envTex = createKeynoteStudioEnv(renderer);
    scene.environment = envTex;

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.35);
    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);

    const rimLeft = new THREE.DirectionalLight(0xf8fafc, 1.85);
    rimLeft.position.set(-6, 2, -4);
    scene.add(rimLeft);

    const rimRight = new THREE.DirectionalLight(0xfff7ed, 1.35);
    rimRight.position.set(6, -1, -5);
    scene.add(rimRight);

    // Subtle photographic dark studio contact shadow under floating phone
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext('2d')!;
    const sGrad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
    sGrad.addColorStop(0, 'rgba(0,0,0,0.65)');
    sGrad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
    sGrad.addColorStop(1, 'rgba(0,0,0,0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 256, 256);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(4.4, 4.4);
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -2.05;
    scene.add(shadowPlane);

    const phonesGroup = new THREE.Group();
    phonesGroupRef.current = phonesGroup;
    scene.add(phonesGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.8;
    controls.maxDistance = 10.5;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.75;
    controlsRef.current = controls;

    // Pause rendering completely when Studio is scrolled offscreen!
    let isVisible = false;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? false;
      },
      { threshold: 0.01 }
    );
    io.observe(sectionEl);

    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!isVisible) return;

      const t = clock.getElapsedTime();
      if (primaryRigRef.current) {
        primaryRigRef.current.root.position.y = Math.sin(t * 1.4) * 0.032;
      }
      if (secondaryRigRef.current) {
        secondaryRigRef.current.root.position.y = Math.sin(t * 1.4 + 0.8) * 0.032;
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container || container.clientWidth === 0 || container.clientHeight === 0) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      primaryRigRef.current?.dispose();
      secondaryRigRef.current?.dispose();
      shadowTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      disposeKeynoteStudioEnv(renderer);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // 2. Swap Phone Geometry Instantly Inside Persistent Scene (<5ms, zero flicker!)
  useEffect(() => {
    const phonesGroup = phonesGroupRef.current;
    const camera = cameraRef.current;
    if (!phonesGroup || !camera) return;

    // Dispose previous rigs cleanly
    if (primaryRigRef.current) {
      phonesGroup.remove(primaryRigRef.current.root);
      primaryRigRef.current.dispose();
      primaryRigRef.current = null;
    }
    if (secondaryRigRef.current) {
      phonesGroup.remove(secondaryRigRef.current.root);
      secondaryRigRef.current.dispose();
      secondaryRigRef.current = null;
    }

    const customGlbUrl = customGlbUrls[primaryPhone.id];
    const primaryRig = buildFlagshipPhoneModel(primaryPhone, finishIndex);
    primaryRigRef.current = primaryRig;
    if (dualMode) {
      primaryRig.root.position.set(-1.55, 0, 0);
    }
    phonesGroup.add(primaryRig.root);

    // Dynamically load GLTFLoader only when user supplies a custom .glb CAD model
    let disposed = false;
    if (customGlbUrl && !dualMode) {
      import('three/examples/jsm/loaders/GLTFLoader.js').then(({ GLTFLoader }) => {
        if (disposed) return;
        const loader = new GLTFLoader();
        loader.load(customGlbUrl, (gltf) => {
          if (disposed || !phonesGroupRef.current) return;
          const model = gltf.scene;
          const box = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3();
          box.getSize(size);
          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          const scale = 3.35 / maxDim;
          model.scale.setScalar(scale);
          const center = new THREE.Vector3();
          box.getCenter(center);
          model.position.sub(center.multiplyScalar(scale));

          if (primaryRigRef.current) {
            phonesGroupRef.current.remove(primaryRigRef.current.root);
            primaryRigRef.current.dispose();
          }
          phonesGroupRef.current.add(model);
          primaryRigRef.current = {
            root: model,
            setExplode: () => {},
            setFold: () => {},
            dispose: () => {
              model.traverse((obj) => {
                if (obj instanceof THREE.Mesh) {
                  obj.geometry.dispose();
                  const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                  mats.forEach((m) => m?.dispose());
                }
              });
            },
          };
        });
      });
    }

    let secondaryRig: BuiltPhoneRig | null = null;
    if (dualMode) {
      secondaryRig = buildFlagshipPhoneModel(comparePhone, compareFinishIndex);
      secondaryRig.root.position.set(1.55, 0, 0);
      secondaryRigRef.current = secondaryRig;
      phonesGroup.add(secondaryRig.root);
      camera.position.z = Math.max(camera.position.z, 7.2);
    }

    primaryRig.setExplode(explodeT);
    primaryRig.setFold(foldT);
    if (secondaryRig) {
      secondaryRig.setExplode(explodeT * 0.8);
      secondaryRig.setFold(foldT);
    }

    phonesGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material instanceof THREE.Material) {
        if ('wireframe' in obj.material) {
          (obj.material as THREE.MeshStandardMaterial).wireframe = wireframe;
        }
      }
    });

    return () => {
      disposed = true;
    };
  }, [primaryPhone, finishIndex, dualMode, comparePhone, compareFinishIndex, customGlbUrls]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    primaryRigRef.current?.setExplode(explodeT);
    secondaryRigRef.current?.setExplode(explodeT * 0.8);
  }, [explodeT]);

  useEffect(() => {
    primaryRigRef.current?.setFold(foldT);
    secondaryRigRef.current?.setFold(foldT);
  }, [foldT]);

  useEffect(() => {
    phonesGroupRef.current?.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material instanceof THREE.Material) {
        if ('wireframe' in obj.material) {
          (obj.material as THREE.MeshStandardMaterial).wireframe = wireframe;
        }
      }
    });
  }, [wireframe]);

  const setTurntableAngle = (deg: number) => {
    const normDeg = ((deg % 360) + 360) % 360;
    setTurntableDeg(normDeg);
    setShowStudioSheet(false);
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    setAutoRotate(false);
    const rad = THREE.MathUtils.degToRad(normDeg);
    const radius = dualMode ? 7.6 : 6.45;
    cam.position.set(Math.sin(rad) * radius, 0.25, Math.cos(rad) * radius);
    ctrl.target.set(0, 0, 0);
    ctrl.update();
  };

  // Smooth auto-spin support inside Real Picture 360° when Auto-360° is active
  useEffect(() => {
    if (viewMode !== 'photo' || !autoRotate || showStudioSheet) return;
    const id = window.setInterval(() => {
      setTurntableDeg((d) => (d + 1) % 360);
    }, 32);
    return () => window.clearInterval(id);
  }, [viewMode, autoRotate, showStudioSheet]);

  const jumpCameraPreset = (preset: CameraAnglePreset) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    setAutoRotate(false);

    const dist = dualMode ? 7.6 : 6.45;
    if (preset === 'hero') cam.position.set(2.3, 0.45, dist);
    if (preset === 'front') cam.position.set(0, 0, dist);
    if (preset === 'rear') cam.position.set(0, 0.08, -dist);
    if (preset === 'camera') cam.position.set(1.1, 1.25, -3.7);
    if (preset === 'edge') cam.position.set(dist * 0.85, 0.2, 0.9);
    if (preset === 'bottom') cam.position.set(0.35, -3.2, 1.9);
    ctrl.target.set(0, preset === 'camera' ? 0.85 : preset === 'bottom' ? -1.45 : 0, 0);
    ctrl.update();
  };

  const capture4KScreenshot = () => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    const url = renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${primaryPhone.id}-4k-3d-studio.png`;
    a.click();
  };

  const activeSku = primaryPhone.skus[selectedSkuIdx] ?? primaryPhone.skus[0];
  const isFoldableActive =
    primaryPhone.foldableType !== 'slab' ||
    (dualMode && comparePhone.foldableType !== 'slab');

  return (
    <section ref={sectionRef} id="studio-360" className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-10">
      <div className="scroll-reveal mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="cyber-badge inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-mono text-[#F5E1A4]">
            <Rotate3d className="h-3.5 w-3.5" />
            INTERACTIVE 4K 360° PRIVATE VIEWING STUDIO
          </div>
          <h2 className="scroll-clip-title mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            <span className="titanium-text">Every Flagship. Full 360° Inspection.</span>
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-zinc-400">
            Drag anywhere to orbit 360°, scroll to zoom into curved sapphire lenses and brushed titanium chamfers, switch official finishes, unfold the iPhone Duo & Razr hinges, or compare any two flagships side-by-side.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(primaryPhone.hasRealStudioPhotos || Boolean(customPhotoFrames[primaryPhone.id]?.length)) && !dualMode && (
            <div className="studio-pill flex rounded-xl p-1">
              <button
                onClick={() => setViewMode('3d')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === '3d'
                    ? 'bg-amber-400 text-zinc-950'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                360° 3D Studio
              </button>
              <button
                onClick={() => setViewMode('photo')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === 'photo'
                    ? 'bg-amber-400 text-zinc-950'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                Studio Photos (4-Angle)
              </button>
            </div>
          )}
          <input
            ref={photosInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []).sort((a, b) =>
                a.name.localeCompare(b.name, undefined, { numeric: true })
              );
              if (!files.length) return;
              const urls = files.map((f) => URL.createObjectURL(f));
              setCustomPhotoFrames((prev) => ({ ...prev, [primaryPhone.id]: urls }));
              setTurntableDeg(0);
              setViewMode('photo');
              onToggleDualMode(false);
            }}
          />
          <input
            ref={glbInputRef}
            type="file"
            accept=".glb,.gltf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const url = URL.createObjectURL(file);
              setCustomGlbUrls((prev) => ({ ...prev, [primaryPhone.id]: url }));
              setViewMode('3d');
              onToggleDualMode(false);
            }}
          />
          <button
            onClick={() => photosInputRef.current?.click()}
            className="studio-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-200 hover:border-amber-400/50 hover:text-white"
            title="Import real 360° photo sequence images for the selected phone"
          >
            <Upload className="h-3.5 w-3.5 text-amber-400" />
            Import Real 360° Photos
          </button>
          <button
            onClick={() => glbInputRef.current?.click()}
            className="studio-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-200 hover:border-sky-400/50 hover:text-white"
            title="Import a real .glb / .gltf 3D CAD model for the selected phone"
          >
            <Upload className="h-3.5 w-3.5 text-sky-400" />
            Import .GLB Model
          </button>
          <button
            onClick={() => onToggleDualMode(false)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              !dualMode
                ? 'bg-white text-zinc-950'
                : 'studio-pill text-zinc-300 hover:text-white'
            }`}
          >
            <Smartphone className="h-4 w-4" />
            Single 360° Studio
          </button>
          <button
            onClick={() => {
              setViewMode('3d');
              onToggleDualMode(true);
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              dualMode
                ? 'bg-sky-500 text-zinc-950'
                : 'studio-pill text-zinc-300 hover:text-white'
            }`}
          >
            <Columns2 className="h-4 w-4" />
            Dual-Phone 360° Comparison
          </button>
        </div>
      </div>

      <div className="studio-deck-sync scroll-reveal grid gap-6 lg:grid-cols-12">
        <div className="studio-panel relative flex min-h-[540px] flex-col overflow-hidden rounded-3xl lg:col-span-8 lg:min-h-[640px]">
          <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/30 px-4 py-3 backdrop-blur-md">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['hero', 'Hero 3/4'],
                  ['front', 'OLED Front'],
                  ['rear', 'Rear Optics'],
                  ['camera', 'Macro Lenses'],
                  ['edge', 'Titanium Rail'],
                  ['bottom', 'USB-C & Bottom'],
                ] as [CameraAnglePreset, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => jumpCameraPreset(key)}
                  className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition hover:border-sky-400/50 hover:text-white"
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setAutoRotate((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:bg-white/10"
              >
                {autoRotate ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                {autoRotate ? 'Auto-360° On' : 'Auto-360° Off'}
              </button>
              <button
                onClick={() => setWireframe((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                  wireframe
                    ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                    : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                }`}
              >
                <Layers className="h-3 w-3" />
                CAD Mesh
              </button>
              <button
                onClick={capture4KScreenshot}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:bg-white/10"
                title="Download studio render PNG"
              >
                <Camera className="h-3 w-3" />
                Snapshot
              </button>
            </div>
          </div>

          <div className="relative flex-1 bg-black">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(56,189,248,0.08),transparent_60%)]" />
            {(() => {
              const customFrames = customPhotoFrames[primaryPhone.id];
              const hasPhotoMode = Boolean((primaryPhone.hasRealStudioPhotos || customFrames?.length) && !dualMode);
              const showPhotoView = viewMode === 'photo' && hasPhotoMode;
              const presetAngles = customFrames?.length
                ? customFrames.map((src, idx) => ({
                    deg: Math.round((idx / customFrames.length) * 360),
                    label: `${Math.round((idx / customFrames.length) * 360)}° Frame ${idx + 1}`,
                    src,
                  }))
                : [
                    { deg: 0, label: '0° Front Studio', src: `/renders/${primaryPhone.id}-front.jpg` },
                    { deg: 45, label: '45° Three-Quarter Front', src: `/renders/${primaryPhone.id}-q4.jpg` },
                    { deg: 180, label: '180° Rear Studio', src: `/renders/${primaryPhone.id}-rear.jpg` },
                    { deg: 225, label: '225° Three-Quarter Rear', src: `/renders/${primaryPhone.id}-q3.jpg` },
                  ];

              // Compute smooth continuous interpolation for custom frames; clean 3D flip for 4-angle studio sets
              const normDeg = ((turntableDeg % 360) + 360) % 360;
              const isExactQ4 = !customFrames?.length && !showStudioSheet && normDeg === 45;
              const isExactQ3 = !customFrames?.length && !showStudioSheet && normDeg === 225;
              let primarySrc = presetAngles[0].src;
              let secondarySrc = presetAngles[0].src;
              let blendT = 0;

              if (customFrames?.length) {
                const fIdx = Math.floor((normDeg / 360) * presetAngles.length) % presetAngles.length;
                primarySrc = presetAngles[fIdx].src;
                secondarySrc = presetAngles[(fIdx + 1) % presetAngles.length].src;
                blendT = ((normDeg / 360) * presetAngles.length) % 1;
              }

              const activeLabel = showStudioSheet
                ? '4-Angle Studio Sheet'
                : `${normDeg}° Studio Turntable`;

              return (
                <>
                  <div
                    ref={mountRef}
                    className={`h-full min-h-[440px] w-full cursor-grab active:cursor-grabbing ${
                      showPhotoView ? 'hidden' : 'block'
                    }`}
                  />

                  {showPhotoView && (
                    <div
                      className="flex h-full min-h-[440px] w-full select-none flex-col items-center justify-between bg-black p-6 cursor-ew-resize"
                      onMouseDown={(e) => {
                        dragStartXRef.current = e.clientX;
                        setAutoRotate(false);
                      }}
                      onMouseMove={(e) => {
                        if (dragStartXRef.current === null) return;
                        const dx = e.clientX - dragStartXRef.current;
                        dragStartXRef.current = e.clientX;
                        setShowStudioSheet(false);
                        setTurntableDeg((prev) => ((prev + Math.round(dx * 0.65)) % 360 + 360) % 360);
                      }}
                      onMouseUp={() => {
                        dragStartXRef.current = null;
                      }}
                      onMouseLeave={() => {
                        dragStartXRef.current = null;
                      }}
                    >
                      <div className="flex w-full items-center justify-between text-xs font-mono text-zinc-400">
                        <span className="text-amber-300">
                          {customFrames?.length ? 'IMPORTED REAL 360° PHOTOS' : 'STUDIO PHOTO VIEW'} • {activeLabel}
                        </span>
                        <span>DRAG LEFT / RIGHT FOR SMOOTH 360° SPIN</span>
                      </div>

                      <div
                        className="relative my-4 flex h-[380px] w-full items-center justify-center overflow-hidden"
                        style={{ perspective: '1600px' }}
                      >
                        {showStudioSheet ? (
                          <img
                            src={`/renders/${primaryPhone.id}-sheet.jpg`}
                            alt={`${primaryPhone.modelName} 4-Angle Studio Sheet`}
                            draggable={false}
                            className="max-h-[380px] w-auto object-contain mix-blend-lighten"
                          />
                        ) : isExactQ4 || isExactQ3 ? (
                          <img
                            src={`/renders/${primaryPhone.id}-${isExactQ4 ? 'q4' : 'q3'}.jpg`}
                            alt={`${primaryPhone.modelName} studio three-quarter angle`}
                            draggable={false}
                            className="max-h-[380px] w-auto object-contain mix-blend-lighten"
                          />
                        ) : customFrames?.length ? (
                          <div className="relative flex h-full w-full items-center justify-center">
                            <img
                              src={primarySrc}
                              alt={`${primaryPhone.modelName} studio view`}
                              draggable={false}
                              className="max-h-[380px] w-auto object-contain mix-blend-lighten"
                              style={{ opacity: 1 - blendT }}
                            />
                            {blendT > 0.005 && (
                              <img
                                src={secondarySrc}
                                alt={`${primaryPhone.modelName} studio blend`}
                                draggable={false}
                                className="pointer-events-none absolute max-h-[380px] w-auto object-contain mix-blend-lighten"
                                style={{ opacity: blendT }}
                              />
                            )}
                          </div>
                        ) : (
                          /* True 3D CSS Physical Front/Back Turntable Flip (0-360° with zero ghosting!) */
                          <div
                            className="relative flex h-[380px] w-[220px] items-center justify-center"
                            style={{
                              transformStyle: 'preserve-3d',
                              transform: `rotateY(${normDeg}deg)`,
                            }}
                          >
                            <img
                              src={`/renders/${primaryPhone.id}-front.jpg`}
                              alt={`${primaryPhone.modelName} front studio`}
                              draggable={false}
                              className="absolute max-h-[380px] w-auto object-contain mix-blend-lighten"
                              style={{ backfaceVisibility: 'hidden', transform: 'translateZ(6px)' }}
                            />
                            <img
                              src={`/renders/${primaryPhone.id}-rear.jpg`}
                              alt={`${primaryPhone.modelName} rear studio`}
                              draggable={false}
                              className="absolute max-h-[380px] w-auto object-contain mix-blend-lighten"
                              style={{
                                backfaceVisibility: 'hidden',
                                transform: 'rotateY(180deg) translateZ(6px)',
                              }}
                            />
                          </div>
                        )}
                      </div>

                      <div className="flex max-w-full flex-wrap items-center justify-center gap-2">
                        {presetAngles.length <= 8 ? (
                          <>
                            {presetAngles.map((ang) => {
                              const isActive = !showStudioSheet && Math.abs(normDeg - ang.deg) < 12;
                              return (
                                <button
                                  key={ang.label}
                                  onClick={() => {
                                    setAutoRotate(false);
                                    setShowStudioSheet(false);
                                    setTurntableDeg(ang.deg);
                                  }}
                                  className={`rounded-lg border px-3 py-1.5 text-[11px] font-medium transition ${
                                    isActive
                                      ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                                      : 'border-white/10 bg-white/5 text-zinc-400 hover:text-white'
                                  }`}
                                >
                                  {ang.label}
                                </button>
                              );
                            })}
                            {!customFrames?.length && (
                              <button
                                onClick={() => {
                                  setAutoRotate(false);
                                  setShowStudioSheet(true);
                                }}
                                className={`rounded-lg border px-3 py-1.5 text-[11px] font-medium transition ${
                                  showStudioSheet
                                    ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                                    : 'border-white/10 bg-white/5 text-zinc-400 hover:text-white'
                                }`}
                              >
                                4-Angle Studio Sheet
                              </button>
                            )}
                          </>
                        ) : (
                          <input
                            type="range"
                            min={0}
                            max={359}
                            value={normDeg}
                            onChange={(e) => setTurntableDeg(parseInt(e.target.value, 10))}
                            className="w-72 accent-amber-400"
                          />
                        )}
                      </div>
                    </div>
                  )}
                </>
              );
            })()}

            {dualMode ? (
              <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex justify-between gap-4">
                <div className="studio-pill rounded-xl px-3.5 py-2">
                  <div className="text-[10px] font-mono text-sky-400">LEFT UNIT • {primaryPhone.brand}</div>
                  <div className="text-sm font-semibold text-white">{primaryPhone.modelName}</div>
                </div>
                <div className="studio-pill rounded-xl px-3.5 py-2 text-right">
                  <div className="text-[10px] font-mono text-amber-400">RIGHT UNIT • {comparePhone.brand}</div>
                  <div className="text-sm font-semibold text-white">{comparePhone.modelName}</div>
                </div>
              </div>
            ) : viewMode === '3d' ? (
              <div className="pointer-events-none absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/10 bg-black/50 px-3 py-1.5 text-[11px] font-mono text-zinc-300 backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-sky-400" />
                DRAG TO ROTATE 360° • PINCH/SCROLL TO ZOOM
              </div>
            ) : null}
          </div>

          <div className="grid gap-4 border-t border-white/10 bg-black/40 px-5 py-3.5 sm:grid-cols-3">
            <div>
              <div className="flex items-center justify-between text-[11px] font-mono text-zinc-300">
                <span className="flex items-center gap-1.5">
                  <Rotate3d className="h-3.5 w-3.5 text-emerald-400" />
                  360° TURNTABLE SCRUBBER
                </span>
                <span className="text-emerald-300">{turntableDeg}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                step={1}
                value={turntableDeg}
                onChange={(e) => setTurntableAngle(parseInt(e.target.value, 10))}
                className="mt-1.5 h-1.5 w-full cursor-pointer accent-emerald-400"
              />
            </div>
            <div>
              <div className="flex items-center justify-between text-[11px] font-mono text-zinc-300">
                <span className="flex items-center gap-1.5">
                  <Expand className="h-3.5 w-3.5 text-amber-400" />
                  EXPLODED SILICON & OPTICS VIEW
                </span>
                <span className="text-amber-300">{Math.round(explodeT * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explodeT}
                onChange={(e) => setExplodeT(parseFloat(e.target.value))}
                className="mt-1.5 h-1.5 w-full cursor-pointer accent-amber-400"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] font-mono text-zinc-300">
                <span className="flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-sky-400" />
                  {isFoldableActive ? 'HINGE UNFOLD ANGLE (DUO / RAZR)' : 'HINGE ANGLE (SELECT DUO OR RAZR)'}
                </span>
                <span className="text-sky-300">{Math.round(foldT * 180)}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                disabled={!isFoldableActive}
                value={foldT}
                onChange={(e) => setFoldT(parseFloat(e.target.value))}
                className="mt-1.5 h-1.5 w-full cursor-pointer accent-sky-400 disabled:opacity-35"
              />
            </div>
          </div>
        </div>

        <div className="studio-panel flex flex-col justify-between rounded-3xl p-6 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-mono font-semibold text-white">
                <BrandLogo brand={primaryPhone.brand} className="h-3.5 text-zinc-100" />
                <span className="text-zinc-400">• {primaryPhone.launchYear}</span>
              </span>
              {primaryPhone.isConceptAddition && (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-2 py-1 text-[10px] font-mono text-amber-300">
                  <Sparkles className="h-3 w-3" /> ADDED DUO SERIES
                </span>
              )}
            </div>

            <h3 className="mt-3 font-display text-2xl font-bold text-white">
              {primaryPhone.modelName}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              {primaryPhone.tagline}
            </p>

            <div className="mt-5">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Official Finish</span>
                <span className="font-medium text-white">
                  {primaryPhone.finishes[finishIndex]?.name}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {primaryPhone.finishes.map((fin, idx) => (
                  <button
                    key={fin.name}
                    onClick={() => setFinishIndex(idx)}
                    className={`group flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs transition ${
                      finishIndex === idx
                        ? 'border-sky-400 bg-sky-500/15 text-white'
                        : 'border-white/10 bg-white/5 text-zinc-400 hover:border-white/25'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/30"
                      style={{ backgroundColor: fin.frameHex }}
                    />
                    {fin.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <div className="text-xs text-zinc-400">Select Configuration (SKU {activeSku.skuId})</div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {primaryPhone.skus.map((sku, idx) => (
                  <button
                    key={sku.skuId}
                    onClick={() => setSelectedSkuIdx(idx)}
                    className={`rounded-xl border px-3 py-2 text-left transition ${
                      selectedSkuIdx === idx
                        ? 'border-sky-400 bg-sky-500/15'
                        : 'border-white/10 bg-white/5 hover:border-white/20'
                    }`}
                  >
                    <div className="text-xs font-semibold text-white">{sku.variant}</div>
                    <div className="text-[11px] font-mono text-zinc-400">
                      {formatINR(sku.launchPriceInr)}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {dualMode && (
              <div className="mt-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5">
                <label className="block text-[11px] font-mono font-semibold text-amber-300">
                  COMPARE AGAINST (RIGHT 3D UNIT)
                </label>
                <select
                  value={comparePhoneId}
                  onChange={(e) => onSelectComparePhone(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
                >
                  {FLAGSHIP_PHONES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.brand} — {p.modelName} ({p.launchYear})
                    </option>
                  ))}
                </select>
                <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-300">
                  <span>GB6: {comparePhone.geekbench6Multi.toLocaleString()}</span>
                  <span>{comparePhone.batteryMah} mAh</span>
                  <span>{formatINR(comparePhone.skus[0].launchPriceInr)}</span>
                </div>
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-white/5 p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400">
                  <Cpu className="h-3 w-3 text-sky-400" /> CHIPSET
                </div>
                <div className="mt-1 text-xs font-semibold text-white">{primaryPhone.chipset}</div>
              </div>
              <div className="rounded-xl bg-white/5 p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400">
                  <Zap className="h-3 w-3 text-amber-400" /> GEEKBENCH 6
                </div>
                <div className="mt-1 text-xs font-semibold text-white">
                  {primaryPhone.geekbench6Multi.toLocaleString()} Multi
                </div>
              </div>
              <div className="rounded-xl bg-white/5 p-3">
                <div className="text-[10px] font-mono text-zinc-400">DISPLAY & HZ</div>
                <div className="mt-1 text-xs font-semibold text-white">
                  {primaryPhone.displayInches}" • {primaryPhone.refreshRateHz}Hz
                </div>
              </div>
              <div className="rounded-xl bg-white/5 p-3">
                <div className="text-[10px] font-mono text-zinc-400">BATTERY / CHARGE</div>
                <div className="mt-1 text-xs font-semibold text-white">
                  {primaryPhone.batteryMah} mAh • {primaryPhone.wiredChargingW}W
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-1.5 border-t border-white/10 pt-3">
              <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                CAMERA ARRAY & VALUE SCORE ({activeSku.valueScore}/100)
              </div>
              {primaryPhone.cameraSpecs.map((cs) => (
                <div key={cs} className="flex items-center gap-2 text-xs text-zinc-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                  {cs}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-zinc-500">
            <span>Best For: {primaryPhone.bestForCustomer}</span>
            <span className="font-mono">{primaryPhone.source}</span>
          </div>
        </div>
      </div>

      <div className="scroll-reveal mt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-semibold text-white">
            Select Any Flagship Phone for 4K 360° View ({filteredPhones.length} Models)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {BRAND_FILTERS.map((brand) => (
              <button
                key={brand}
                onClick={() => setBrandFilter(brand)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  brandFilter === brand
                    ? 'bg-white text-zinc-950'
                    : 'studio-pill text-zinc-300 hover:text-white'
                }`}
              >
                {brand !== 'All' && <BrandLogo brand={brand} className="h-3" />}
                {brand === 'All' ? 'All Brands' : brand === 'Samsung' || brand === 'Vivo' ? null : brand}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filteredPhones.map((phone) => {
            const isSelected = phone.id === primaryPhone.id;
            return (
              <button
                key={phone.id}
                onClick={() => onSelectPhone(phone.id)}
                className={`model-card-item group rounded-2xl border p-3.5 text-left transition ${
                  isSelected
                    ? 'border-sky-400 bg-sky-500/15 shadow-[0_0_30px_-10px_rgba(56,189,248,0.45)]'
                    : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="inline-flex items-center gap-1.5 text-zinc-300">
                    <BrandLogo brand={phone.brand} className="h-3 text-zinc-200" />
                    <span className="text-zinc-500">{phone.launchYear}</span>
                  </span>
                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-zinc-200">
                    {phone.foldableType === 'slab' ? `${phone.displayInches}"` : phone.foldableType.toUpperCase()}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-white group-hover:text-sky-300">
                    {phone.modelName}
                  </span>
                  {phone.hasRealStudioPhotos && (
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-mono font-semibold text-amber-300">
                      REAL PHOTO
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-400">
                  <span>{formatINR(phone.skus[0].launchPriceInr)}</span>
                  <span className="font-mono text-sky-300">GB6 {phone.geekbench6Multi.toLocaleString()}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
