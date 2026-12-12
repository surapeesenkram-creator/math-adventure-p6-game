import * as THREE from 'three';
import { createFractionShieldTexture } from '../textures';

export interface NPCRig {
  group: THREE.Group;
  floatPart: THREE.Object3D;
  orbOrCrown?: THREE.Object3D;
  leftWing?: THREE.Object3D;
  rightWing?: THREE.Object3D;
  key: 'guardian' | 'mage' | 'dragon' | 'boss';
}

export function createGuardianNPC(): NPCRig {
  const group = new THREE.Group();
  const floatPart = new THREE.Group();
  floatPart.position.y = 1.25;
  group.add(floatPart);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.78,
    metalness: 0.18,
  });
  const emeraldMat = new THREE.MeshPhysicalMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.55,
    roughness: 0.15,
    metalness: 0.1,
    clearcoat: 1.0,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.22,
    metalness: 0.9,
  });

  // Armored chest
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.36, 0.95, 8), stoneMat);
  body.castShadow = true;
  floatPart.add(body);

  // Glowing crystal core
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), emeraldMat);
  core.position.set(0, 0.08, 0.44);
  floatPart.add(core);

  // Pauldrons
  const pauldronGeo = new THREE.SphereGeometry(0.28, 12, 12);
  const leftP = new THREE.Mesh(pauldronGeo, goldMat);
  leftP.position.set(-0.62, 0.35, 0);
  leftP.castShadow = true;
  floatPart.add(leftP);

  const rightP = leftP.clone();
  rightP.position.x = 0.62;
  floatPart.add(rightP);

  // Helmeted head + visor
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.48, 0.48), stoneMat);
  head.position.y = 0.76;
  head.castShadow = true;
  floatPart.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.08), emeraldMat);
  visor.position.set(0, 0.78, 0.24);
  floatPart.add(visor);

  // Fraction 1/2 Shield!
  const shieldTex = createFractionShieldTexture();
  const shieldMat = new THREE.MeshStandardMaterial({
    map: shieldTex,
    roughness: 0.35,
    metalness: 0.3,
  });
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.1, 24), shieldMat);
  shield.rotation.x = Math.PI / 2;
  shield.position.set(-0.76, -0.05, 0.35);
  shield.castShadow = true;
  floatPart.add(shield);

  // Orbiting crown rune
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 10, 24), goldMat);
  crown.rotation.x = Math.PI / 2;
  crown.position.y = 1.18;
  floatPart.add(crown);

  return { group, floatPart, orbOrCrown: crown, key: 'guardian' };
}

export function createMageNPC(): NPCRig {
  const group = new THREE.Group();
  const floatPart = new THREE.Group();
  floatPart.position.y = 0.1;
  group.add(floatPart);

  const robeMat = new THREE.MeshStandardMaterial({
    color: 0x3b0764,
    roughness: 0.7,
    metalness: 0.1,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.4,
    roughness: 0.25,
    metalness: 0.6,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd5b5, roughness: 0.65 });
  const beardMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.2,
    metalness: 0.9,
  });

  // Flowing wizard robe
  const robe = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.45, 16), robeMat);
  robe.position.y = 0.72;
  robe.castShadow = true;
  floatPart.add(robe);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 20), trimMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.95;
  floatPart.add(belt);

  // Head & Beard
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 20), skinMat);
  head.position.y = 1.56;
  head.castShadow = true;
  floatPart.add(head);

  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 12), beardMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0, 1.32, 0.14);
  floatPart.add(beard);

  // Eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
  lEye.position.set(-0.08, 1.58, 0.24);
  floatPart.add(lEye);
  const rEye = lEye.clone();
  rEye.position.x = 0.08;
  floatPart.add(rEye);

  // Wizard Hat
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.05, 20), robeMat);
  brim.position.y = 1.76;
  floatPart.add(brim);

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.62, 16), robeMat);
  hatCone.position.y = 2.06;
  hatCone.rotation.z = -0.1;
  hatCone.castShadow = true;
  floatPart.add(hatCone);

  const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.03, 8, 20), goldMat);
  hatBand.rotation.x = Math.PI / 2;
  hatBand.position.y = 1.81;
  floatPart.add(hatBand);

  // Staff + Spinning Decimal Orb
  const staff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 2.0, 10),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 }),
  );
  staff.position.set(0.62, 1.0, 0.25);
  staff.castShadow = true;
  floatPart.add(staff);

  const orb = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.22, 1),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.85,
      roughness: 0.15,
      metalness: 0.4,
    }),
  );
  orb.position.set(0.62, 2.15, 0.25);
  floatPart.add(orb);

  return { group, floatPart, orbOrCrown: orb, key: 'mage' };
}

export function createDragonNPC(): NPCRig {
  const group = new THREE.Group();
  const floatPart = new THREE.Group();
  floatPart.position.y = 1.35;
  group.add(floatPart);

  const scaleMat = new THREE.MeshStandardMaterial({
    color: 0x9333ea,
    roughness: 0.42,
    metalness: 0.2,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    roughness: 0.55,
    metalness: 0.05,
  });
  const hornMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    roughness: 0.28,
    metalness: 0.8,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    roughness: 0.5,
    side: THREE.DoubleSide,
  });

  // Dragon Body
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.65, 18, 16), scaleMat);
  torso.scale.set(0.95, 1.15, 1.25);
  torso.castShadow = true;
  floatPart.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 14), bellyMat);
  belly.position.set(0, -0.05, 0.28);
  belly.scale.set(0.85, 1.0, 0.8);
  floatPart.add(belly);

  // Neck & Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.72), scaleMat);
  head.position.set(0, 0.82, 0.45);
  head.castShadow = true;
  floatPart.add(head);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.42), bellyMat);
  snout.position.set(0, 0.74, 0.88);
  floatPart.add(snout);

  // Horns
  const hornGeo = new THREE.ConeGeometry(0.1, 0.45, 10);
  const leftHorn = new THREE.Mesh(hornGeo, hornMat);
  leftHorn.position.set(-0.22, 1.2, 0.28);
  leftHorn.rotation.z = 0.28;
  leftHorn.rotation.x = -0.35;
  floatPart.add(leftHorn);

  const rightHorn = leftHorn.clone();
  rightHorn.position.x = 0.22;
  rightHorn.rotation.z = -0.28;
  floatPart.add(rightHorn);

  // Eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), eyeMat);
  lEye.position.set(-0.22, 0.92, 0.78);
  floatPart.add(lEye);
  const rEye = lEye.clone();
  rEye.position.x = 0.22;
  floatPart.add(rEye);

  // Tail
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.1, 10), scaleMat);
  tail.rotation.x = -Math.PI / 2 - 0.35;
  tail.position.set(0, -0.3, -0.95);
  floatPart.add(tail);

  // Articulated Wings
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.lineTo(1.2, 0.55);
  wingShape.lineTo(0.95, -0.35);
  wingShape.lineTo(0.45, -0.15);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.04,
    bevelEnabled: false,
  });

  const leftWing = new THREE.Group();
  leftWing.position.set(-0.48, 0.32, -0.15);
  const lwMesh = new THREE.Mesh(wingGeo, wingMat);
  lwMesh.scale.x = -1;
  lwMesh.castShadow = true;
  leftWing.add(lwMesh);
  floatPart.add(leftWing);

  const rightWing = new THREE.Group();
  rightWing.position.set(0.48, 0.32, -0.15);
  const rwMesh = new THREE.Mesh(wingGeo, wingMat);
  rwMesh.castShadow = true;
  rightWing.add(rwMesh);
  floatPart.add(rightWing);

  return { group, floatPart, leftWing, rightWing, key: 'dragon' };
}

export function createBossNPC(): NPCRig {
  const group = new THREE.Group();
  const floatPart = new THREE.Group();
  floatPart.position.y = 1.5;
  group.add(floatPart);

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    roughness: 0.35,
    metalness: 0.75,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0x9f1239,
    emissiveIntensity: 0.65,
    roughness: 0.3,
    metalness: 0.25,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.92,
  });

  // Towering Boss Torso
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.48, 1.4, 8), armorMat);
  chest.castShadow = true;
  floatPart.add(chest);

  // Glowing chest core
  const bossCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), crimsonMat);
  bossCore.position.set(0, 0.15, 0.68);
  floatPart.add(bossCore);

  // Spiked Pauldrons
  const pauldronGeo = new THREE.ConeGeometry(0.42, 0.75, 6);
  const lp = new THREE.Mesh(pauldronGeo, goldMat);
  lp.position.set(-0.98, 0.58, 0);
  lp.rotation.z = 0.55;
  lp.castShadow = true;
  floatPart.add(lp);

  const rp = new THREE.Mesh(pauldronGeo, goldMat);
  rp.position.set(0.98, 0.58, 0);
  rp.rotation.z = -0.55;
  rp.castShadow = true;
  floatPart.add(rp);

  // Helmet & Curved Horns
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.66), armorMat);
  head.position.y = 1.05;
  head.castShadow = true;
  floatPart.add(head);

  const eyeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.08), goldMat);
  eyeGlow.position.set(0, 1.08, 0.34);
  floatPart.add(eyeGlow);

  const hornGeo = new THREE.ConeGeometry(0.14, 0.75, 8);
  const lh = new THREE.Mesh(hornGeo, goldMat);
  lh.position.set(-0.42, 1.52, 0);
  lh.rotation.z = 0.5;
  floatPart.add(lh);

  const rh = new THREE.Mesh(hornGeo, goldMat);
  rh.position.set(0.42, 1.52, 0);
  rh.rotation.z = -0.5;
  floatPart.add(rh);

  // Orbiting Error Shards Crown
  const orbitGroup = new THREE.Group();
  orbitGroup.position.y = 0.3;
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), crimsonMat);
    shard.position.set(Math.cos(angle) * 1.45, Math.sin(angle * 2) * 0.25, Math.sin(angle) * 1.45);
    orbitGroup.add(shard);
  }
  floatPart.add(orbitGroup);

  return { group, floatPart, orbOrCrown: orbitGroup, key: 'boss' };
}

export function animateNPC(npc: NPCRig, elapsed: number) {
  if (npc.key === 'guardian') {
    npc.floatPart.position.y = 1.25 + Math.sin(elapsed * 2.1) * 0.14;
    if (npc.orbOrCrown) npc.orbOrCrown.rotation.z = elapsed * 1.2;
  } else if (npc.key === 'mage') {
    npc.floatPart.position.y = 0.1 + Math.sin(elapsed * 1.8) * 0.06;
    if (npc.orbOrCrown) {
      npc.orbOrCrown.rotation.y = elapsed * 2.2;
      npc.orbOrCrown.position.y = 2.15 + Math.sin(elapsed * 3) * 0.08;
    }
  } else if (npc.key === 'dragon') {
    npc.floatPart.position.y = 1.35 + Math.sin(elapsed * 2.5) * 0.18;
    const flap = Math.sin(elapsed * 5.2) * 0.45;
    if (npc.leftWing) npc.leftWing.rotation.z = -flap;
    if (npc.rightWing) npc.rightWing.rotation.z = flap;
  } else if (npc.key === 'boss') {
    npc.floatPart.position.y = 1.55 + Math.sin(elapsed * 1.9) * 0.15;
    if (npc.orbOrCrown) {
      npc.orbOrCrown.rotation.y = elapsed * 1.5;
    }
  }
}
