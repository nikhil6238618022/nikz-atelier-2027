import * as THREE from 'three';
import { FlagshipPhone, PhoneFinish } from '../data/flagships';
import { getProceduralTexturePack } from './StudioEnvironment';
import { getPhoneScreenTexture } from './ScreenTextureFactory';
import { getRearBackplateTextures } from './RearBrandingFactory';

export interface BuiltPhoneRig {
  root: THREE.Group;
  setExplode: (t: number) => void;
  setFold: (t: number) => void;
  dispose: () => void;
}

const photoTexLoader = new THREE.TextureLoader();
const photoTexCache = new Map<string, THREE.Texture>();

function getStudioPhotoTexture(url: string): THREE.Texture {
  const cached = photoTexCache.get(url);
  if (cached) return cached;
  const tex = photoTexLoader.load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  photoTexCache.set(url, tex);
  return tex;
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width * 0.45, height * 0.45);

  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

function normalizePlanarUVs(geom: THREE.BufferGeometry, width: number, height: number) {
  const pos = geom.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv[i * 2] = (x + width / 2) / width;
    uv[i * 2 + 1] = (y + height / 2) / height;
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

function createRoundedPlateGeometry(
  width: number,
  height: number,
  depth: number,
  radius: number,
  bevelSize = 0.012
): THREE.ExtrudeGeometry {
  const shape = createRoundedRectShape(
    width - bevelSize * 2,
    height - bevelSize * 2,
    Math.max(0.02, radius - bevelSize)
  );
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.005, depth - bevelSize * 2),
    bevelEnabled: bevelSize > 0,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 4,
    curveSegments: 18,
  });
  geom.center();
  return geom;
}

function createPlanarRoundedFace(width: number, height: number, radius: number): THREE.ShapeGeometry {
  const shape = createRoundedRectShape(width, height, radius);
  const geom = new THREE.ShapeGeometry(shape, 18);
  normalizePlanarUVs(geom, width, height);
  return geom;
}

/**
 * 5-layer optical camera barrel:
 * Outer machined collar -> polished specular chamfer lip -> inner stepped black housing
 * -> multi-coated AR optical sensor element -> curved convex sapphire crystal dome
 */
function createSapphireLens(
  radius: number,
  height: number,
  ringMat: THREE.Material,
  darkAnodizedMat: THREE.Material,
  sapphireDomeMat: THREE.Material,
  opticsTex: THREE.Texture,
  isSteppedRibbed = false
): THREE.Group {
  const lensGroup = new THREE.Group();

  const outerRingGeom = new THREE.CylinderGeometry(radius, radius * 1.05, height, 40, 1, false);
  outerRingGeom.rotateX(Math.PI / 2);
  const outerRing = new THREE.Mesh(outerRingGeom, ringMat);
  lensGroup.add(outerRing);

  // Polished chamfered specular lip
  const lipGeom = new THREE.TorusGeometry(radius * 0.94, radius * 0.052, 10, 40);
  const lip = new THREE.Mesh(lipGeom, ringMat);
  lip.position.z = height * 0.5;
  lensGroup.add(lip);

  // Samsung S25 Ultra thick dark concentric stepped collar
  if (isSteppedRibbed) {
    const stepRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.87, radius * 0.04, 8, 36),
      darkAnodizedMat
    );
    stepRing.position.z = height * 0.51;
    lensGroup.add(stepRing);
  }

  const innerTubeGeom = new THREE.CylinderGeometry(radius * 0.85, radius * 0.8, height + 0.003, 36);
  innerTubeGeom.rotateX(Math.PI / 2);
  const innerTube = new THREE.Mesh(innerTubeGeom, darkAnodizedMat);
  innerTube.position.z = 0.001;
  lensGroup.add(innerTube);

  const opticsMat = new THREE.MeshStandardMaterial({
    map: opticsTex,
    roughness: 0.09,
    metalness: 0.35,
    envMapIntensity: 1.7,
  });
  const opticsDisc = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.82, 36), opticsMat);
  opticsDisc.position.z = height * 0.44;
  lensGroup.add(opticsDisc);

  const domeRadius = radius * 1.45;
  const domeGeom = new THREE.SphereGeometry(domeRadius, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.22);
  domeGeom.rotateX(Math.PI / 2);
  const domeMesh = new THREE.Mesh(domeGeom, sapphireDomeMat);
  domeMesh.position.z = height * 0.46 - domeRadius * Math.cos(Math.PI * 0.22);
  lensGroup.add(domeMesh);

  return lensGroup;
}

/**
 * Adds precision side buttons, recessed Camera Control / Alert Slider, SIM tray,
 * antenna split bands, recessed oval USB-C cavity & asymmetric speaker pinholes.
 */
function addSideHardwareDetails(
  parent: THREE.Group,
  w: number,
  h: number,
  d: number,
  frameMat: THREE.Material,
  darkMat: THREE.Material,
  accentMat: THREE.Material,
  brand: FlagshipPhone['brand'],
  isFoldableHalf = false
) {
  // Power Button (Right side when looking at front: +X)
  const powerBtn = new THREE.Mesh(
    createRoundedPlateGeometry(0.024, 0.29, d * 0.3, 0.008, 0.004),
    frameMat
  );
  powerBtn.position.set(w / 2 + 0.006, h * 0.14, 0);
  parent.add(powerBtn);

  // Volume Buttons (Right on Samsung, Left on Apple/OnePlus/Vivo/Moto)
  const volSide = brand === 'Samsung' ? 1 : -1;
  const volY = brand === 'Samsung' ? h * 0.28 : h * 0.18;
  const volUp = new THREE.Mesh(
    createRoundedPlateGeometry(0.024, brand === 'Samsung' ? 0.34 : 0.155, d * 0.3, 0.008, 0.004),
    frameMat
  );
  volUp.position.set(volSide * (w / 2 + 0.006), volY, 0);
  parent.add(volUp);

  if (brand !== 'Samsung') {
    const volDown = new THREE.Mesh(
      createRoundedPlateGeometry(0.024, 0.155, d * 0.3, 0.008, 0.004),
      frameMat
    );
    volDown.position.set(volSide * (w / 2 + 0.006), volY - 0.195, 0);
    parent.add(volDown);
  }

  if (brand === 'Apple' && !isFoldableHalf) {
    // Action Button (Left rail above volume)
    const actionBtn = new THREE.Mesh(
      createRoundedPlateGeometry(0.024, 0.095, d * 0.28, 0.008, 0.004),
      frameMat
    );
    actionBtn.position.set(-w / 2 - 0.006, h * 0.31, 0);
    parent.add(actionBtn);

    // Recessed Sapphire Camera Control Button + metal collar (Lower right rail)
    const camCtrlRim = new THREE.Mesh(
      createRoundedPlateGeometry(0.014, 0.21, d * 0.34, 0.007, 0.002),
      frameMat
    );
    camCtrlRim.position.set(w / 2 + 0.001, -h * 0.21, 0);
    parent.add(camCtrlRim);

    const camCtrl = new THREE.Mesh(
      createRoundedPlateGeometry(0.015, 0.19, d * 0.28, 0.006, 0.001),
      darkMat
    );
    camCtrl.position.set(w / 2 + 0.002, -h * 0.21, 0);
    parent.add(camCtrl);

    // Precision SIM Tray Outline + Eject Pinhole (Lower left rail)
    const simTray = new THREE.Mesh(
      createRoundedPlateGeometry(0.006, 0.28, d * 0.36, 0.008, 0.001),
      darkMat
    );
    simTray.position.set(-w / 2 - 0.001, -h * 0.16, 0);
    parent.add(simTray);
  }

  if (brand === 'OnePlus') {
    const slider = new THREE.Mesh(
      createRoundedPlateGeometry(0.026, 0.125, d * 0.32, 0.008, 0.004),
      accentMat
    );
    slider.position.set(-w / 2 - 0.007, h * 0.3, 0);
    parent.add(slider);
  }

  if (!isFoldableHalf) {
    // Recessed Oval USB-C Port Rim + Dark Cavity + Gold/Metal Tongue
    const usbcRim = new THREE.Mesh(
      createRoundedPlateGeometry(0.205, 0.012, d * 0.42, 0.012, 0.002),
      frameMat
    );
    usbcRim.position.set(0, -h / 2 + 0.001, 0);
    parent.add(usbcRim);

    const usbcCavity = new THREE.Mesh(
      createRoundedPlateGeometry(0.185, 0.014, d * 0.35, 0.01, 0.002),
      darkMat
    );
    usbcCavity.position.set(0, -h / 2 + 0.002, 0);
    parent.add(usbcCavity);

    const usbcTongue = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.011, d * 0.09), accentMat);
    usbcTongue.position.set(0, -h / 2 + 0.001, 0);
    parent.add(usbcTongue);

    // Pentalobe / Torx Flanking Screws + Asymmetric Drilled Speaker Pinholes
    [-0.145, 0.145].forEach((sx) => {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.013, 12), accentMat);
      screw.position.set(sx, -h / 2 + 0.002, 0);
      parent.add(screw);
    });

    const speakerOffsets = [-0.42, -0.34, -0.26, 0.24, 0.31, 0.38, 0.45, 0.52];
    speakerOffsets.forEach((ox) => {
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.014, 10), darkMat);
      hole.position.set(ox, -h / 2 + 0.002, 0);
      parent.add(hole);
    });

    // Precision Antenna Split Bands (exact real-world corners)
    const bandPositions: [number, number][] = [
      [-w / 2, h * 0.39],
      [w / 2, h * 0.39],
      [-w / 2, -h * 0.39],
      [w / 2, -h * 0.39],
    ];
    bandPositions.forEach(([bx, by]) => {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.015, d * 0.92), darkMat);
      band.position.set(bx, by, 0);
      parent.add(band);
    });
  }
}

/**
 * Adds top earpiece micro-slit + 3D recessed front selfie camera optic on top of front display
 */
function addFrontOpticsDetails(
  displayGroup: THREE.Group,
  phone: FlagshipPhone,
  h: number,
  d: number,
  darkAnodizedMat: THREE.Material,
  sapphireDomeMat: THREE.Material
) {
  const textures = getProceduralTexturePack();
  // Earpiece speaker micro-slit right at top bezel edge
  const earpiece = new THREE.Mesh(
    createRoundedPlateGeometry(0.28, 0.014, 0.006, 0.006, 0.001),
    darkAnodizedMat
  );
  earpiece.position.set(0, h * 0.478, d / 2 + 0.007);
  displayGroup.add(earpiece);

  // Subtle physical front selfie lens glass reflection (inside Dynamic Island or punch-hole)
  const frontLens = new THREE.Mesh(
    new THREE.CircleGeometry(phone.brand === 'Apple' ? 0.024 : 0.026, 20),
    new THREE.MeshStandardMaterial({
      map: textures.lensOpticsMap,
      roughness: 0.1,
      metalness: 0.4,
    })
  );
  frontLens.position.set(phone.brand === 'Apple' ? 0.095 : 0, h * 0.438, d / 2 + 0.0085);
  displayGroup.add(frontLens);

  const frontGlassDot = new THREE.Mesh(
    new THREE.CircleGeometry(phone.brand === 'Apple' ? 0.024 : 0.026, 20),
    sapphireDomeMat
  );
  frontGlassDot.position.set(phone.brand === 'Apple' ? 0.095 : 0, h * 0.438, d / 2 + 0.009);
  displayGroup.add(frontGlassDot);
}

/**
 * NOTE ON REAR COORDINATE ORIENTATION:
 * Phone front faces +Z; phone rear faces -Z.
 * When looking directly at the BACK of the phone from -Z:
 *   +X = LEFT side of the rear
 *   -X = RIGHT side of the rear
 * All rear camera islands & lenses use +X for top-left rear placement to match real hardware!
 */
function buildRearCameraSystem(
  phone: FlagshipPhone,
  finish: PhoneFinish,
  w: number,
  h: number,
  d: number,
  frameMat: THREE.Material,
  darkAnodizedMat: THREE.Material,
  sapphireDomeMat: THREE.Material,
  knurledMat: THREE.Material
): THREE.Group {
  const camGroup = new THREE.Group();
  const backZ = -d / 2;
  const textures = getProceduralTexturePack();

  const flashMat = new THREE.MeshPhysicalMaterial({
    map: textures.fresnelFlashMap,
    emissiveMap: textures.fresnelFlashMap,
    emissive: new THREE.Color(0xfff1c9),
    emissiveIntensity: 0.16,
    roughness: 0.12,
    clearcoat: 1.0,
  });

  const lidarMat = new THREE.MeshPhysicalMaterial({
    color: 0x050509,
    roughness: 0.05,
    metalness: 0.25,
    clearcoat: 1.0,
    iridescence: 0.6,
  });

  // Use finish.backHex directly (prevents pure white blow-out when backMat uses a map!)
  const glossyPlateauMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(finish.backHex).multiplyScalar(0.95),
    metalness: 0.24,
    roughness: 0.24,
    clearcoat: 0.6,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.1,
  });

  if (phone.archetype === 'apple-pro-square') {
    // Top-left of rear (+X)
    const lx = w * 0.21;
    const ly = h * 0.32;
    const island = new THREE.Mesh(
      createRoundedPlateGeometry(w * 0.48, w * 0.5, 0.036, 0.16, 0.015),
      glossyPlateauMat
    );
    island.position.set(lx, ly, backZ - 0.014);
    camGroup.add(island);

    const r = 0.142;
    // Left column of island (+0.155) = Main + Ultra-Wide; inner right (-0.155) = 5x Tetraprism
    const lens1 = createSapphireLens(r, 0.054, frameMat, darkAnodizedMat, sapphireDomeMat, textures.lensOpticsMap);
    lens1.rotation.y = Math.PI;
    lens1.position.set(lx + 0.155, ly + 0.155, backZ - 0.044);

    const lens2 = createSapphireLens(r, 0.054, frameMat, darkAnodizedMat, sapphireDomeMat, textures.lensOpticsMap);
    lens2.rotation.y = Math.PI;
    lens2.position.set(lx + 0.155, ly - 0.155, backZ - 0.044);

    const lens3 = createSapphireLens(r, 0.054, frameMat, darkAnodizedMat, sapphireDomeMat, textures.periscopeOpticsMap);
    lens3.rotation.y = Math.PI;
    lens3.position.set(lx - 0.155, ly, backZ - 0.044);

    const flashRim = new THREE.Mesh(new THREE.RingGeometry(0.048, 0.055, 24), frameMat);
    flashRim.rotation.y = Math.PI;
    flashRim.position.set(lx - 0.155, ly + 0.205, backZ - 0.033);
    const flash = new THREE.Mesh(new THREE.CircleGeometry(0.049, 24), flashMat);
    flash.rotation.y = Math.PI;
    flash.position.set(lx - 0.155, ly + 0.205, backZ - 0.034);

    const lidar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.01, 24), lidarMat);
    lidar.rotation.x = Math.PI / 2;
    lidar.position.set(lx - 0.155, ly - 0.205, backZ - 0.032);

    camGroup.add(lens1, lens2, lens3, flashRim, flash, lidar);
  } else if (phone.archetype === 'apple-pro-bar' || phone.archetype === 'apple-duo-fold') {
    const barW = w * 0.89;
    const barH = w * 0.45;
    const cy = h * 0.335;
    const bar = new THREE.Mesh(
      createRoundedPlateGeometry(barW, barH, 0.044, 0.16, 0.016),
      frameMat
    );
    bar.position.set(0, cy, backZ - 0.016);
    camGroup.add(bar);

    // 3 lenses on the LEFT (+X) side of the horizontal Pro plateau
    const r = 0.134;
    const leftX = w * 0.22;
    const lens1 = createSapphireLens(r, 0.054, frameMat, darkAnodizedMat, sapphireDomeMat, textures.lensOpticsMap);
    lens1.rotation.y = Math.PI;
    lens1.position.set(leftX + 0.145, cy + 0.145, backZ - 0.048);

    const lens2 = createSapphireLens(r, 0.054, frameMat, darkAnodizedMat, sapphireDomeMat, textures.lensOpticsMap);
    lens2.rotation.y = Math.PI;
    lens2.position.set(leftX + 0.145, cy - 0.145, backZ - 0.048);

    const lens3 = createSapphireLens(r, 0.054, frameMat, darkAnodizedMat, sapphireDomeMat, textures.periscopeOpticsMap);
    lens3.rotation.y = Math.PI;
    lens3.position.set(leftX - 0.155, cy, backZ - 0.048);

    // Flash + Mic + LiDAR on the FAR RIGHT (-X) side of the horizontal Pro plateau
    const flash = new THREE.Mesh(new THREE.CircleGeometry(0.048, 24), flashMat);
    flash.rotation.y = Math.PI;
    flash.position.set(-w * 0.29, cy + 0.12, backZ - 0.04);

    const lidar = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.012, 24), lidarMat);
    lidar.rotation.x = Math.PI / 2;
    lidar.position.set(-w * 0.29, cy - 0.12, backZ - 0.038);

    const rearMic = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 12), darkAnodizedMat);
    rearMic.rotation.x = Math.PI / 2;
    rearMic.position.set(-w * 0.29, cy, backZ - 0.038);

    camGroup.add(lens1, lens2, lens3, flash, lidar, rearMic);
  } else if (phone.archetype === 'samsung-ultra') {
    // 3 primary lenses in TOP-LEFT (+X) vertical column; 2 secondary sensors to the right (+X - 0.24)
    const col1X = w * 0.26;
    const col2X = w * 0.02;
    const topY = h * 0.37;
    const stepY = 0.34;
    const rMain = 0.132;
    const isS25 = phone.modelName.includes('S25');
    const isS26 = phone.modelName.includes('S26');

    if (isS26) {
      // S26 Ultra authentic raised pill island behind the 3 main vertical lenses
      const pill = new THREE.Mesh(
        createRoundedPlateGeometry(0.35, 1.02, 0.026, 0.16, 0.012),
        glossyPlateauMat
      );
      pill.position.set(col1X, topY - stepY, backZ - 0.012);
      camGroup.add(pill);
    }

    const l1 = createSapphireLens(rMain, 0.056, frameMat, darkAnodizedMat, sapphireDomeMat, textures.lensOpticsMap, isS25);
    l1.rotation.y = Math.PI;
    l1.position.set(col1X, topY, backZ - (isS26 ? 0.032 : 0.024));

    const l2 = createSapphireLens(rMain, 0.056, frameMat, darkAnodizedMat, sapphireDomeMat, textures.lensOpticsMap, isS25);
    l2.rotation.y = Math.PI;
    l2.position.set(col1X, topY - stepY, backZ - (isS26 ? 0.032 : 0.024));

    const l3 = createSapphireLens(rMain, 0.056, frameMat, darkAnodizedMat, sapphireDomeMat, textures.periscopeOpticsMap, isS25);
    l3.rotation.y = Math.PI;
    l3.position.set(col1X, topY - stepY * 2, backZ - (isS26 ? 0.032 : 0.024));

    const l4 = createSapphireLens(0.088, 0.045, frameMat, darkAnodizedMat, sapphireDomeMat, textures.lensOpticsMap, isS25);
    l4.rotation.y = Math.PI;
    l4.position.set(col2X, topY - stepY * 0.45, backZ - 0.02);

    const l5 = createSapphireLens(0.088, 0.045, frameMat, darkAnodizedMat, sapphireDomeMat, textures.lensOpticsMap, isS25);
    l5.rotation.y = Math.PI;
    l5.position.set(col2X, topY - stepY * 1.45, backZ - 0.02);

    const flash = new THREE.Mesh(new THREE.CircleGeometry(0.036, 20), flashMat);
    flash.rotation.y = Math.PI;
    flash.position.set(col2X, topY - stepY * 0.95, backZ - 0.008);

    camGroup.add(l1, l2, l3, l4, l5, flash);
  } else if (phone.archetype === 'samsung-compact') {
    const cx = w * 0.28;
    const topY = h * 0.36;
    for (let i = 0; i < 3; i++) {
      const l = createSapphireLens(0.115, 0.05, frameMat, darkAnodizedMat, sapphireDomeMat, textures.lensOpticsMap);
      l.rotation.y = Math.PI;
      l.position.set(cx, topY - i * 0.29, backZ - 0.022);
      camGroup.add(l);
    }
    const flash = new THREE.Mesh(new THREE.CircleGeometry(0.035, 20), flashMat);
    flash.rotation.y = Math.PI;
    flash.position.set(cx - 0.22, topY - 0.14, backZ - 0.006);
    camGroup.add(flash);
  } else if (phone.archetype === 'oneplus-circle') {
    const isOP13 = phone.modelName.includes('13');
    const cx = w * 0.14;
    const cy = h * 0.26;
    const discR = w * 0.31;

    if (!isOP13) {
      // OnePlus 12 signature curved stainless bridge extending cleanly to left edge
      const bridge = new THREE.Mesh(
        createRoundedPlateGeometry(w * 0.36, discR * 1.55, 0.034, 0.12, 0.01),
        frameMat
      );
      bridge.position.set(w * 0.32, cy, backZ - 0.014);
      camGroup.add(bridge);
    } else {
      // OnePlus 13 iconic sleek horizontal metallic horizon strip across the back
      const trimBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.014, 0.008), frameMat);
      trimBar.position.set(0, cy, backZ - 0.004);
      camGroup.add(trimBar);
    }

    const ring = new THREE.Mesh(new THREE.CylinderGeometry(discR, discR * 1.04, 0.044, 56), knurledMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(cx, cy, backZ - 0.018);
    camGroup.add(ring);

    // Unified 2.5D Hasselblad Watch-Dial Optical Glass (Main + UW + 3x Periscope + Flash + H badge)
    const dialMat = new THREE.MeshPhysicalMaterial({
      map: textures.oneplusHasselbladDialMap,
      roughness: 0.08,
      metalness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.8,
    });
    const dialFace = new THREE.Mesh(new THREE.CircleGeometry(discR * 0.93, 56), dialMat);
    dialFace.rotation.y = Math.PI;
    dialFace.position.set(cx, cy, backZ - 0.042);
    camGroup.add(dialFace);

    const domeRadius = discR * 1.7;
    const domeGeom = new THREE.SphereGeometry(domeRadius, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.16);
    domeGeom.rotateX(-Math.PI / 2);
    const domeGlass = new THREE.Mesh(domeGeom, sapphireDomeMat);
    domeGlass.position.set(cx, cy, backZ - 0.04 + domeRadius * Math.cos(Math.PI * 0.16));
    camGroup.add(domeGlass);
  } else if (phone.archetype === 'oneplus-squircle') {
    const sx = w * 0.21;
    const sy = h * 0.32;
    const squircle = new THREE.Mesh(
      createRoundedPlateGeometry(w * 0.46, w * 0.46, 0.04, 0.16, 0.014),
      darkAnodizedMat
    );
    squircle.position.set(sx, sy, backZ - 0.015);
    camGroup.add(squircle);

    const pts: [number, number, boolean][] = [
      [0.13, 0.13, false],
      [0.13, -0.13, true],
      [-0.13, 0.13, false],
    ];
    pts.forEach(([ox, oy, isPeri]) => {
      const l = createSapphireLens(
        0.105,
        0.024,
        frameMat,
        darkAnodizedMat,
        sapphireDomeMat,
        isPeri ? textures.periscopeOpticsMap : textures.lensOpticsMap
      );
      l.rotation.y = Math.PI;
      l.position.set(sx + ox, sy + oy, backZ - 0.038);
      camGroup.add(l);
    });
    const flash = new THREE.Mesh(new THREE.CircleGeometry(0.045, 20), flashMat);
    flash.rotation.y = Math.PI;
    flash.position.set(sx - 0.13, sy - 0.13, backZ - 0.036);
    camGroup.add(flash);
  } else if (phone.archetype === 'vivo-zeiss') {
    const cx = 0;
    const isX100 = phone.modelName.includes('X100');
    const isX300 = phone.modelName.includes('X300');
    const isPro = phone.modelName.includes('Pro');
    const cy = h * (isX300 ? 0.24 : 0.23);
    const discR = w * (isX100 ? 0.355 : isX300 ? 0.37 : 0.395);

    // 1. Sculpted Outer Metallic Bezel Ring (X300: sleek minimalist collar; X200: stepped knurled ring; X100: Sun-Halo ring)
    if (isX300) {
      // Minimalist volcano-chamfered unibody glass collar + fine metallic outer ring
      const glassCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(discR * 0.96, discR * 1.07, 0.042, 64),
        glossyPlateauMat
      );
      glassCollar.rotation.x = Math.PI / 2;
      glassCollar.position.set(cx, cy, backZ - 0.018);
      camGroup.add(glassCollar);

      const slimRim = new THREE.Mesh(new THREE.TorusGeometry(discR * 0.97, 0.015, 12, 64), frameMat);
      slimRim.position.set(cx, cy, backZ - 0.038);
      camGroup.add(slimRim);
    } else {
      const outerRing = new THREE.Mesh(
        new THREE.CylinderGeometry(discR, discR * 1.05, 0.05, 64),
        knurledMat
      );
      outerRing.rotation.x = Math.PI / 2;
      outerRing.position.set(cx, cy, backZ - 0.02);
      camGroup.add(outerRing);

      // Stepped inner chamfered ring lip
      const stepLip = new THREE.Mesh(new THREE.TorusGeometry(discR * 0.92, 0.014, 12, 64), frameMat);
      stepLip.position.set(cx, cy, backZ - 0.044);
      camGroup.add(stepLip);

      // X100 / X100 Pro Signature Asymmetric Crescent Sun-Halo Collar
      if (isX100) {
        const crescent = new THREE.Mesh(
          new THREE.TorusGeometry(discR * 1.045, 0.024, 12, 56, Math.PI * 1.15),
          frameMat
        );
        crescent.rotation.z = isPro ? Math.PI * 0.55 : -Math.PI * 0.35;
        crescent.position.set(cx + (isPro ? 0.018 : -0.018), cy - 0.018, backZ - 0.018);
        camGroup.add(crescent);
      }
    }

    // 2. Unified Circular ZEISS Optical Glass Dial (Flush Under-Glass Lenses — NO protruding tubes!)
    const dialTex = isPro ? textures.vivoZeissProDialMap : textures.vivoZeissDialMap;
    const dialMat = new THREE.MeshPhysicalMaterial({
      map: dialTex,
      roughness: 0.08,
      metalness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.8,
    });
    const dialFace = new THREE.Mesh(new THREE.CircleGeometry(discR * 0.91, 64), dialMat);
    dialFace.rotation.y = Math.PI;
    dialFace.position.set(cx, cy, backZ - 0.046);
    camGroup.add(dialFace);

    // 3. Single Unified 2.5D Curved Sapphire Dome over entire circular module
    const domeRadius = discR * 1.75;
    const domeGeom = new THREE.SphereGeometry(domeRadius, 36, 16, 0, Math.PI * 2, 0, Math.PI * 0.16);
    domeGeom.rotateX(-Math.PI / 2);
    const domeGlass = new THREE.Mesh(domeGeom, sapphireDomeMat);
    domeGlass.position.set(cx, cy, backZ - 0.044 + domeRadius * Math.cos(Math.PI * 0.16));
    camGroup.add(domeGlass);

    // 4. Exterior Pill / Circle Dual-Tone Flash at Top-Right (-X) outside the ZEISS circle
    const flash = new THREE.Mesh(new THREE.CircleGeometry(0.045, 20), flashMat);
    flash.rotation.y = Math.PI;
    flash.position.set(-w * 0.36, cy + discR * 0.84, backZ - 0.006);
    camGroup.add(flash);
  } else if (phone.archetype === 'moto-edge') {
    const sx = w * 0.2;
    const sy = h * 0.31;
    const plateau = new THREE.Mesh(
      createRoundedPlateGeometry(w * 0.48, w * 0.5, 0.04, 0.16, 0.024),
      glossyPlateauMat
    );
    plateau.position.set(sx, sy, backZ - 0.014);
    camGroup.add(plateau);

    const pts: [number, number, boolean][] = [
      [0.125, 0.135, false],
      [0.125, -0.135, true],
      [-0.125, -0.05, false],
    ];
    pts.forEach(([ox, oy, isPeri]) => {
      const l = createSapphireLens(
        0.105,
        0.03,
        frameMat,
        darkAnodizedMat,
        sapphireDomeMat,
        isPeri ? textures.periscopeOpticsMap : textures.lensOpticsMap
      );
      l.rotation.y = Math.PI;
      l.position.set(sx + ox, sy + oy, backZ - 0.038);
      camGroup.add(l);
    });
    const flash = new THREE.Mesh(new THREE.CircleGeometry(0.044, 20), flashMat);
    flash.rotation.y = Math.PI;
    flash.position.set(sx - 0.125, sy + 0.15, backZ - 0.035);
    camGroup.add(flash);
  }

  return camGroup;
}

function buildIPhoneDuo(
  phone: FlagshipPhone,
  finish: PhoneFinish,
  frameMat: THREE.Material,
  backMat: THREE.Material,
  darkAnodizedMat: THREE.Material,
  sapphireDomeMat: THREE.Material,
  knurledMat: THREE.Material
): BuiltPhoneRig {
  const root = new THREE.Group();
  const halfW = 1.48;
  const h = 3.22;
  const halfD = 0.105;
  const r = 0.16;

  const hingeGroup = new THREE.Group();
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, h * 0.96, 28), frameMat);
  hingeGroup.add(spine);
  for (let i = -1; i <= 1; i += 2) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.09, 24), darkAnodizedMat);
    cap.position.y = i * (h * 0.45);
    hingeGroup.add(cap);
  }
  root.add(hingeGroup);

  const leftPivot = new THREE.Group();
  const leftBody = new THREE.Group();
  leftBody.position.x = -halfW / 2 - 0.02;
  leftPivot.add(leftBody);

  const leftChassis = new THREE.Mesh(createRoundedPlateGeometry(halfW, h, halfD, r, 0.015), frameMat);
  leftBody.add(leftChassis);

  const rightPivot = new THREE.Group();
  const rightBody = new THREE.Group();
  rightBody.position.x = halfW / 2 + 0.02;
  rightPivot.add(rightBody);

  const rightChassis = new THREE.Mesh(createRoundedPlateGeometry(halfW, h, halfD, r, 0.015), frameMat);
  rightBody.add(rightChassis);

  const useRealPhoto = Boolean(phone.hasRealStudioPhotos);
  const innerTex = useRealPhoto
    ? getStudioPhotoTexture(`/renders/${phone.id}-front.jpg`)
    : getPhoneScreenTexture(phone, 'inner-duo');
  const createHalfScreenMat = (uOffset: number) => {
    const texClone = innerTex.clone();
    if (useRealPhoto) {
      texClone.repeat.set(0.45, 0.94);
      texClone.offset.set(uOffset === 0 ? 0.025 : 0.525, 0.03);
    } else {
      texClone.repeat.set(0.5, 1);
      texClone.offset.set(uOffset, 0);
    }
    texClone.needsUpdate = true;
    return new THREE.MeshPhysicalMaterial({
      map: texClone,
      emissiveMap: texClone,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: useRealPhoto ? 0.65 : 0.48,
      roughness: 0.03,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.6,
    });
  };

  const innerBezelL = new THREE.Mesh(
    createPlanarRoundedFace(halfW - 0.04, h - 0.06, r * 0.85),
    darkAnodizedMat
  );
  innerBezelL.position.z = halfD / 2 + 0.002;
  leftBody.add(innerBezelL);

  const innerScreenL = new THREE.Mesh(
    createPlanarRoundedFace(halfW - 0.09, h - 0.14, r * 0.78),
    createHalfScreenMat(0)
  );
  innerScreenL.position.z = halfD / 2 + 0.006;
  leftBody.add(innerScreenL);

  const innerBezelR = new THREE.Mesh(
    createPlanarRoundedFace(halfW - 0.04, h - 0.06, r * 0.85),
    darkAnodizedMat
  );
  innerBezelR.position.z = halfD / 2 + 0.002;
  rightBody.add(innerBezelR);

  const innerScreenR = new THREE.Mesh(
    createPlanarRoundedFace(halfW - 0.09, h - 0.14, r * 0.78),
    createHalfScreenMat(0.5)
  );
  innerScreenR.position.z = halfD / 2 + 0.006;
  rightBody.add(innerScreenR);

  const rearDuoTex = useRealPhoto ? getStudioPhotoTexture(`/renders/${phone.id}-rear.jpg`) : null;
  const makeRearHalfMat = (uOffset: number, uWidth: number) => {
    if (!rearDuoTex) return backMat;
    const rc = rearDuoTex.clone();
    rc.repeat.set(uWidth, 0.96);
    rc.offset.set(uOffset, 0.02);
    rc.needsUpdate = true;
    return new THREE.MeshPhysicalMaterial({
      map: rc,
      roughness: 0.28,
      metalness: 0.25,
      clearcoat: 0.55,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.3,
    });
  };

  // Unfolded back view (-Z): leftBody is on the RIGHT (u: 0.53..0.98 has camera bar + Apple logo);
  // rightBody is on the LEFT (u: 0.02..0.47 has clean brushed titanium).
  const rearPlateL = new THREE.Mesh(
    createPlanarRoundedFace(halfW - 0.025, h - 0.025, r * 0.92),
    useRealPhoto ? makeRearHalfMat(0.53, 0.45) : backMat
  );
  rearPlateL.rotation.y = Math.PI;
  rearPlateL.position.z = -halfD / 2 - 0.004;
  leftBody.add(rearPlateL);

  const rearPlateR = new THREE.Mesh(
    createPlanarRoundedFace(halfW - 0.025, h - 0.025, r * 0.92),
    useRealPhoto ? makeRearHalfMat(0.02, 0.45) : backMat
  );
  rearPlateR.rotation.y = Math.PI;
  rearPlateR.position.z = -halfD / 2 - 0.004;
  rightBody.add(rearPlateR);

  // Only attach procedural camera cylinders when no real studio photo exists
  const camBar = buildRearCameraSystem(
    phone,
    finish,
    halfW,
    h,
    halfD,
    frameMat,
    darkAnodizedMat,
    sapphireDomeMat,
    knurledMat
  );
  if (!useRealPhoto) {
    rightBody.add(camBar);
  }

  root.add(leftPivot, rightPivot);

  const setFold = (t: number) => {
    const clamped = THREE.MathUtils.clamp(t, 0, 1);
    const angle = (1 - clamped) * (Math.PI * 0.485);
    leftPivot.rotation.y = angle;
    rightPivot.rotation.y = -angle;
    hingeGroup.position.z = (1 - clamped) * -0.045;
  };

  const setExplode = (t: number) => {
    const clamped = THREE.MathUtils.clamp(t, 0, 1);
    camBar.position.z = -clamped * 0.45;
    rearPlateL.position.z = -halfD / 2 - 0.004 - clamped * 0.32;
    rearPlateR.position.z = -halfD / 2 - 0.004 - clamped * 0.32;
    innerScreenL.position.z = halfD / 2 + 0.006 + clamped * 0.25;
    innerScreenR.position.z = halfD / 2 + 0.006 + clamped * 0.25;
  };

  setFold(0.88);

  return {
    root,
    setFold,
    setExplode,
    dispose: () => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
    },
  };
}

function buildClamshellRazr(
  phone: FlagshipPhone,
  frameMat: THREE.Material,
  backMat: THREE.Material,
  darkAnodizedMat: THREE.Material,
  sapphireDomeMat: THREE.Material
): BuiltPhoneRig {
  const root = new THREE.Group();
  const w = 1.56;
  const halfH = 1.66;
  const d = 0.14;
  const r = 0.18;
  const textures = getProceduralTexturePack();

  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, w * 0.96, 24), frameMat);
  hinge.rotation.z = Math.PI / 2;
  root.add(hinge);

  const topPivot = new THREE.Group();
  const topBody = new THREE.Group();
  topBody.position.y = halfH / 2 + 0.015;
  topPivot.add(topBody);

  const botPivot = new THREE.Group();
  const botBody = new THREE.Group();
  botBody.position.y = -halfH / 2 - 0.015;
  botPivot.add(botBody);

  const topFrame = new THREE.Mesh(createRoundedPlateGeometry(w, halfH, d, r, 0.018), frameMat);
  const botFrame = new THREE.Mesh(createRoundedPlateGeometry(w, halfH, d, r, 0.018), frameMat);
  topBody.add(topFrame);
  botBody.add(botFrame);

  const botLeather = new THREE.Mesh(
    createPlanarRoundedFace(w - 0.05, halfH - 0.05, r * 0.85),
    backMat
  );
  botLeather.rotation.y = Math.PI;
  botLeather.position.z = -d / 2 - 0.003;
  botBody.add(botLeather);

  const coverTex = getPhoneScreenTexture(phone, 'cover-razr');
  const coverMat = new THREE.MeshPhysicalMaterial({
    map: coverTex,
    emissiveMap: coverTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.48,
    roughness: 0.04,
    clearcoat: 1.0,
    envMapIntensity: 2.0,
  });
  const coverScreen = new THREE.Mesh(
    createPlanarRoundedFace(w - 0.08, halfH - 0.08, r * 0.8),
    coverMat
  );
  coverScreen.rotation.y = Math.PI;
  coverScreen.position.z = -d / 2 - 0.005;
  topBody.add(coverScreen);

  // Dual sleek flush camera lenses + LED flash at TOP-LEFT (+X) of cover display
  const lens1 = createSapphireLens(0.13, 0.024, frameMat, darkAnodizedMat, sapphireDomeMat, textures.lensOpticsMap);
  lens1.rotation.y = Math.PI;
  lens1.position.set(w * 0.28, halfH * 0.23, -d / 2 - 0.014);

  const lens2 = createSapphireLens(0.13, 0.024, frameMat, darkAnodizedMat, sapphireDomeMat, textures.lensOpticsMap);
  lens2.rotation.y = Math.PI;
  lens2.position.set(0.04, halfH * 0.23, -d / 2 - 0.014);

  const razrFlash = new THREE.Mesh(
    new THREE.CircleGeometry(0.04, 20),
    new THREE.MeshPhysicalMaterial({
      map: textures.fresnelFlashMap,
      emissiveMap: textures.fresnelFlashMap,
      emissive: new THREE.Color(0xfff1c9),
      emissiveIntensity: 0.18,
      roughness: 0.12,
      clearcoat: 1.0,
    })
  );
  razrFlash.rotation.y = Math.PI;
  razrFlash.position.set(-0.18, halfH * 0.23, -d / 2 - 0.008);
  topBody.add(lens1, lens2, razrFlash);

  const innerTex = getPhoneScreenTexture(phone, 'main');
  const makeHalfDisplay = (vOffset: number) => {
    const tc = innerTex.clone();
    tc.repeat.set(1, 0.5);
    tc.offset.set(0, vOffset);
    tc.needsUpdate = true;
    return new THREE.MeshPhysicalMaterial({
      map: tc,
      emissiveMap: tc,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.46,
      roughness: 0.04,
      clearcoat: 1.0,
      envMapIntensity: 2.0,
    });
  };

  const innerTop = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, halfH - 0.06), makeHalfDisplay(0.5));
  innerTop.position.z = d / 2 + 0.006;
  topBody.add(innerTop);

  const innerBot = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, halfH - 0.06), makeHalfDisplay(0));
  innerBot.position.z = d / 2 + 0.006;
  botBody.add(innerBot);

  root.add(topPivot, botPivot);

  const setFold = (t: number) => {
    const clamped = THREE.MathUtils.clamp(t, 0, 1);
    const angle = (1 - clamped) * (Math.PI * 0.485);
    topPivot.rotation.x = angle;
    botPivot.rotation.x = -angle;
  };

  const setExplode = (t: number) => {
    const clamped = THREE.MathUtils.clamp(t, 0, 1);
    coverScreen.position.z = -d / 2 - 0.005 - clamped * 0.3;
    lens1.position.z = -d / 2 - 0.025 - clamped * 0.52;
    lens2.position.z = -d / 2 - 0.025 - clamped * 0.52;
    innerTop.position.z = d / 2 + 0.006 + clamped * 0.24;
    innerBot.position.z = d / 2 + 0.006 + clamped * 0.24;
  };

  setFold(0.86);

  return {
    root,
    setFold,
    setExplode,
    dispose: () => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
    },
  };
}

export function buildFlagshipPhoneModel(
  phone: FlagshipPhone,
  finishIndex = 0
): BuiltPhoneRig {
  const finish: PhoneFinish = phone.finishes[finishIndex] ?? phone.finishes[0];
  const textures = getProceduralTexturePack();
  const rearMaps = getRearBackplateTextures(phone, finish);

  const frameMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(finish.frameHex),
    metalness: finish.metalness,
    roughness: finish.roughness,
    bumpMap: textures.brushedBump,
    bumpScale: 0.003,
    clearcoat: 0.44,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.85,
  });

  const backMat =
    finish.finishType === 'vegan-leather'
      ? new THREE.MeshPhysicalMaterial({
          map: rearMaps.map,
          roughnessMap: rearMaps.roughnessMap,
          metalness: 0.14,
          roughness: 0.85,
          bumpMap: textures.leatherBump,
          bumpScale: 0.011,
          sheen: 0.45,
          sheenRoughness: 0.55,
        })
      : new THREE.MeshPhysicalMaterial({
          map: rearMaps.map,
          roughnessMap: rearMaps.roughnessMap,
          metalness: 0.24,
          roughness: 0.9,
          clearcoat: 0.78,
          clearcoatRoughness: 0.16,
          envMapIntensity: 1.65,
        });

  const darkAnodizedMat = new THREE.MeshStandardMaterial({
    color: 0x06070a,
    metalness: 0.85,
    roughness: 0.24,
  });

  const knurledMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(finish.frameHex),
    metalness: 0.94,
    roughness: 0.2,
    bumpMap: textures.knurledBump,
    bumpScale: 0.014,
  });

  const sapphireDomeMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    metalness: 0.05,
    roughness: 0.015,
    clearcoat: 1.0,
    clearcoatRoughness: 0.01,
    iridescence: 1.0,
    iridescenceIOR: 1.44,
    transparent: true,
    opacity: 0.3,
    envMapIntensity: 3.5,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(finish.accentHex),
    metalness: 0.9,
    roughness: 0.18,
  });

  if (phone.archetype === 'apple-duo-fold') {
    return buildIPhoneDuo(phone, finish, frameMat, backMat, darkAnodizedMat, sapphireDomeMat, knurledMat);
  }
  if (phone.archetype === 'moto-razr') {
    return buildClamshellRazr(phone, frameMat, backMat, darkAnodizedMat, sapphireDomeMat);
  }

  const root = new THREE.Group();
  const scaleFactor = THREE.MathUtils.clamp(phone.displayInches / 6.7, 0.91, 1.04);
  const w = 1.56 * scaleFactor;
  const h = w * phone.aspectRatio;
  const d = (phone.thicknessMm / 8.2) * 0.165;
  const r = w * phone.cornerRadiusNorm;

  // 1. Precision Brushed Unibody Titanium / Aluminum Frame (Vivo X100 curved edges vs X300 flat edges)
  const frameBevel =
    phone.archetype === 'vivo-zeiss' && phone.modelName.includes('X100')
      ? 0.032
      : phone.archetype === 'vivo-zeiss' && phone.modelName.includes('X300')
      ? 0.014
      : 0.018;
  const frameMesh = new THREE.Mesh(createRoundedPlateGeometry(w, h, d, r, frameBevel), frameMat);
  root.add(frameMesh);

  addSideHardwareDetails(root, w, h, d, frameMat, darkAnodizedMat, accentMat, phone.brand);

  // 2. Internal Engineering Layer (Exposed in Exploded 3D View)
  const internalGroup = new THREE.Group();
  const midPlate = new THREE.Mesh(
    createRoundedPlateGeometry(w - 0.14, h - 0.16, 0.024, r * 0.8, 0.004),
    new THREE.MeshStandardMaterial({
      map: textures.carbonFiberMap,
      roughness: 0.45,
      metalness: 0.5,
    })
  );
  internalGroup.add(midPlate);

  const coil = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.44, 36),
    new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.92, roughness: 0.2 })
  );
  coil.rotation.y = Math.PI;
  coil.position.set(0, -0.08, -0.016);
  internalGroup.add(coil);

  const soc = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.42, 0.018),
    new THREE.MeshPhysicalMaterial({ color: 0x1e293b, metalness: 0.9, roughness: 0.12, iridescence: 0.85 })
  );
  soc.position.set(0.18, h * 0.22, 0.015);
  internalGroup.add(soc);
  root.add(internalGroup);

  // 3. Front Display Assembly (Real Apple Studio OLED inside clean 1.15mm Ceramic Bezel!)
  const useRealStudioFront = Boolean(phone.hasRealStudioPhotos && finishIndex === 0);
  const displayGroup = new THREE.Group();
  const bezel = new THREE.Mesh(
    createPlanarRoundedFace(w - 0.044, h - 0.044, r * 0.92),
    darkAnodizedMat
  );
  bezel.position.z = d / 2 + 0.002;
  displayGroup.add(bezel);

  const screenTex = useRealStudioFront
    ? getStudioPhotoTexture(`/renders/${phone.id}-front.jpg`)
    : getPhoneScreenTexture(phone, 'main');

  // Trim 2.5% outer perimeter on real front photo so zero JPEG edge rounding shows against black bezel
  if (useRealStudioFront) {
    screenTex.repeat.set(0.95, 0.96);
    screenTex.offset.set(0.025, 0.02);
  }

  const screenMat = new THREE.MeshPhysicalMaterial({
    map: screenTex,
    emissiveMap: screenTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: useRealStudioFront ? 0.65 : 0.48,
    roughness: 0.03,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.015,
    envMapIntensity: 1.8,
  });

  const screenMesh = new THREE.Mesh(
    createPlanarRoundedFace(w - 0.086, h - 0.086, r * 0.86),
    screenMat
  );
  screenMesh.position.z = d / 2 + 0.006;
  displayGroup.add(screenMesh);

  if (!useRealStudioFront) {
    addFrontOpticsDetails(displayGroup, phone, h, d, darkAnodizedMat, sapphireDomeMat);
  }
  root.add(displayGroup);

  // 4. Rear Backplate (use clean real studio photo on primary finish when available, else procedural PBR)
  const rearGroup = new THREE.Group();
  const rearTex = useRealStudioFront ? getStudioPhotoTexture(`/renders/${phone.id}-rear.jpg`) : null;
  if (rearTex) {
    rearTex.repeat.set(0.95, 0.96);
    rearTex.offset.set(0.025, 0.02);
  }

  const rearPhotoMat = rearTex
    ? new THREE.MeshPhysicalMaterial({
        map: rearTex,
        bumpMap: rearTex,
        bumpScale: 0.012,
        metalness: 0.22,
        roughness: 0.34,
        clearcoat: 0.65,
        clearcoatRoughness: 0.18,
        envMapIntensity: 1.4,
      })
    : backMat;

  const backPlate = new THREE.Mesh(
    createPlanarRoundedFace(w - 0.048, h - 0.048, r * 0.91),
    rearPhotoMat
  );
  backPlate.rotation.y = Math.PI;
  backPlate.position.z = -d / 2 - 0.002;
  rearGroup.add(backPlate);
  root.add(rearGroup);

  const cameraGroup = buildRearCameraSystem(
    phone,
    finish,
    w,
    h,
    d,
    frameMat,
    darkAnodizedMat,
    sapphireDomeMat,
    knurledMat
  );
  if (!useRealStudioFront) {
    root.add(cameraGroup);
  }

  let sPenGroup: THREE.Group | null = null;
  if (phone.archetype === 'samsung-ultra') {
    sPenGroup = new THREE.Group();
    const penBody = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, h * 0.64, 16), darkAnodizedMat);
    const penCap = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.08, 16), frameMat);
    penCap.position.y = -h * 0.34;
    sPenGroup.add(penBody, penCap);
    sPenGroup.position.set(-w * 0.35, -h * 0.18, 0);
    root.add(sPenGroup);
  }

  const setExplode = (t: number) => {
    const clamped = THREE.MathUtils.clamp(t, 0, 1);
    displayGroup.position.z = clamped * 0.56;
    rearGroup.position.z = -clamped * 0.36;
    cameraGroup.position.z = -clamped * 0.68;
    if (sPenGroup) {
      sPenGroup.position.y = -h * 0.18 - clamped * 0.72;
    }
  };

  return {
    root,
    setExplode,
    setFold: () => {},
    dispose: () => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
    },
  };
}
