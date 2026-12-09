import * as THREE from 'three';
import {
  createAcDisplayTexture,
  createArtCanvasTexture,
  createLaptopScreenTexture,
  createMistParticleTexture,
  createOakFloorTexture,
  createRugTexture,
  createThermostatDisplay,
  createWindowSkyTexture,
} from './textures';
import type {LampId} from '../../types/smartHome';

export type InteractiveDeviceId = LampId | 'ac';

export type CameraPresetId = 'isometric' | 'lounge' | 'desk' | 'ac';

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'isometric',
    label: 'Isometrik',
    position: [5.4, 4.35, 5.7],
    target: [-0.05, 1.05, -0.15],
  },
  {
    id: 'lounge',
    label: 'Ruang Utama',
    position: [2.25, 2.75, 3.8],
    target: [-1.15, 1.05, 0.15],
  },
  {
    id: 'desk',
    label: 'Area Kerja',
    position: [-0.25, 2.45, 2.35],
    target: [1.65, 1.0, -1.35],
  },
  {
    id: 'ac',
    label: 'Unit AC',
    position: [-0.15, 2.55, 0.55],
    target: [-1.6, 2.55, -2.35],
  },
];

export interface SmartHomeStudioScene {
  root: THREE.Group;
  interactiveMeshes: THREE.Object3D[];
  updateTheme: (isDark: boolean, dt: number) => void;
  updateLamps: (lampu1On: boolean, lampu2On: boolean, dt: number) => void;
  updateAc: (acOn: boolean, targetTemp: number, dt: number) => void;
  updateThermostat: (tempFormatted: string, isConnected: boolean, isDark: boolean) => void;
  setHoveredDevice: (deviceId: InteractiveDeviceId | null) => void;
  dispose: () => void;
}

export function buildSmartHomeStudio(options: {
  maxAnisotropy: number;
  shadowsEnabled: boolean;
}): SmartHomeStudioScene {
  const {maxAnisotropy, shadowsEnabled} = options;
  const root = new THREE.Group();
  const interactiveMeshes: THREE.Object3D[] = [];
  const disposables: {dispose: () => void}[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposables.push(t);
    return t;
  };

  // Procedural textures
  const oakFloorTex = trackTex(createOakFloorTexture(maxAnisotropy));
  const rugTex = trackTex(createRugTexture(maxAnisotropy));
  const artTex = trackTex(createArtCanvasTexture(maxAnisotropy));
  const laptopTex = trackTex(createLaptopScreenTexture(maxAnisotropy));
  const thermostatDisplay = createThermostatDisplay(maxAnisotropy);
  trackTex(thermostatDisplay.texture);
  const windowSky = createWindowSkyTexture(maxAnisotropy);
  trackTex(windowSky.texture);
  const acDisplay = createAcDisplayTexture(maxAnisotropy);
  trackTex(acDisplay.texture);
  const mistTex = trackTex(createMistParticleTexture(maxAnisotropy));

  // Shared materials
  const slabEdgeMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x334155, roughness: 0.72, metalness: 0.12}),
  );
  const floorTopMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: oakFloorTex,
      roughness: 0.68,
      metalness: 0.04,
    }),
  );
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xe9eef5, roughness: 0.88, metalness: 0.02}),
  );
  const wallTrimMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.7, metalness: 0.04}),
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.42, metalness: 0.68}),
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xd4a656, roughness: 0.3, metalness: 0.85}),
  );
  const oakWoodMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xc29b6c, roughness: 0.56, metalness: 0.04}),
  );
  const sofaFabricMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x64748b, roughness: 0.92, metalness: 0.02}),
  );
  const pillowEmeraldMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x10b981, roughness: 0.88, metalness: 0.02}),
  );
  const pillowCreamMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xe2e8f0, roughness: 0.88, metalness: 0.02}),
  );
  const ceramicMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xf1f5f9, roughness: 0.32, metalness: 0.08}),
  );
  const plantLeafMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x15803d, roughness: 0.62, metalness: 0.04}),
  );
  const soilMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x3b2f2f, roughness: 0.96, metalness: 0}),
  );

  // =====================================================
  // 1. ARCHITECTURAL SHELL (FLOOR, RUG, CUTAWAY WALLS)
  // =====================================================
  const floorGroup = new THREE.Group();
  const floorBaseGeo = trackGeo(new THREE.BoxGeometry(6.4, 0.16, 5.2));
  const floorSlab = new THREE.Mesh(floorBaseGeo, [
    slabEdgeMat,
    slabEdgeMat,
    floorTopMat,
    slabEdgeMat,
    slabEdgeMat,
    slabEdgeMat,
  ]);
  floorSlab.position.set(0, -0.08, 0);
  floorSlab.receiveShadow = shadowsEnabled;
  floorGroup.add(floorSlab);
  root.add(floorGroup);

  // Woven area rug (distinct y offset to prevent z-fighting)
  const rugGeo = trackGeo(new THREE.BoxGeometry(2.65, 0.018, 2.15));
  const rugMat = trackMat(
    new THREE.MeshStandardMaterial({map: rugTex, roughness: 0.94, metalness: 0.02}),
  );
  const rugMesh = new THREE.Mesh(rugGeo, rugMat);
  rugMesh.position.set(-1.15, 0.018, 0.48);
  rugMesh.receiveShadow = shadowsEnabled;
  root.add(rugMesh);

  // Back wall (z = -2.6, interior face at z = -2.51)
  const backWallGeo = trackGeo(new THREE.BoxGeometry(6.4, 3.25, 0.18));
  const backWall = new THREE.Mesh(backWallGeo, wallMat);
  backWall.position.set(0, 1.545, -2.69);
  backWall.receiveShadow = shadowsEnabled;
  backWall.castShadow = shadowsEnabled;
  root.add(backWall);

  // Back wall baseboard molding
  const backBaseboard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.4, 0.12, 0.03)),
    wallTrimMat,
  );
  backBaseboard.position.set(0, 0.06, -2.585);
  backBaseboard.receiveShadow = shadowsEnabled;
  root.add(backBaseboard);

  // Left wall with recessed window opening (composed of lower, upper, left, right segments)
  const leftWallGroup = new THREE.Group();
  leftWallGroup.position.set(-3.29, 0, 0);

  // Bottom sill section
  const lwBottom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.92, 5.38)), wallMat);
  lwBottom.position.set(0, 0.38, -0.09);
  lwBottom.receiveShadow = shadowsEnabled;
  lwBottom.castShadow = shadowsEnabled;
  leftWallGroup.add(lwBottom);

  // Top lintel section
  const lwTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.72, 5.38)), wallMat);
  lwTop.position.set(0, 2.81, -0.09);
  lwTop.receiveShadow = shadowsEnabled;
  lwTop.castShadow = shadowsEnabled;
  leftWallGroup.add(lwTop);

  // Back-left pillar
  const lwBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 1.61, 1.48)), wallMat);
  lwBack.position.set(0, 1.645, -2.04);
  lwBack.receiveShadow = shadowsEnabled;
  lwBack.castShadow = shadowsEnabled;
  leftWallGroup.add(lwBack);

  // Front-left pillar
  const lwFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 1.61, 1.4)), wallMat);
  lwFront.position.set(0, 1.645, 1.9);
  lwFront.receiveShadow = shadowsEnabled;
  lwFront.castShadow = shadowsEnabled;
  leftWallGroup.add(lwFront);

  // Left baseboard
  const leftBaseboard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.03, 0.12, 5.2)),
    wallTrimMat,
  );
  leftBaseboard.position.set(0.105, 0.06, 0);
  leftBaseboard.receiveShadow = shadowsEnabled;
  leftWallGroup.add(leftBaseboard);

  // Window black steel frame & mullions (window opening z = [-1.3, 1.2], y = [0.84, 2.45])
  const winW = 2.5;
  const winH = 1.61;
  const winZ = -0.05;
  const winY = 1.645;

  const frameTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.05, winW)), darkMetalMat);
  frameTop.position.set(0, winY + winH / 2 - 0.025, winZ);
  const frameBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.06, winW + 0.08)), wallTrimMat);
  frameBot.position.set(0.02, winY - winH / 2 + 0.03, winZ);
  const frameLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, winH, 0.05)), darkMetalMat);
  frameLeft.position.set(0, winY, winZ - winW / 2 + 0.025);
  const frameRight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, winH, 0.05)), darkMetalMat);
  frameRight.position.set(0, winY, winZ + winW / 2 - 0.025);
  const mullion1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, winH, 0.035)), darkMetalMat);
  mullion1.position.set(0, winY, winZ - 0.42);
  const mullion2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, winH, 0.035)), darkMetalMat);
  mullion2.position.set(0, winY, winZ + 0.42);
  leftWallGroup.add(frameTop, frameBot, frameLeft, frameRight, mullion1, mullion2);

  // Translucent window glass
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.2,
      roughness: 0.08,
      metalness: 0.1,
    }),
  );
  const glassPane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.02, winH - 0.08, winW - 0.08)), glassMat);
  glassPane.position.set(0, winY, winZ);
  leftWallGroup.add(glassPane);

  // Exterior sky/night backdrop plane just outside the window
  const skyPlaneMat = trackMat(
    new THREE.MeshBasicMaterial({map: windowSky.texture, side: THREE.DoubleSide}),
  );
  const skyPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(winW - 0.04, winH - 0.04)), skyPlaneMat);
  skyPlane.rotation.y = Math.PI / 2;
  skyPlane.position.set(-0.11, winY, winZ);
  leftWallGroup.add(skyPlane);

  root.add(leftWallGroup);

  // =====================================================
  // 2. BACK WALL DECOR & LIVE MQTT THERMOSTAT UNIT
  // =====================================================
  // Framed geometric print (positioned cleanly below the wall-mounted AC unit)
  const artGroup = new THREE.Group();
  artGroup.position.set(-1.65, 1.54, -2.57);
  const artFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.16, 0.88, 0.045)), oakWoodMat);
  artFrame.castShadow = shadowsEnabled;
  const artPrintMat = trackMat(
    new THREE.MeshStandardMaterial({map: artTex, roughness: 0.72, metalness: 0.02}),
  );
  const artPrint = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.04, 0.76)), artPrintMat);
  artPrint.position.z = 0.025;
  artGroup.add(artFrame, artPrint);
  root.add(artGroup);

  // Wall-Mounted Digital Smart Thermostat (Live MQTT Suhu Screen!)
  const thermostatGroup = new THREE.Group();
  thermostatGroup.position.set(-0.18, 1.68, -2.56);
  const thermoHousing = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.68, 0.44, 0.055)),
    darkMetalMat,
  );
  thermoHousing.castShadow = shadowsEnabled;
  const thermoScreenMat = trackMat(
    new THREE.MeshBasicMaterial({map: thermostatDisplay.texture}),
  );
  const thermoScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.6, 0.37)),
    thermoScreenMat,
  );
  thermoScreen.position.z = 0.03;
  thermostatGroup.add(thermoHousing, thermoScreen);
  root.add(thermostatGroup);

  // Floating Wall Shelf above Study Zone
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(1.72, 2.08, -2.42);
  const shelfBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.55, 0.055, 0.32)), oakWoodMat);
  shelfBoard.castShadow = shadowsEnabled;
  shelfBoard.receiveShadow = shadowsEnabled;
  shelfGroup.add(shelfBoard);

  // Books on shelf
  const bookSpecs = [
    {x: -0.55, w: 0.06, h: 0.28, color: 0x0f766e},
    {x: -0.47, w: 0.07, h: 0.25, color: 0x334155},
    {x: -0.38, w: 0.055, h: 0.3, color: 0x10b981},
    {x: -0.3, w: 0.065, h: 0.24, color: 0x64748b},
  ];
  for (const b of bookSpecs) {
    const bookMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(b.w, b.h, 0.2)),
      trackMat(new THREE.MeshStandardMaterial({color: b.color, roughness: 0.78})),
    );
    bookMesh.position.set(b.x, 0.028 + b.h / 2, 0);
    bookMesh.castShadow = shadowsEnabled;
    shelfGroup.add(bookMesh);
  }
  // Mini ceramic vase on shelf
  const miniPot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.06, 0.14, 16)),
    ceramicMat,
  );
  miniPot.position.set(0.45, 0.098, 0);
  miniPot.castShadow = shadowsEnabled;
  const miniPlant = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 14, 12)), plantLeafMat);
  miniPlant.scale.set(1.1, 0.85, 1.1);
  miniPlant.position.set(0.45, 0.21, 0);
  shelfGroup.add(miniPot, miniPlant);
  root.add(shelfGroup);

  // =====================================================
  // 3. ZONE 1: RUANG UTAMA (LOUNGE SOFA, COFFEE TABLE, PLANT)
  // =====================================================
  const sofaGroup = new THREE.Group();
  sofaGroup.position.set(-1.35, 0, -1.25);

  // 4 tapered oak legs
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.02, 0.16, 12));
  const legOffsets: [number, number][] = [
    [-0.95, -0.34],
    [0.95, -0.34],
    [-0.95, 0.34],
    [0.95, 0.34],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(legGeo, oakWoodMat);
    leg.position.set(lx, 0.08, lz);
    leg.castShadow = shadowsEnabled;
    sofaGroup.add(leg);
  }

  // Sofa oak frame base
  const sofaDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.12, 0.86)), oakWoodMat);
  sofaDeck.position.set(0, 0.22, 0);
  sofaDeck.castShadow = shadowsEnabled;
  sofaDeck.receiveShadow = shadowsEnabled;
  sofaGroup.add(sofaDeck);

  // 3 Seat cushions
  for (let i = -1; i <= 1; i++) {
    const seatCushion = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.64, 0.16, 0.72)),
      sofaFabricMat,
    );
    seatCushion.position.set(i * 0.66, 0.36, 0.04);
    seatCushion.castShadow = shadowsEnabled;
    seatCushion.receiveShadow = shadowsEnabled;
    sofaGroup.add(seatCushion);

    const backCushion = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.62, 0.44, 0.18)),
      sofaFabricMat,
    );
    backCushion.position.set(i * 0.66, 0.62, -0.26);
    backCushion.rotation.x = -0.14;
    backCushion.castShadow = shadowsEnabled;
    backCushion.receiveShadow = shadowsEnabled;
    sofaGroup.add(backCushion);
  }

  // Sofa backrest frame & armrests
  const sofaBackFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.1, 0.52, 0.14)),
    sofaFabricMat,
  );
  sofaBackFrame.position.set(0, 0.54, -0.36);
  sofaBackFrame.castShadow = shadowsEnabled;
  sofaGroup.add(sofaBackFrame);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.38, 0.86)), sofaFabricMat);
    arm.position.set(side * 1.02, 0.44, 0);
    arm.castShadow = shadowsEnabled;
    sofaGroup.add(arm);
  }

  // Throw pillows
  const pillow1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.28, 0.1)), pillowEmeraldMat);
  pillow1.position.set(-0.76, 0.56, -0.1);
  pillow1.rotation.set(-0.25, 0.35, 0.15);
  pillow1.castShadow = shadowsEnabled;
  const pillow2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.26, 0.1)), pillowCreamMat);
  pillow2.position.set(0.75, 0.56, -0.09);
  pillow2.rotation.set(-0.22, -0.32, -0.12);
  pillow2.castShadow = shadowsEnabled;
  sofaGroup.add(pillow1, pillow2);
  root.add(sofaGroup);

  // Round Oak Coffee Table
  const coffeeTable = new THREE.Group();
  coffeeTable.position.set(-1.15, 0, 0.48);
  const tableTop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.56, 0.56, 0.055, 32)),
    oakWoodMat,
  );
  tableTop.position.y = 0.42;
  tableTop.castShadow = shadowsEnabled;
  tableTop.receiveShadow = shadowsEnabled;
  coffeeTable.add(tableTop);

  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;
    const tLeg = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.025, 0.018, 0.41, 10)),
      darkMetalMat,
    );
    tLeg.position.set(Math.cos(angle) * 0.32, 0.205, Math.sin(angle) * 0.32);
    tLeg.castShadow = shadowsEnabled;
    coffeeTable.add(tLeg);
  }
  // Coffee mug + monograph book on table
  const mug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.042, 0.09, 16)), ceramicMat);
  mug.position.set(0.18, 0.49, 0.1);
  mug.castShadow = shadowsEnabled;
  const coffeeBook = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.036, 0.24)),
    pillowEmeraldMat,
  );
  coffeeBook.position.set(-0.14, 0.466, -0.06);
  coffeeBook.rotation.y = 0.28;
  coffeeBook.castShadow = shadowsEnabled;
  coffeeTable.add(mug, coffeeBook);
  root.add(coffeeTable);

  // Tall Potted Plant in Back-Left Corner
  const plantGroup = new THREE.Group();
  plantGroup.position.set(-2.68, 0, -2.02);
  const potMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 20)),
    ceramicMat,
  );
  potMesh.position.y = 0.21;
  potMesh.castShadow = shadowsEnabled;
  potMesh.receiveShadow = shadowsEnabled;
  const soilDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.21, 0.21, 0.02, 16)), soilMat);
  soilDisc.position.y = 0.41;
  const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.034, 0.92, 10)), oakWoodMat);
  trunk.position.y = 0.82;
  trunk.castShadow = shadowsEnabled;
  plantGroup.add(potMesh, soilDisc, trunk);

  const leafGeo = trackGeo(new THREE.SphereGeometry(0.18, 14, 12));
  const leafSpecs = [
    {x: 0.16, y: 1.05, z: 0.08, rx: 0.3, ry: 0.4, sx: 1.2, sy: 0.18, sz: 0.85},
    {x: -0.18, y: 1.12, z: 0.12, rx: -0.25, ry: -0.6, sx: 1.25, sy: 0.18, sz: 0.9},
    {x: 0.06, y: 1.26, z: -0.16, rx: 0.35, ry: 1.2, sx: 1.15, sy: 0.18, sz: 0.85},
    {x: -0.12, y: 1.38, z: -0.08, rx: -0.2, ry: 0.2, sx: 1.1, sy: 0.18, sz: 0.82},
    {x: 0.18, y: 1.44, z: 0.14, rx: 0.22, ry: -0.4, sx: 1.0, sy: 0.18, sz: 0.8},
    {x: 0, y: 1.54, z: 0, rx: 0.1, ry: 0.8, sx: 0.95, sy: 0.2, sz: 0.78},
  ];
  for (const lf of leafSpecs) {
    const leaf = new THREE.Mesh(leafGeo, plantLeafMat);
    leaf.position.set(lf.x, lf.y, lf.z);
    leaf.rotation.set(lf.rx, lf.ry, 0);
    leaf.scale.set(lf.sx, lf.sy, lf.sz);
    leaf.castShadow = shadowsEnabled;
    plantGroup.add(leaf);
  }
  root.add(plantGroup);

  // =====================================================
  // 4. ZONE 2: AREA KERJA (STUDIO DESK, CHAIR, LAPTOP)
  // =====================================================
  const deskGroup = new THREE.Group();
  deskGroup.position.set(1.75, 0, -1.55);

  const deskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.76, 0.055, 0.84)), oakWoodMat);
  deskTop.position.y = 0.76;
  deskTop.castShadow = shadowsEnabled;
  deskTop.receiveShadow = shadowsEnabled;
  deskGroup.add(deskTop);

  // Desk metal leg frames
  for (const sx of [-0.78, 0.78]) {
    for (const sz of [-0.34, 0.34]) {
      const dLeg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.74, 0.045)), darkMetalMat);
      dLeg.position.set(sx, 0.37, sz);
      dLeg.castShadow = shadowsEnabled;
      deskGroup.add(dLeg);
    }
    const crossBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.04, 0.04, 0.68)),
      darkMetalMat,
    );
    crossBar.position.set(sx, 0.14, 0);
    deskGroup.add(crossBar);
  }

  // Under-desk drawer pedestal
  const drawerUnit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.56, 0.72)), darkMetalMat);
  drawerUnit.position.set(0.51, 0.45, 0);
  drawerUnit.castShadow = shadowsEnabled;
  deskGroup.add(drawerUnit);

  // Laptop composite model on desk
  const laptopGroup = new THREE.Group();
  laptopGroup.position.set(-0.08, 0.79, 0.02);
  const laptopBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.018, 0.29)), darkMetalMat);
  laptopBase.castShadow = shadowsEnabled;
  const laptopLidGroup = new THREE.Group();
  laptopLidGroup.position.set(0, 0.01, -0.14);
  laptopLidGroup.rotation.x = -0.3;
  const laptopLid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.28, 0.014)), darkMetalMat);
  laptopLid.position.set(0, 0.14, 0);
  laptopLid.castShadow = shadowsEnabled;
  const laptopScreenMat = trackMat(
    new THREE.MeshBasicMaterial({map: laptopTex}),
  );
  const laptopScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.38, 0.24)),
    laptopScreenMat,
  );
  laptopScreen.position.set(0, 0.14, 0.009);
  laptopLidGroup.add(laptopLid, laptopScreen);
  laptopGroup.add(laptopBase, laptopLidGroup);
  deskGroup.add(laptopGroup);

  // Sketchbook + pen cup on desk
  const notebook = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.022, 0.3)), pillowCreamMat);
  notebook.position.set(0.42, 0.8, 0.12);
  notebook.rotation.y = -0.18;
  const penCup = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.042, 0.038, 0.11, 14)),
    pillowEmeraldMat,
  );
  penCup.position.set(-0.46, 0.84, -0.18);
  penCup.castShadow = shadowsEnabled;
  deskGroup.add(notebook, penCup);
  root.add(deskGroup);

  // Ergonomic Study Chair
  const chairGroup = new THREE.Group();
  chairGroup.position.set(1.72, 0, -0.68);
  chairGroup.rotation.y = Math.PI + 0.18;

  const chairColumn = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 0.36, 12)),
    darkMetalMat,
  );
  chairColumn.position.y = 0.24;
  chairGroup.add(chairColumn);

  for (let i = 0; i < 5; i++) {
    const ang = (i * Math.PI * 2) / 5;
    const spoke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.03, 0.28)), darkMetalMat);
    spoke.position.set(Math.sin(ang) * 0.14, 0.06, Math.cos(ang) * 0.14);
    spoke.rotation.y = ang;
    chairGroup.add(spoke);
  }

  const chairSeat = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.48, 0.075, 0.46)),
    sofaFabricMat,
  );
  chairSeat.position.y = 0.45;
  chairSeat.castShadow = shadowsEnabled;
  const chairBackPost = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.06, 0.42, 0.04)),
    darkMetalMat,
  );
  chairBackPost.position.set(0, 0.64, -0.23);
  const chairBackrest = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.44, 0.36, 0.065)),
    sofaFabricMat,
  );
  chairBackrest.position.set(0, 0.78, -0.22);
  chairBackrest.rotation.x = -0.1;
  chairBackrest.castShadow = shadowsEnabled;
  chairGroup.add(chairSeat, chairBackPost, chairBackrest);
  root.add(chairGroup);

  // =====================================================
  // 5. HERO INTERACTIVE DEVICES: LAMPU 1 & LAMPU 2
  // =====================================================
  // --- LAMPU 1: Architectural Suspended Pendant Light (Ruang Utama) ---
  const lamp1Group = new THREE.Group();
  lamp1Group.position.set(-1.15, 0, 0.22);

  // Ceiling arm/beam cantilever anchored to back wall so pendant doesn't float in midair
  const ceilingBeam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, 0.08, 2.95)),
    darkMetalMat,
  );
  ceilingBeam.position.set(0, 3.05, -1.42);
  ceilingBeam.castShadow = shadowsEnabled;
  const canopy = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.04, 18)),
    darkMetalMat,
  );
  canopy.position.set(0, 3.0, 0);
  const cord = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.72, 10)),
    darkMetalMat,
  );
  cord.position.set(0, 2.64, 0);
  const brassCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.045, 0.058, 0.08, 16)),
    brassMat,
  );
  brassCollar.position.set(0, 2.27, 0);

  // LatheGeometry flared pendant dome shade
  const shadePoints = [
    new THREE.Vector2(0.05, 0.24),
    new THREE.Vector2(0.14, 0.2),
    new THREE.Vector2(0.28, 0.1),
    new THREE.Vector2(0.35, 0.0),
    new THREE.Vector2(0.33, -0.01),
  ];
  const pendantShadeGeo = trackGeo(new THREE.LatheGeometry(shadePoints, 28));
  const pendantShadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.36,
      metalness: 0.55,
      side: THREE.DoubleSide,
    }),
  );
  const pendantShade = new THREE.Mesh(pendantShadeGeo, pendantShadeMat);
  pendantShade.position.set(0, 2.02, 0);
  pendantShade.castShadow = shadowsEnabled;

  // Glowing bulb sphere inside pendant
  const lamp1BulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: new THREE.Color(0xfbbf24),
      emissiveIntensity: 0,
      roughness: 0.2,
    }),
  );
  const lamp1Bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 18, 14)), lamp1BulbMat);
  lamp1Bulb.position.set(0, 2.04, 0);

  // Soft floor light pool disc under Lampu 1 (helps visual feedback in Light & Software GL)
  const lamp1PoolMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  const lamp1Pool = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(1.45, 32)), lamp1PoolMat);
  lamp1Pool.rotation.x = -Math.PI / 2;
  lamp1Pool.position.set(0, 0.032, 0.26);

  // Generous invisible click-hit proxy for Lampu 1
  const lamp1HitProxy = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.65, 16)),
    trackMat(new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false})),
  );
  lamp1HitProxy.position.set(0, 2.15, 0);

  // Actual Three.js PointLight for Lampu 1
  const lamp1Light = new THREE.PointLight(0xffd28a, 0, 7.5, 1.5);
  lamp1Light.position.set(0, 1.92, 0);
  lamp1Light.castShadow = shadowsEnabled;
  if (shadowsEnabled) {
    lamp1Light.shadow.mapSize.set(1024, 1024);
    lamp1Light.shadow.bias = -0.002;
  }

  lamp1Group.add(
    ceilingBeam,
    canopy,
    cord,
    brassCollar,
    pendantShade,
    lamp1Bulb,
    lamp1Pool,
    lamp1HitProxy,
    lamp1Light,
  );

  // Tag all Lampu 1 interactive parts with deviceId
  for (const part of [pendantShade, lamp1Bulb, brassCollar, lamp1HitProxy]) {
    part.userData.deviceId = 'lampu1' satisfies LampId;
    interactiveMeshes.push(part);
  }
  root.add(lamp1Group);

  // --- LAMPU 2: Articulated Brass & Slate Desk Lamp (Area Kerja) ---
  const lamp2Group = new THREE.Group();
  lamp2Group.position.set(1.22, 0.788, -1.78);
  lamp2Group.rotation.y = -0.55;

  const lamp2Base = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.125, 0.028, 20)),
    darkMetalMat,
  );
  lamp2Base.position.y = 0.014;
  lamp2Base.castShadow = shadowsEnabled;

  const lowerStem = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.013, 0.013, 0.28, 10)),
    brassMat,
  );
  lowerStem.position.set(0, 0.15, -0.02);
  lowerStem.rotation.x = -0.22;

  const hinge = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.024, 12, 10)), brassMat);
  hinge.position.set(0, 0.28, -0.05);

  const upperArm = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.24, 10)),
    brassMat,
  );
  upperArm.position.set(0, 0.36, 0.03);
  upperArm.rotation.x = 0.85;

  const deskShadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.35,
      metalness: 0.6,
      side: THREE.DoubleSide,
    }),
  );
  const deskShade = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.115, 0.15, 20, 1, true)),
    deskShadeMat,
  );
  deskShade.position.set(0, 0.4, 0.14);
  deskShade.rotation.x = 0.42;
  deskShade.castShadow = shadowsEnabled;

  const lamp2BulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: new THREE.Color(0xfde047),
      emissiveIntensity: 0,
      roughness: 0.2,
    }),
  );
  const lamp2Bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 14, 12)), lamp2BulbMat);
  lamp2Bulb.position.set(0, 0.36, 0.155);

  // Subtle desk glow pool
  const lamp2PoolMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  const lamp2Pool = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.55, 24)), lamp2PoolMat);
  lamp2Pool.rotation.x = -Math.PI / 2;
  lamp2Pool.position.set(0, 0.004, 0.34);

  // Generous hit proxy for Lampu 2
  const lamp2HitProxy = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 0.56, 0.42)),
    trackMat(new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false})),
  );
  lamp2HitProxy.position.set(0, 0.26, 0.06);

  // Focused SpotLight + small bounce PointLight for Lampu 2
  const lamp2Target = new THREE.Object3D();
  lamp2Target.position.set(0, 0, 0.35);
  lamp2Group.add(lamp2Target);

  const lamp2Spot = new THREE.SpotLight(0xffe09c, 0, 4.2, Math.PI / 4, 0.55, 1.3);
  lamp2Spot.position.set(0, 0.39, 0.14);
  lamp2Spot.target = lamp2Target;
  lamp2Spot.castShadow = shadowsEnabled;
  if (shadowsEnabled) {
    lamp2Spot.shadow.mapSize.set(512, 512);
    lamp2Spot.shadow.bias = -0.002;
  }

  const lamp2Bounce = new THREE.PointLight(0xffdd94, 0, 2.2, 1.6);
  lamp2Bounce.position.set(0, 0.34, 0.18);

  lamp2Group.add(
    lamp2Base,
    lowerStem,
    hinge,
    upperArm,
    deskShade,
    lamp2Bulb,
    lamp2Pool,
    lamp2HitProxy,
    lamp2Spot,
    lamp2Bounce,
  );

  for (const part of [lamp2Base, lowerStem, upperArm, deskShade, lamp2Bulb, lamp2HitProxy]) {
    part.userData.deviceId = 'lampu2' satisfies InteractiveDeviceId;
    interactiveMeshes.push(part);
  }
  root.add(lamp2Group);

  // --- AC RUANGAN: Architectural Split AC Unit (Back Wall, Lounge Zone) ---
  const acGroup = new THREE.Group();
  acGroup.position.set(-1.65, 2.66, -2.47);

  const acBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.34,
      metalness: 0.12,
    }),
  );
  const acTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.4,
      metalness: 0.55,
    }),
  );

  // Main chassis
  const acMainBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.24, 0.27, 0.22)),
    acBodyMat,
  );
  acMainBody.castShadow = shadowsEnabled;
  acMainBody.receiveShadow = shadowsEnabled;

  // Sculptural curved front upper cowl
  const acFrontCowl = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 1.24, 18, 1, false, 0, Math.PI * 0.5)),
    acBodyMat,
  );
  acFrontCowl.rotation.z = Math.PI / 2;
  acFrontCowl.position.set(0, 0.025, 0.05);
  acFrontCowl.castShadow = shadowsEnabled;

  // Horizontal dark slate accent trim bar
  const acAccentBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.245, 0.032, 0.02)),
    acTrimMat,
  );
  acAccentBar.position.set(0, -0.02, 0.115);

  // Top intake grille slats
  for (let i = -3; i <= 3; i++) {
    const slat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.13, 0.012, 0.09)),
      acTrimMat,
    );
    slat.position.set(i * 0.16, 0.138, -0.02);
    acGroup.add(slat);
  }

  // Digital temperature LED panel on front-right
  const acLedScreenMat = trackMat(new THREE.MeshBasicMaterial({map: acDisplay.texture}));
  const acLedScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.19, 0.072)),
    acLedScreenMat,
  );
  acLedScreen.position.set(0.41, 0.045, 0.125);

  // Power status LED dot
  const acStatusLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 0,
      roughness: 0.2,
    }),
  );
  const acStatusLed = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.013, 10, 8)),
    acStatusLedMat,
  );
  acStatusLed.position.set(0.54, 0.045, 0.122);

  // Motorized airflow deflector louver (pivots open when ON)
  const acLouverPivot = new THREE.Group();
  acLouverPivot.position.set(0, -0.118, 0.095);
  const acLouverFlap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.06, 0.014, 0.075)),
    acBodyMat,
  );
  acLouverFlap.position.set(0, -0.008, -0.01);
  acLouverPivot.add(acLouverFlap);

  // Subtle cool-air indicator light below AC vent
  const acCoolLight = new THREE.PointLight(0x38bdf8, 0, 2.8, 1.8);
  acCoolLight.position.set(0, -0.22, 0.22);

  // Lightweight pre-allocated cool-airflow particles (THREE.Points, zero per-frame allocations)
  const MIST_COUNT = 36;
  const mistPositions = new Float32Array(MIST_COUNT * 3);
  const mistPhase = new Float32Array(MIST_COUNT);
  for (let i = 0; i < MIST_COUNT; i++) {
    mistPhase[i] = i / MIST_COUNT;
    mistPositions[i * 3] = ((i % 9) - 4) * 0.11;
    mistPositions[i * 3 + 1] = -0.18;
    mistPositions[i * 3 + 2] = 0.16;
  }
  const mistGeo = trackGeo(new THREE.BufferGeometry());
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPositions, 3));
  const mistMat = trackMat(
    new THREE.PointsMaterial({
      map: mistTex,
      color: 0xbae6fd,
      size: 0.16,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const mistPoints = new THREE.Points(mistGeo, mistMat);

  // Generous invisible click-hit proxy for AC unit
  const acHitProxy = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.36, 0.42, 0.36)),
    trackMat(new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false})),
  );
  acHitProxy.position.set(0, 0, 0.04);

  acGroup.add(
    acMainBody,
    acFrontCowl,
    acAccentBar,
    acLedScreen,
    acStatusLed,
    acLouverPivot,
    acCoolLight,
    mistPoints,
    acHitProxy,
  );

  for (const part of [acMainBody, acFrontCowl, acAccentBar, acLedScreen, acHitProxy]) {
    part.userData.deviceId = 'ac' satisfies InteractiveDeviceId;
    interactiveMeshes.push(part);
  }
  root.add(acGroup);

  // =====================================================
  // 6. SCENE BASE LIGHTING (DAY / NIGHT ARCHITECTURAL)
  // =====================================================
  const hemiLight = new THREE.HemisphereLight(0xf1f5f9, 0x334155, 0.88);
  root.add(hemiLight);

  const sunKeyLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
  sunKeyLight.position.set(-5.2, 6.2, 3.8);
  sunKeyLight.castShadow = shadowsEnabled;
  if (shadowsEnabled) {
    sunKeyLight.shadow.mapSize.set(1024, 1024);
    sunKeyLight.shadow.camera.near = 1;
    sunKeyLight.shadow.camera.far = 18;
    sunKeyLight.shadow.camera.left = -5;
    sunKeyLight.shadow.camera.right = 5;
    sunKeyLight.shadow.camera.top = 5;
    sunKeyLight.shadow.camera.bottom = -5;
    sunKeyLight.shadow.bias = -0.0015;
  }
  root.add(sunKeyLight);

  const rimFillLight = new THREE.DirectionalLight(0x94a3b8, 0.35);
  rimFillLight.position.set(5.5, 4.0, -3.5);
  root.add(rimFillLight);

  // Animation state trackers
  let curLamp1 = 0;
  let curLamp2 = 0;
  let curAc = 0;
  let curDark = 0;
  let mistClock = 0;
  let hoveredDevice: InteractiveDeviceId | null = null;
  const wallLightColor = new THREE.Color(0xe9eef5);
  const wallDarkColor = new THREE.Color(0x334155);
  const keyDayColor = new THREE.Color(0xfffbeb);
  const keyNightColor = new THREE.Color(0x64748b);

  const updateTheme = (isDark: boolean, dt: number) => {
    windowSky.update(isDark);
    const target = isDark ? 1 : 0;
    curDark = THREE.MathUtils.damp(curDark, target, 5.5, dt);

    hemiLight.intensity = THREE.MathUtils.lerp(0.92, 0.34, curDark);
    sunKeyLight.intensity = THREE.MathUtils.lerp(1.22, 0.32, curDark);
    sunKeyLight.color.lerpColors(keyDayColor, keyNightColor, curDark);
    rimFillLight.intensity = THREE.MathUtils.lerp(0.36, 0.2, curDark);
    wallMat.color.lerpColors(wallLightColor, wallDarkColor, curDark);
    glassMat.opacity = THREE.MathUtils.lerp(0.18, 0.32, curDark);
  };

  const updateLamps = (lampu1On: boolean, lampu2On: boolean, dt: number) => {
    curLamp1 = THREE.MathUtils.damp(curLamp1, lampu1On ? 1 : 0, 8, dt);
    curLamp2 = THREE.MathUtils.damp(curLamp2, lampu2On ? 1 : 0, 8, dt);

    lamp1Light.intensity = curLamp1 * 9.5;
    lamp1BulbMat.emissiveIntensity = curLamp1 * 2.4;
    lamp1PoolMat.opacity = curLamp1 * (0.08 + curDark * 0.1);

    lamp2Spot.intensity = curLamp2 * 8.5;
    lamp2Bounce.intensity = curLamp2 * 1.4;
    lamp2BulbMat.emissiveIntensity = curLamp2 * 2.6;
    lamp2PoolMat.opacity = curLamp2 * (0.1 + curDark * 0.14);

    // Subtle hover highlight on shade
    const pHover = hoveredDevice === 'lampu1' ? 0.28 : 0;
    const dHover = hoveredDevice === 'lampu2' ? 0.28 : 0;
    pendantShadeMat.emissive.setHex(0x10b981);
    pendantShadeMat.emissiveIntensity = THREE.MathUtils.damp(
      pendantShadeMat.emissiveIntensity,
      pHover,
      10,
      dt,
    );
    deskShadeMat.emissive.setHex(0x10b981);
    deskShadeMat.emissiveIntensity = THREE.MathUtils.damp(
      deskShadeMat.emissiveIntensity,
      dHover,
      10,
      dt,
    );
  };

  const updateAc = (acOn: boolean, targetTemp: number, dt: number) => {
    acDisplay.update(acOn, targetTemp);
    curAc = THREE.MathUtils.damp(curAc, acOn ? 1 : 0, 7, dt);

    // Pivot deflector flap open when ON
    acLouverPivot.rotation.x = THREE.MathUtils.lerp(0.02, 0.72, curAc);
    acStatusLedMat.emissiveIntensity = curAc * 2.2;
    acCoolLight.intensity = curAc * (0.65 + curDark * 0.55);

    // Subtle hover outline glow on AC chassis
    const acHover = hoveredDevice === 'ac' ? 0.14 : 0;
    acBodyMat.emissive.setHex(0x0ea5e9);
    acBodyMat.emissiveIntensity = THREE.MathUtils.damp(acBodyMat.emissiveIntensity, acHover, 10, dt);

    // Animate cool airflow mist particles when active
    mistMat.opacity = curAc * 0.58;
    mistPoints.visible = curAc > 0.02;
    if (mistPoints.visible) {
      mistClock += dt * 0.55;
      const posAttr = mistGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < MIST_COUNT; i++) {
        const t = (mistPhase[i] + mistClock) % 1;
        const lane = ((i % 9) - 4) * 0.115;
        const sway = Math.sin(t * Math.PI * 2 + i) * 0.04;
        posAttr.setXYZ(
          i,
          lane + sway,
          -0.14 - t * 1.15,
          0.14 + t * 0.92,
        );
      }
      posAttr.needsUpdate = true;
    }
  };

  const updateThermostat = (tempFormatted: string, isConnected: boolean, isDark: boolean) => {
    thermostatDisplay.update(tempFormatted, isConnected, isDark);
  };

  const setHoveredDevice = (deviceId: InteractiveDeviceId | null) => {
    hoveredDevice = deviceId;
  };

  const dispose = () => {
    for (const item of disposables) {
      item.dispose();
    }
  };

  return {
    root,
    interactiveMeshes,
    updateTheme,
    updateLamps,
    updateAc,
    updateThermostat,
    setHoveredDevice,
    dispose,
  };
}
