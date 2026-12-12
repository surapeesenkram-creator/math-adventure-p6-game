import * as THREE from 'three';
import { REALMS } from '../../data/realms';
import { RealmId } from '../../types/game';
import {
  createRuneRingTexture,
  createSkyGradientTexture,
  createTileFloorTexture,
} from '../textures';
import {
  createBossNPC,
  createDragonNPC,
  createGuardianNPC,
  createMageNPC,
  NPCRig,
} from './createNPCs';

type ScenicIslandKey = 'valley' | 'bridge' | 'island' | 'citadel';

export interface IslandDef {
  id: ScenicIslandKey;
  x: number;
  y: number;
  z: number;
  radius: number;
  topColor: number;
  rimColor: number;
}

export interface BridgeDef {
  ax: number;
  ay: number;
  az: number;
  bx: number;
  by: number;
  bz: number;
  halfWidth: number;
  color: number;
}

export const ISLAND_DEFS: IslandDef[] = [
  { id: 'valley', x: -24, y: 0, z: 12, radius: 12.2, topColor: 0x10b981, rimColor: 0x047857 },
  { id: 'bridge', x: 0, y: 1.4, z: 2, radius: 11.2, topColor: 0x0284c7, rimColor: 0x1d4ed8 },
  { id: 'island', x: 24, y: 3.2, z: -8, radius: 12.2, topColor: 0xa855f7, rimColor: 0x7e22ce },
  { id: 'citadel', x: 0, y: 5.0, z: -28, radius: 13.6, topColor: 0x312e81, rimColor: 0x1e1b4b },
];

export const BRIDGE_DEFS: BridgeDef[] = [
  { ax: -14, ay: 0, az: 7.83, bx: -9, by: 1.4, bz: 5.75, halfWidth: 3.0, color: 0x38bdf8 },
  { ax: 9, ay: 1.4, az: -1.75, bx: 14, by: 3.2, bz: -3.83, halfWidth: 3.0, color: 0xe879f9 },
  { ax: 0, ay: 1.4, az: -7.5, bx: 0, by: 5.0, bz: -16.5, halfWidth: 3.4, color: 0xfbbf24 },
  { ax: 15, ay: 3.2, az: -14.5, bx: 10, by: 5.0, bz: -20.5, halfWidth: 2.9, color: 0xc084fc },
];

/**
 * Determines if (x, z) is on a walkable island or bridge, and returns its exact surface Y.
 */
export function getWalkableSurface(x: number, z: number): { walkable: boolean; y: number } {
  let bestWalkable = false;
  let bestY = -999;

  for (const isl of ISLAND_DEFS) {
    const dx = x - isl.x;
    const dz = z - isl.z;
    if (dx * dx + dz * dz <= (isl.radius - 0.65) * (isl.radius - 0.65)) {
      if (!bestWalkable || isl.y > bestY) {
        bestWalkable = true;
        bestY = isl.y;
      }
    }
  }

  for (const br of BRIDGE_DEFS) {
    const vx = br.bx - br.ax;
    const vz = br.bz - br.az;
    const lenSq = vx * vx + vz * vz;
    if (lenSq < 0.0001) continue;
    const t = ((x - br.ax) * vx + (z - br.az) * vz) / lenSq;
    if (t >= -0.06 && t <= 1.06) {
      const clampedT = Math.max(0, Math.min(1, t));
      const projX = br.ax + vx * clampedT;
      const projZ = br.az + vz * clampedT;
      const dist = Math.hypot(x - projX, z - projZ);
      if (dist <= br.halfWidth - 0.45) {
        const y = br.ay + (br.by - br.ay) * clampedT;
        if (!bestWalkable || y > bestY) {
          bestWalkable = true;
          bestY = y;
        }
      }
    }
  }

  return { walkable: bestWalkable, y: bestY };
}

export interface CoinItem {
  id: number;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  collected: boolean;
}

export interface PortalEntry {
  realmId: RealmId;
  npc: NPCRig;
  ringMesh: THREE.Mesh;
  gemMesh: THREE.Mesh;
  hitBox: THREE.Mesh;
  position: THREE.Vector3;
}

export interface FantasyWorldRefs {
  root: THREE.Group;
  coins: CoinItem[];
  portals: Record<RealmId, PortalEntry>;
  waterMesh: THREE.Mesh;
  fireflies: THREE.InstancedMesh;
  fireflyBasePositions: Array<{ x: number; y: number; z: number; phase: number; speed: number }>;
  floatingIslets: Array<{ mesh: THREE.Object3D; baseY: number; phase: number }>;
}

function createStylizedTree(foliageHex: number, scale = 1): THREE.Group {
  const tree = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: foliageHex,
    roughness: 0.65,
    metalness: 0.05,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.3, 8), trunkMat);
  trunk.position.y = 0.65;
  trunk.castShadow = true;
  tree.add(trunk);

  const tier1 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.4, 8), leafMat);
  tier1.position.y = 1.7;
  tier1.castShadow = true;
  tree.add(tier1);

  const tier2 = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.2, 8), leafMat);
  tier2.position.y = 2.45;
  tier2.castShadow = true;
  tree.add(tier2);

  const tier3 = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.95, 8), leafMat);
  tier3.position.y = 3.1;
  tier3.castShadow = true;
  tree.add(tier3);

  tree.scale.setScalar(scale);
  return tree;
}

function createCrystalCluster(colorHex: number, scale = 1): THREE.Group {
  const cluster = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.35,
    roughness: 0.15,
    metalness: 0.2,
    clearcoat: 1.0,
  });

  const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.4, 6), mat);
  c1.position.y = 0.7;
  c1.castShadow = true;
  cluster.add(c1);

  const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.95, 6), mat);
  c2.position.set(0.28, 0.45, 0.12);
  c2.rotation.z = -0.35;
  cluster.add(c2);

  const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.85, 6), mat);
  c3.position.set(-0.24, 0.4, -0.15);
  c3.rotation.z = 0.3;
  c3.rotation.x = -0.2;
  cluster.add(c3);

  cluster.scale.setScalar(scale);
  return cluster;
}

function createCoinMesh(): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.25,
    roughness: 0.18,
    metalness: 0.92,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    roughness: 0.25,
    metalness: 0.85,
  });

  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 18), goldMat);
  disc.rotation.x = Math.PI / 2;
  disc.castShadow = true;
  g.add(disc);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 8, 20), rimMat);
  g.add(ring);

  return g;
}

export function createFantasyWorld(maxAnisotropy: number): FantasyWorldRefs {
  const root = new THREE.Group();

  // 1. Sky Dome
  const skyTex = createSkyGradientTexture();
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(180, 32, 24),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }),
  );
  root.add(skyDome);

  // 2. Expansive Shimmering Fantasy Ocean / Sky Sea
  const waterGeo = new THREE.PlaneGeometry(340, 340, 40, 40);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x1e1b4b,
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.65,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = -4.8;
  waterMesh.receiveShadow = true;
  root.add(waterMesh);

  // Glowing Magical Stream winding under Bridge 1->2
  const streamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-40, -4.55, 28),
    new THREE.Vector3(-15, -4.55, 14),
    new THREE.Vector3(-9, -4.55, -2),
    new THREE.Vector3(6, -4.55, -12),
    new THREE.Vector3(35, -4.55, -24),
  ]);
  const streamMesh = new THREE.Mesh(
    new THREE.TubeGeometry(streamCurve, 40, 1.7, 8, false),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.7,
      roughness: 0.15,
    }),
  );
  streamMesh.scale.y = 0.12;
  root.add(streamMesh);

  // 3. Islands
  const floatingIslets: Array<{ mesh: THREE.Object3D; baseY: number; phase: number }> = [];

  ISLAND_DEFS.forEach((isl) => {
    const islGroup = new THREE.Group();
    islGroup.position.set(isl.x, isl.y, isl.z);

    const tileColors: Record<ScenicIslandKey, [string, string]> = {
      valley: ['#10b981', '#059669'],
      bridge: ['#0284c7', '#0369a1'],
      island: ['#9333ea', '#7e22ce'],
      citadel: ['#312e81', '#1e1b4b'],
    };
    const [pHex, sHex] = tileColors[isl.id];
    const topTex = createTileFloorTexture(pHex, sHex, maxAnisotropy);

    // Top walkable slab
    const topDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(isl.radius, isl.radius * 0.96, 0.8, 32),
      new THREE.MeshStandardMaterial({
        map: topTex,
        roughness: 0.65,
        metalness: 0.08,
      }),
    );
    topDisc.position.y = -0.4;
    topDisc.receiveShadow = true;
    islGroup.add(topDisc);

    // Golden/Stone Rim Ring
    const rimRing = new THREE.Mesh(
      new THREE.TorusGeometry(isl.radius - 0.1, 0.24, 10, 36),
      new THREE.MeshStandardMaterial({
        color: isl.id === 'citadel' ? 0xfbbf24 : isl.rimColor,
        roughness: 0.35,
        metalness: isl.id === 'citadel' ? 0.85 : 0.2,
      }),
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = -0.04;
    islGroup.add(rimRing);

    // Floating island rocky underside cone
    const underCone = new THREE.Mesh(
      new THREE.ConeGeometry(isl.radius * 0.92, 7.5, 12),
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.88,
        flatShading: true,
      }),
    );
    underCone.rotation.x = Math.PI;
    underCone.position.y = -4.55;
    islGroup.add(underCone);

    root.add(islGroup);
  });

  // 4. Magic Bridges
  BRIDGE_DEFS.forEach((br) => {
    const start = new THREE.Vector3(br.ax, br.ay, br.az);
    const end = new THREE.Vector3(br.bx, br.by, br.bz);
    const mid = start.clone().add(end).multiplyScalar(0.5);
    const length = start.distanceTo(end) + 1.2;

    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.copy(mid);
    bridgeGroup.lookAt(end);

    const deckMat = new THREE.MeshStandardMaterial({
      color: br.color,
      emissive: br.color,
      emissiveIntensity: 0.22,
      roughness: 0.32,
      metalness: 0.35,
    });
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(br.halfWidth * 2, 0.45, length),
      deckMat,
    );
    deck.position.y = -0.225;
    deck.receiveShadow = true;
    deck.castShadow = true;
    bridgeGroup.add(deck);

    // Balustrade golden posts
    const postMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.25,
      metalness: 0.88,
    });
    const postCount = 4;
    for (let i = 0; i < postCount; i++) {
      const zOff = -length * 0.4 + (i / (postCount - 1)) * length * 0.8;
      [-br.halfWidth + 0.15, br.halfWidth - 0.15].forEach((xOff) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 1.1, 8), postMat);
        post.position.set(xOff, 0.55, zOff);
        post.castShadow = true;
        bridgeGroup.add(post);

        const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), deckMat);
        cap.position.set(xOff, 1.2, zOff);
        bridgeGroup.add(cap);
      });
    }

    root.add(bridgeGroup);
  });

  // 5. Island Scenery Props (Trees, Crystals, Obelisks, Castle Towers)
  // Island 1 Trees & Crystals
  const valleyProps = [
    { x: -31, z: 17, s: 1.25, c: 0x34d399 },
    { x: -32, z: 8, s: 1.0, c: 0x10b981 },
    { x: -20, z: 20, s: 1.15, c: 0x2dd4bf },
    { x: -17, z: 16, s: 0.9, c: 0x34d399 },
    { x: -28, z: 4, s: 1.1, c: 0x059669 },
  ];
  valleyProps.forEach((p) => {
    const t = createStylizedTree(p.c, p.s);
    t.position.set(p.x, 0, p.z);
    root.add(t);
  });
  const vc1 = createCrystalCluster(0x34d399, 1.1);
  vc1.position.set(-29, 0, 12);
  root.add(vc1);

  // Island 2 Arcane Obelisks
  const obeliskMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.4,
    metalness: 0.6,
  });
  const obeliskGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.8,
  });
  [
    [-6.5, -3.5],
    [6.5, -3.5],
    [-6.5, 6.8],
    [6.5, 6.8],
  ].forEach(([ox, oz]) => {
    const ob = new THREE.Group();
    ob.position.set(ox, 1.4, oz);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 3.4, 6), obeliskMat);
    pillar.position.y = 1.7;
    pillar.castShadow = true;
    ob.add(pillar);
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), obeliskGlowMat);
    tip.position.y = 3.85;
    ob.add(tip);
    root.add(ob);
  });

  // Island 3 Cherry/Amethyst Fantasy Trees & Crystals
  [
    { x: 30, z: -14, s: 1.2, c: 0xf472b6 },
    { x: 31, z: -3, s: 1.0, c: 0xe879f9 },
    { x: 20, z: -15, s: 1.1, c: 0xc084fc },
    { x: 27, z: 0, s: 0.95, c: 0xf472b6 },
  ].forEach((p) => {
    const t = createStylizedTree(p.c, p.s);
    t.position.set(p.x, 3.2, p.z);
    root.add(t);
  });
  const ic1 = createCrystalCluster(0xe879f9, 1.3);
  ic1.position.set(29, 3.2, -9);
  root.add(ic1);

  // Island 4 Boss Citadel Towers & Gate Arch
  const castleStoneMat = new THREE.MeshStandardMaterial({
    color: 0x312e81,
    roughness: 0.55,
    metalness: 0.35,
  });
  const castleRoofMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.25,
    metalness: 0.85,
  });
  [
    [-8.5, -33],
    [8.5, -33],
    [-10.2, -25],
    [10.2, -25],
  ].forEach(([tx, tz]) => {
    const tower = new THREE.Group();
    tower.position.set(tx, 5.0, tz);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.6, 8.0, 12), castleStoneMat);
    col.position.y = 4.0;
    col.castShadow = true;
    tower.add(col);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.85, 3.6, 12), castleRoofMat);
    roof.position.y = 9.8;
    roof.castShadow = true;
    tower.add(roof);
    root.add(tower);
  });
  // Citadel Back Throne Wall Arch
  const archLeft = new THREE.Mesh(new THREE.BoxGeometry(1.4, 7, 1.4), castleStoneMat);
  archLeft.position.set(-4.2, 8.5, -35.5);
  archLeft.castShadow = true;
  root.add(archLeft);
  const archRight = archLeft.clone();
  archRight.position.x = 4.2;
  root.add(archRight);
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.5, 1.8), castleRoofMat);
  archTop.position.set(0, 12.2, -35.5);
  archTop.castShadow = true;
  root.add(archTop);

  // 6. Surrounding Distant Mountains & Floating Sky Islets (natural perimeter)
  const mountainMat = new THREE.MeshStandardMaterial({
    color: 0x312e81,
    roughness: 0.85,
    flatShading: true,
  });
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const dist = 68 + (i % 3) * 14;
    const h = 16 + (i % 4) * 7;
    const r = 9 + (i % 3) * 4;
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mountainMat);
    m.position.set(Math.cos(angle) * dist, h / 2 - 6, Math.sin(angle) * dist - 8);
    root.add(m);
  }

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + 0.35;
    const dist = 42 + (i % 2) * 10;
    const baseY = 7 + (i % 3) * 3.5;
    const islet = new THREE.Group();
    const top = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 2.5, 0.7, 10),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xa855f7 : 0x38bdf8, roughness: 0.6 }),
    );
    const bot = new THREE.Mesh(
      new THREE.ConeGeometry(2.5, 3.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85, flatShading: true }),
    );
    bot.rotation.x = Math.PI;
    bot.position.y = -2.1;
    islet.add(top, bot);
    islet.position.set(Math.cos(angle) * dist, baseY, Math.sin(angle) * dist - 6);
    root.add(islet);
    floatingIslets.push({ mesh: islet, baseY, phase: i * 0.9 });
  }

  // 7. Instanced Fireflies / Magic Motes
  const fireflyCount = 90;
  const fireflyGeo = new THREE.OctahedronGeometry(0.13, 0);
  const fireflyMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const fireflies = new THREE.InstancedMesh(fireflyGeo, fireflyMat, fireflyCount);
  fireflies.frustumCulled = false;
  const fireflyBasePositions: Array<{
    x: number;
    y: number;
    z: number;
    phase: number;
    speed: number;
  }> = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < fireflyCount; i++) {
    const isl = ISLAND_DEFS[i % ISLAND_DEFS.length];
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.random() * isl.radius * 0.95;
    const bx = isl.x + Math.cos(ang) * rad;
    const by = isl.y + 1.2 + Math.random() * 4.5;
    const bz = isl.z + Math.sin(ang) * rad;
    fireflyBasePositions.push({
      x: bx,
      y: by,
      z: bz,
      phase: Math.random() * Math.PI * 2,
      speed: 0.8 + Math.random() * 1.4,
    });
    dummy.position.set(bx, by, bz);
    dummy.updateMatrix();
    fireflies.setMatrixAt(i, dummy.matrix);
  }
  fireflies.instanceMatrix.needsUpdate = true;
  fireflies.computeBoundingSphere();
  root.add(fireflies);

  // 8. Collectible Golden Coins along the adventure paths
  const coinCoords: Array<[number, number]> = [
    [-21, 15],
    [-19, 11],
    [-16, 9],
    [-11.5, 6.8],
    [-7, 4.5],
    [-4, 5],
    [4, 5],
    [6, -1],
    [11.5, -2.8],
    [17, -5],
    [20, -10],
    [26, -12],
    [27, -4],
    [21, -4],
    [13, -17],
    [0, -4],
    [0, -9.5],
    [0, -14],
    [0, -19],
    [-5, -24],
    [5, -24],
    [-7, -29],
    [7, -29],
    [0, -22],
  ];

  const coins: CoinItem[] = coinCoords.map(([cx, cz], idx) => {
    const surf = getWalkableSurface(cx, cz);
    const cy = (surf.walkable ? surf.y : 0) + 0.9;
    const mesh = createCoinMesh();
    mesh.position.set(cx, cy, cz);
    root.add(mesh);
    return { id: idx, mesh, x: cx, y: cy, z: cz, collected: false };
  });

  // Scenic Sky Dragon landmark on the side amethyst island
  const scenicDragon = createDragonNPC();
  scenicDragon.group.position.set(24, 3.2, -8);
  scenicDragon.group.rotation.y = -0.7;
  root.add(scenicDragon.group);

  // 9. Portals & NPCs for the 3 Playable Realms
  const portals = {} as Record<RealmId, PortalEntry>;
  REALMS.forEach((realm) => {
    let npc: NPCRig;
    if (realm.npcKey === 'guardian') npc = createGuardianNPC();
    else if (realm.npcKey === 'mage') npc = createMageNPC();
    else if (realm.npcKey === 'dragon') npc = createDragonNPC();
    else npc = createBossNPC();

    const pos = new THREE.Vector3(realm.position.x, realm.position.y, realm.position.z);
    npc.group.position.copy(pos);

    // Face toward incoming path / camera
    if (realm.id === 'valley') npc.group.rotation.y = 0.4;
    if (realm.id === 'bridge') npc.group.rotation.y = -0.2;
    if (realm.id === 'citadel') npc.group.rotation.y = 0;

    root.add(npc.group);

    // Glowing Rune Ring beneath NPC
    const ringTex = createRuneRingTexture(realm.accentHex);
    const ringMat = new THREE.MeshBasicMaterial({
      map: ringTex,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const ringMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(pos.x, pos.y + 0.04, pos.z);
    root.add(ringMesh);

    // Floating Knowledge Gem Beacon above NPC
    const gemMat = new THREE.MeshPhysicalMaterial({
      color: realm.accentHex,
      emissive: realm.accentHex,
      emissiveIntensity: 0.5,
      roughness: 0.12,
      metalness: 0.25,
      clearcoat: 1.0,
    });
    const gemMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), gemMat);
    gemMesh.position.set(pos.x, pos.y + 4.1, pos.z);
    root.add(gemMesh);

    // Invisible click hit-box on layer 1 for fast raycasting
    const hitBox = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.3, 4.6, 10),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitBox.position.set(pos.x, pos.y + 2.3, pos.z);
    hitBox.layers.set(1);
    hitBox.userData.realmId = realm.id;
    root.add(hitBox);

    portals[realm.id] = {
      realmId: realm.id,
      npc,
      ringMesh,
      gemMesh,
      hitBox,
      position: pos,
    };
  });

  return {
    root,
    coins,
    portals,
    waterMesh,
    fireflies,
    fireflyBasePositions,
    floatingIslets,
  };
}
