import * as THREE from 'three';
import { CharacterConfig, PlayerAnimState } from '../../types/game';

export interface AdventurerRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  capeMesh?: THREE.Mesh;
}

export function createAdventurer(config: CharacterConfig): AdventurerRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const isGirl = config.gender === 'girl';
  const isStudent = config.outfit === 'student';

  // Materials with calibrated roughness/metalness contrast
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffd5b5,
    roughness: 0.65,
    metalness: 0.0,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    roughness: 0.2,
    metalness: 0.1,
  });
  const eyeHighlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const cheekMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    roughness: 0.8,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: isGirl ? 0x3b2116 : 0x1e293b,
    roughness: 0.55,
    metalness: 0.05,
  });

  const shirtColor = isStudent ? 0xf8fafc : 0x0284c7; // White uniform vs Azure adventurer tunic
  const bottomColor = isStudent ? 0x1e3a8a : 0x4c1d95; // Navy uniform vs Royal violet
  const accentColor = isStudent ? 0xef4444 : 0xfbbf24; // Crimson ribbon/tie vs Gold trim

  const torsoMat = new THREE.MeshStandardMaterial({
    color: shirtColor,
    roughness: 0.72,
    metalness: 0.05,
  });
  const bottomMat = new THREE.MeshStandardMaterial({
    color: bottomColor,
    roughness: 0.75,
    metalness: 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.3,
    metalness: isStudent ? 0.1 : 0.75,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: isStudent ? 0xf1f5f9 : 0x78350f,
    roughness: 0.5,
    metalness: 0.1,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.85,
  });

  // 1. Torso Group
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.85;
  bodyPivot.add(torsoGroup);

  const chestMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.27, 0.52, 16),
    torsoMat,
  );
  chestMesh.castShadow = true;
  chestMesh.position.y = 0.24;
  torsoGroup.add(chestMesh);

  // Waist / Belt / Skirt
  if (isGirl && isStudent) {
    const skirt = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, 0.34, 16),
      bottomMat,
    );
    skirt.position.y = -0.04;
    skirt.castShadow = true;
    torsoGroup.add(skirt);
  } else {
    const pelvis = new THREE.Mesh(
      new THREE.CylinderGeometry(0.27, 0.25, 0.18, 16),
      bottomMat,
    );
    pelvis.position.y = -0.02;
    pelvis.castShadow = true;
    torsoGroup.add(pelvis);
  }

  // Collar / Scarf / Tie
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.045, 10, 20),
    accentMat,
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.49;
  torsoGroup.add(collar);

  const frontBadge = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.14, 0.06),
    accentMat,
  );
  frontBadge.position.set(0, 0.36, 0.24);
  torsoGroup.add(frontBadge);

  // Backpack or Adventurer Cape
  let capeMesh: THREE.Mesh | undefined;
  if (isStudent) {
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.38, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 }),
    );
    bag.position.set(0, 0.25, -0.26);
    bag.castShadow = true;
    torsoGroup.add(bag);
  } else {
    const capeMat = new THREE.MeshStandardMaterial({
      color: isGirl ? 0xec4899 : 0x7c3aed,
      roughness: 0.6,
      side: THREE.DoubleSide,
    });
    const capeGeo = new THREE.BoxGeometry(0.44, 0.62, 0.05);
    capeGeo.translate(0, -0.28, 0);
    capeMesh = new THREE.Mesh(capeGeo, capeMat);
    capeMesh.position.set(0, 0.46, -0.25);
    capeMesh.rotation.x = 0.18;
    capeMesh.castShadow = true;
    torsoGroup.add(capeMesh);

    // Belt buckle
    const buckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.1, 0.06),
      accentMat,
    );
    buckle.position.set(0, 0.05, 0.27);
    torsoGroup.add(buckle);
  }

  // 2. Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.56, 0);
  torsoGroup.add(headGroup);

  const headMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 24, 24),
    skinMat,
  );
  headMesh.position.y = 0.25;
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Eyes + highlights
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), eyeMat);
  leftEye.position.set(-0.095, 0.26, 0.245);
  headGroup.add(leftEye);
  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), eyeMat);
  rightEye.position.set(0.095, 0.26, 0.245);
  headGroup.add(rightEye);

  const leftShine = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), eyeHighlightMat);
  leftShine.position.set(-0.085, 0.275, 0.28);
  headGroup.add(leftShine);
  const rightShine = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), eyeHighlightMat);
  rightShine.position.set(0.105, 0.275, 0.28);
  headGroup.add(rightShine);

  // Cheeks
  const leftCheek = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), cheekMat);
  leftCheek.scale.set(1.2, 0.7, 0.5);
  leftCheek.position.set(-0.16, 0.19, 0.21);
  headGroup.add(leftCheek);
  const rightCheek = leftCheek.clone();
  rightCheek.position.x = 0.16;
  headGroup.add(rightCheek);

  // Hair cap
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.295, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hairCap.position.y = 0.27;
  hairCap.rotation.x = -0.15;
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  if (isGirl) {
    // Twin tails + hair ribbon
    const tailGeo = new THREE.ConeGeometry(0.1, 0.34, 12);
    const leftTail = new THREE.Mesh(tailGeo, hairMat);
    leftTail.position.set(-0.27, 0.18, -0.08);
    leftTail.rotation.z = 0.42;
    headGroup.add(leftTail);

    const rightTail = new THREE.Mesh(tailGeo, hairMat);
    rightTail.position.set(0.27, 0.18, -0.08);
    rightTail.rotation.z = -0.42;
    headGroup.add(rightTail);

    const bow = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), accentMat);
    bow.position.set(0, 0.54, 0.06);
    headGroup.add(bow);
  } else {
    // Spiky hair tuft
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 8), hairMat);
    tuft.position.set(0, 0.53, 0.12);
    tuft.rotation.x = 0.5;
    headGroup.add(tuft);
  }

  // Adventurer Hat (if adventurer outfit)
  if (!isStudent) {
    const hatBrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.4, 0.04, 20),
      bottomMat,
    );
    hatBrim.position.y = 0.49;
    hatBrim.rotation.x = -0.1;
    headGroup.add(hatBrim);

    const hatCrown = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.36, 16),
      bottomMat,
    );
    hatCrown.position.y = 0.66;
    hatCrown.rotation.x = -0.1;
    hatCrown.castShadow = true;
    headGroup.add(hatCrown);

    const hatBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.025, 8, 20),
      accentMat,
    );
    hatBand.rotation.x = Math.PI / 2 - 0.1;
    hatBand.position.y = 0.52;
    headGroup.add(hatBand);
  }

  // 3. Arms
  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.31, 0.44, 0);
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.068, 0.34, 12),
      torsoMat,
    );
    sleeve.position.y = -0.16;
    sleeve.castShadow = true;
    pivot.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 12), skinMat);
    hand.position.y = -0.35;
    pivot.add(hand);

    torsoGroup.add(pivot);
    return pivot;
  };
  const leftArmPivot = makeArm(-1);
  const rightArmPivot = makeArm(1);

  // 4. Legs
  const makeLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.13, 0.78, 0);

    const upperLeg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.08, 0.36, 12),
      isStudent ? skinMat : bottomMat,
    );
    upperLeg.position.y = -0.18;
    upperLeg.castShadow = true;
    pivot.add(upperLeg);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.24), shoeMat);
    shoe.position.set(0, -0.44, 0.03);
    shoe.castShadow = true;
    pivot.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.04, 0.25), soleMat);
    sole.position.set(0, -0.51, 0.03);
    pivot.add(sole);

    bodyPivot.add(pivot);
    return pivot;
  };
  const leftLegPivot = makeLeg(-1);
  const rightLegPivot = makeLeg(1);

  // Position bodyPivot so shoes touch y = 0 cleanly
  bodyPivot.position.y = -0.24;

  return {
    root,
    bodyPivot,
    torsoGroup,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    capeMesh,
  };
}

export function animateAdventurer(
  rig: AdventurerRig,
  state: PlayerAnimState,
  elapsed: number,
  dt: number,
) {
  const damp = (cur: number, target: number, lambda = 12) =>
    THREE.MathUtils.damp(cur, target, lambda, dt);

  if (state === 'walk') {
    const freq = 10;
    const swing = Math.sin(elapsed * freq) * 0.75;
    rig.leftLegPivot.rotation.x = swing;
    rig.rightLegPivot.rotation.x = -swing;
    rig.leftArmPivot.rotation.x = -swing * 0.85;
    rig.rightArmPivot.rotation.x = swing * 0.85;
    rig.leftArmPivot.rotation.z = damp(rig.leftArmPivot.rotation.z, 0.12);
    rig.rightArmPivot.rotation.z = damp(rig.rightArmPivot.rotation.z, -0.12);
    rig.torsoGroup.position.y = 0.85 + Math.abs(Math.sin(elapsed * freq)) * 0.05;
    rig.torsoGroup.rotation.x = damp(rig.torsoGroup.rotation.x, 0.08);
    rig.headGroup.rotation.z = damp(rig.headGroup.rotation.z, 0);
    if (rig.capeMesh) {
      rig.capeMesh.rotation.x = 0.42 + Math.sin(elapsed * 12) * 0.1;
    }
  } else if (state === 'jump') {
    rig.leftLegPivot.rotation.x = damp(rig.leftLegPivot.rotation.x, 0.45);
    rig.rightLegPivot.rotation.x = damp(rig.rightLegPivot.rotation.x, -0.35);
    rig.leftArmPivot.rotation.x = damp(rig.leftArmPivot.rotation.x, -2.2);
    rig.rightArmPivot.rotation.x = damp(rig.rightArmPivot.rotation.x, -2.2);
    rig.leftArmPivot.rotation.z = damp(rig.leftArmPivot.rotation.z, 0.35);
    rig.rightArmPivot.rotation.z = damp(rig.rightArmPivot.rotation.z, -0.35);
    rig.torsoGroup.rotation.x = damp(rig.torsoGroup.rotation.x, -0.05);
  } else if (state === 'happy' || state === 'victory') {
    const hop = Math.abs(Math.sin(elapsed * 7)) * 0.28;
    rig.bodyPivot.position.y = -0.24 + hop;
    rig.leftArmPivot.rotation.x = damp(rig.leftArmPivot.rotation.x, -2.7);
    rig.rightArmPivot.rotation.x = damp(rig.rightArmPivot.rotation.x, -2.7);
    rig.leftArmPivot.rotation.z = 0.35 + Math.sin(elapsed * 10) * 0.15;
    rig.rightArmPivot.rotation.z = -0.35 - Math.sin(elapsed * 10) * 0.15;
    rig.leftLegPivot.rotation.x = Math.sin(elapsed * 7) * 0.25;
    rig.rightLegPivot.rotation.x = -Math.sin(elapsed * 7) * 0.25;
    if (state === 'victory') {
      rig.bodyPivot.rotation.y += dt * 3.2;
    }
  } else if (state === 'sad') {
    rig.bodyPivot.position.y = damp(rig.bodyPivot.position.y, -0.28);
    rig.torsoGroup.rotation.x = damp(rig.torsoGroup.rotation.x, 0.28);
    rig.headGroup.rotation.z = Math.sin(elapsed * 14) * 0.15;
    rig.leftArmPivot.rotation.x = damp(rig.leftArmPivot.rotation.x, 0.2);
    rig.rightArmPivot.rotation.x = damp(rig.rightArmPivot.rotation.x, 0.2);
    rig.leftLegPivot.rotation.x = damp(rig.leftLegPivot.rotation.x, 0);
    rig.rightLegPivot.rotation.x = damp(rig.rightLegPivot.rotation.x, 0);
  } else {
    // idle
    rig.bodyPivot.position.y = damp(rig.bodyPivot.position.y, -0.24);
    rig.bodyPivot.rotation.y = damp(rig.bodyPivot.rotation.y, 0);
    rig.torsoGroup.position.y = 0.85 + Math.sin(elapsed * 2.2) * 0.025;
    rig.torsoGroup.rotation.x = damp(rig.torsoGroup.rotation.x, 0);
    rig.headGroup.rotation.z = damp(rig.headGroup.rotation.z, 0);
    rig.headGroup.rotation.y = Math.sin(elapsed * 1.1) * 0.08;
    rig.leftLegPivot.rotation.x = damp(rig.leftLegPivot.rotation.x, 0);
    rig.rightLegPivot.rotation.x = damp(rig.rightLegPivot.rotation.x, 0);
    rig.leftArmPivot.rotation.x = damp(rig.leftArmPivot.rotation.x, Math.sin(elapsed * 2.2) * 0.06);
    rig.rightArmPivot.rotation.x = damp(rig.rightArmPivot.rotation.x, -Math.sin(elapsed * 2.2) * 0.06);
    rig.leftArmPivot.rotation.z = damp(rig.leftArmPivot.rotation.z, 0.1);
    rig.rightArmPivot.rotation.z = damp(rig.rightArmPivot.rotation.z, -0.1);
    if (rig.capeMesh) {
      rig.capeMesh.rotation.x = 0.18 + Math.sin(elapsed * 2.5) * 0.05;
    }
  }
}
