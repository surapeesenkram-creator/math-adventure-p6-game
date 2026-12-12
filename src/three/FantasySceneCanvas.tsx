import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { REALMS } from '../data/realms';
import { CharacterConfig, PlayerAnimState, RealmId } from '../types/game';
import { soundEngine } from '../utils/soundEngine';
import { AdventurerRig, animateAdventurer, createAdventurer } from './models/createAdventurer';
import { animateNPC } from './models/createNPCs';
import { createFantasyWorld, getWalkableSurface } from './models/createFantasyWorld';
import { createContactShadowTexture } from './textures';

export interface VirtualInputState {
  moveX: number; // -1..1
  moveZ: number; // -1..1
  jumpPressed: boolean;
}

interface FantasySceneCanvasProps {
  mode: 'home' | 'explore' | 'challenge' | 'report' | 'team-battle' | 'team-victory';
  character: CharacterConfig;
  activeRealmId: RealmId;
  unlockedRealms: Record<RealmId, boolean>;
  completedRealms: Record<RealmId, boolean>;
  playerAnimOverride: PlayerAnimState | null;
  warpTrigger: { realmId: RealmId; nonce: number } | null;
  virtualInputRef: React.MutableRefObject<VirtualInputState>;
  onCoinCollected: (deltaCoins: number) => void;
  onNearRealmChange: (realmId: RealmId | null) => void;
  onSelectRealmPortal: (realmId: RealmId) => void;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _pointer = new THREE.Vector2();

export function FantasySceneCanvas({
  mode,
  character,
  activeRealmId,
  unlockedRealms,
  completedRealms,
  playerAnimOverride,
  warpTrigger,
  virtualInputRef,
  onCoinCollected,
  onNearRealmChange,
  onSelectRealmPortal,
}: FantasySceneCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Refs synced with latest React props without tearing down WebGL
  const modeRef = useRef(mode);
  const activeRealmRef = useRef(activeRealmId);
  const unlockedRef = useRef(unlockedRealms);
  const completedRef = useRef(completedRealms);
  const animOverrideRef = useRef(playerAnimOverride);
  const callbacksRef = useRef({
    onCoinCollected,
    onNearRealmChange,
    onSelectRealmPortal,
  });

  modeRef.current = mode;
  activeRealmRef.current = activeRealmId;
  unlockedRef.current = unlockedRealms;
  completedRef.current = completedRealms;
  animOverrideRef.current = playerAnimOverride;
  callbacksRef.current = {
    onCoinCollected,
    onNearRealmChange,
    onSelectRealmPortal,
  };

  // Player rig swap ref when gender/outfit changes
  const characterRef = useRef(character);
  const playerWrapperRef = useRef<THREE.Group | null>(null);
  const adventurerRigRef = useRef<AdventurerRig | null>(null);
  const playerPosRef = useRef(new THREE.Vector3(-24, 0, 18.5));
  const playerFacingRef = useRef(Math.PI);

  useEffect(() => {
    characterRef.current = character;
    const wrapper = playerWrapperRef.current;
    if (wrapper) {
      while (wrapper.children.length > 0) {
        wrapper.remove(wrapper.children[0]);
      }
      const nextRig = createAdventurer(character);
      wrapper.add(nextRig.root);
      adventurerRigRef.current = nextRig;
    }
  }, [character]);

  // Handle explicit realm warp triggers (from map dock or starting adventure)
  useEffect(() => {
    if (!warpTrigger) return;
    const targetRealm = REALMS.find((r) => r.id === warpTrigger.realmId);
    if (!targetRealm) return;
    const spawnOffsets: Record<RealmId, [number, number]> = {
      valley: [-24, 18.2],
      bridge: [0, 8.2],
      citadel: [0, -21.5],
    };
    const [sx, sz] = spawnOffsets[targetRealm.id];
    const surf = getWalkableSurface(sx, sz);
    playerPosRef.current.set(sx, surf.walkable ? surf.y : targetRealm.position.y, sz);
    playerFacingRef.current = Math.atan2(
      targetRealm.position.x - sx,
      targetRealm.position.z - sz,
    );
  }, [warpTrigger]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. Software WebGL Guard
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x3b1d6a, 0.0095);

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.2, 320);
    camera.position.set(-24, 6, 28);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    // 2. Mandatory Studio Environment Map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 3. Three-point Fantasy Lighting Rig (Warm Sun + Cool Sky Hemisphere + Rim)
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x312e81, 0.85);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
    sunLight.position.set(22, 36, 24);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 110;
    const d = 46;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xf472b6, 0.65);
    rimLight.position.set(-25, 16, -35);
    scene.add(rimLight);

    // 4. Build World & Player
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const world = createFantasyWorld(maxAniso);
    scene.add(world.root);

    const playerWrapper = new THREE.Group();
    const initialRig = createAdventurer(characterRef.current);
    playerWrapper.add(initialRig.root);
    scene.add(playerWrapper);
    playerWrapperRef.current = playerWrapper;
    adventurerRigRef.current = initialRig;

    // Grounded Contact Shadow beneath Player
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 1.3),
      new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.75,
      }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    scene.add(shadowPlane);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 5. Input & Raycasting
    const keys: Record<string, boolean> = {};
    let jumpVelY = 0;
    let isGrounded = true;
    let jumpOffsetY = 0;
    let lastNearRealm: RealmId | null = null;

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const clickableHitBoxes = Object.values(world.portals).map((p) => p.hitBox);

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)
      ) {
        return;
      }
      keys[e.code] = true;
      if (e.code === 'Space' && modeRef.current === 'explore' && isGrounded) {
        jumpVelY = 7.4;
        isGrounded = false;
        soundEngine.playJump();
      }
      if ((e.code === 'KeyE' || e.code === 'Enter') && modeRef.current === 'explore' && lastNearRealm) {
        if (unlockedRef.current[lastNearRealm]) {
          callbacksRef.current.onSelectRealmPortal(lastNearRealm);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const onCanvasClick = (e: MouseEvent) => {
      if (modeRef.current !== 'explore') return;
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(clickableHitBoxes, false);
      if (hits.length > 0) {
        const rid = hits[0].object.userData.realmId as RealmId | undefined;
        if (rid && unlockedRef.current[rid]) {
          callbacksRef.current.onSelectRealmPortal(rid);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('click', onCanvasClick);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // WebGL context safety
    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // 6. Animation & Physics Loop with Software-WebGL Pacing
    const clock = new THREE.Clock();
    const camPos = new THREE.Vector3().copy(camera.position);
    const camTarget = new THREE.Vector3(-24, 1.5, 14);
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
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

    function tick() {
      if (disposed) return;
      const rawDt = clock.getDelta();
      const dt = Math.min(rawDt, 0.08);
      const elapsed = clock.getElapsedTime();
      const currentMode = modeRef.current;

      // Update floating islets & fireflies
      for (const isl of world.floatingIslets) {
        isl.mesh.position.y = isl.baseY + Math.sin(elapsed * 0.9 + isl.phase) * 0.45;
      }
      for (let i = 0; i < world.fireflyBasePositions.length; i++) {
        const fp = world.fireflyBasePositions[i];
        _dummy.position.set(
          fp.x + Math.sin(elapsed * fp.speed + fp.phase) * 0.65,
          fp.y + Math.cos(elapsed * fp.speed * 1.2 + fp.phase) * 0.5,
          fp.z + Math.cos(elapsed * fp.speed * 0.8 + fp.phase) * 0.65,
        );
        const s = 0.7 + 0.4 * Math.sin(elapsed * 3 + fp.phase);
        _dummy.scale.setScalar(s);
        _dummy.updateMatrix();
        world.fireflies.setMatrixAt(i, _dummy.matrix);
      }
      world.fireflies.instanceMatrix.needsUpdate = true;

      // Animate NPCs, Portals, Gems
      REALMS.forEach((r) => {
        const entry = world.portals[r.id];
        animateNPC(entry.npc, elapsed);
        entry.ringMesh.rotation.z = elapsed * 0.35;
        const isUnlocked = unlockedRef.current[r.id];
        const isCompleted = completedRef.current[r.id];
        entry.gemMesh.visible = isUnlocked;
        entry.gemMesh.rotation.y = elapsed * 1.6;
        entry.gemMesh.position.y =
          entry.position.y + (isCompleted ? 4.4 : 3.9) + Math.sin(elapsed * 2.4) * 0.22;
        (entry.ringMesh.material as THREE.MeshBasicMaterial).opacity = isUnlocked ? 0.92 : 0.25;
      });

      // Animate & check coins
      let moving = false;
      const pPos = playerPosRef.current;

      if (currentMode === 'explore') {
        let moveX = 0;
        let moveZ = 0;
        if (keys['KeyW'] || keys['ArrowUp']) moveZ -= 1;
        if (keys['KeyS'] || keys['ArrowDown']) moveZ += 1;
        if (keys['KeyA'] || keys['ArrowLeft']) moveX -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) moveX += 1;

        const vInput = virtualInputRef.current;
        if (Math.abs(vInput.moveX) > 0.08 || Math.abs(vInput.moveZ) > 0.08) {
          moveX = vInput.moveX;
          moveZ = vInput.moveZ;
        }
        if (vInput.jumpPressed && isGrounded) {
          jumpVelY = 7.4;
          isGrounded = false;
          vInput.jumpPressed = false;
          soundEngine.playJump();
        }

        const mag = Math.hypot(moveX, moveZ);
        if (mag > 0.05) {
          moving = true;
          const nx = moveX / Math.max(1, mag);
          const nz = moveZ / Math.max(1, mag);
          const speed = 9.2;
          const tryX = pPos.x + nx * speed * dt;
          const tryZ = pPos.z + nz * speed * dt;

          const surfBoth = getWalkableSurface(tryX, tryZ);
          if (surfBoth.walkable) {
            pPos.x = tryX;
            pPos.z = tryZ;
            pPos.y = THREE.MathUtils.damp(pPos.y, surfBoth.y, 16, dt);
          } else {
            // Smooth wall sliding along X or Z
            const surfX = getWalkableSurface(tryX, pPos.z);
            const surfZ = getWalkableSurface(pPos.x, tryZ);
            if (surfX.walkable) {
              pPos.x = tryX;
              pPos.y = THREE.MathUtils.damp(pPos.y, surfX.y, 16, dt);
            } else if (surfZ.walkable) {
              pPos.z = tryZ;
              pPos.y = THREE.MathUtils.damp(pPos.y, surfZ.y, 16, dt);
            }
          }

          const targetAngle = Math.atan2(nx, nz);
          let diff = targetAngle - playerFacingRef.current;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          playerFacingRef.current += diff * Math.min(1, dt * 12);
        }

        // Jump physics
        if (!isGrounded || jumpOffsetY > 0) {
          jumpVelY -= 19.5 * dt;
          jumpOffsetY += jumpVelY * dt;
          if (jumpOffsetY <= 0) {
            jumpOffsetY = 0;
            jumpVelY = 0;
            isGrounded = true;
          }
        }

        // Check coin pickup
        for (const coin of world.coins) {
          if (coin.collected) continue;
          coin.mesh.rotation.y = elapsed * 2.6 + coin.id * 0.4;
          coin.mesh.position.y = coin.y + Math.sin(elapsed * 3 + coin.id) * 0.16;
          const distSq =
            (pPos.x - coin.x) * (pPos.x - coin.x) + (pPos.z - coin.z) * (pPos.z - coin.z);
          if (distSq < 2.2) {
            coin.collected = true;
            coin.mesh.visible = false;
            soundEngine.playCoinCollect();
            callbacksRef.current.onCoinCollected(1);
          }
        }

        // Check proximity to Realm Portals
        let nearRealm: RealmId | null = null;
        for (const r of REALMS) {
          const dist = Math.hypot(pPos.x - r.position.x, pPos.z - r.position.z);
          if (dist < 4.5) {
            nearRealm = r.id;
            break;
          }
        }
        if (nearRealm !== lastNearRealm) {
          lastNearRealm = nearRealm;
          callbacksRef.current.onNearRealmChange(nearRealm);
        }
      } else {
        // Spin coins nicely in background
        for (const coin of world.coins) {
          if (!coin.collected) {
            coin.mesh.rotation.y = elapsed * 2.2 + coin.id * 0.4;
          }
        }
      }

      // Position player & shadow
      playerWrapper.position.set(pPos.x, pPos.y + jumpOffsetY, pPos.z);
      playerWrapper.rotation.y = playerFacingRef.current;

      shadowPlane.position.set(pPos.x, pPos.y + 0.03, pPos.z);
      const shadowScale = Math.max(0.5, 1 - jumpOffsetY * 0.18);
      shadowPlane.scale.setScalar(shadowScale);

      // Animate adventurer character
      if (adventurerRigRef.current) {
        const animState: PlayerAnimState = animOverrideRef.current
          ? animOverrideRef.current
          : !isGrounded
            ? 'jump'
            : moving
              ? 'walk'
              : 'idle';
        animateAdventurer(adventurerRigRef.current, animState, elapsed, dt);
      }

      // Camera Choreography
      if (currentMode === 'home') {
        // Showcase hero standing on Island 1 looking toward the fantasy vista
        _vec3A.set(
          pPos.x + Math.sin(elapsed * 0.25) * 4.8,
          pPos.y + 2.4 + Math.sin(elapsed * 0.4) * 0.35,
          pPos.z + 5.6,
        );
        _vec3B.set(pPos.x + 1.2, pPos.y + 1.1, pPos.z - 2.2);
      } else if (currentMode === 'challenge' || currentMode === 'team-battle') {
        const r = REALMS.find((rm) => rm.id === activeRealmRef.current) || REALMS[0];
        // Frame both hero and guardian/boss cinematically
        _vec3A.set(r.position.x + 5.5, r.position.y + 3.6, r.position.z + 8.5);
        _vec3B.set(r.position.x - 1.0, r.position.y + 1.7, r.position.z);
      } else if (currentMode === 'team-victory') {
        const r = REALMS[REALMS.length - 1]; // Citadel celebration framing
        _vec3A.set(
          r.position.x + Math.sin(elapsed * 0.35) * 9.0,
          r.position.y + 4.8,
          r.position.z + 11.5,
        );
        _vec3B.set(r.position.x, r.position.y + 2.0, r.position.z);
      } else {
        // Third-person smooth adventure chase camera
        _vec3A.set(pPos.x, pPos.y + 7.2, pPos.z + 11.2);
        _vec3B.set(pPos.x, pPos.y + 1.4, pPos.z - 1.5);
      }

      const camLambda = currentMode === 'explore' ? 7.5 : 4.5;
      camPos.x = THREE.MathUtils.damp(camPos.x, _vec3A.x, camLambda, dt);
      camPos.y = THREE.MathUtils.damp(camPos.y, _vec3A.y, camLambda, dt);
      camPos.z = THREE.MathUtils.damp(camPos.z, _vec3A.z, camLambda, dt);
      camTarget.x = THREE.MathUtils.damp(camTarget.x, _vec3B.x, camLambda, dt);
      camTarget.y = THREE.MathUtils.damp(camTarget.y, _vec3B.y, camLambda, dt);
      camTarget.z = THREE.MathUtils.damp(camTarget.z, _vec3B.z, camLambda, dt);

      camera.position.copy(camPos);
      camera.lookAt(camTarget);

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('click', onCanvasClick);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else if (mesh.material) {
            mesh.material.dispose();
          }
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [virtualInputRef]);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 w-full h-full z-0 select-none"
      aria-label="โลกผจญภัย 3 มิติ Math Adventure 3D"
    />
  );
}
