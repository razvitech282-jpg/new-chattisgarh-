import * as THREE from 'three';
import type { AnimalDef, BuildingDef, NpcDef, VehicleSpec } from './types';
import type { ProceduralTextureSet } from './textures';

export interface VehicleRig {
  group: THREE.Group;
  body: THREE.Group;
  wheels: THREE.Object3D[];
  headlightMeshes: THREE.Mesh[];
  headlightBeam?: THREE.SpotLight;
}

export interface CharacterRig {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
}

export interface AnimalRig {
  group: THREE.Group;
  head: THREE.Group;
  legs: THREE.Mesh[];
  tail?: THREE.Mesh;
}

function addShadowDisc(parent: THREE.Object3D, tex: THREE.CanvasTexture, radiusX: number, radiusZ: number): void {
  const geo = new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const disc = new THREE.Mesh(geo, mat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.03;
  parent.add(disc);
}

/** Build authentic composite 5-12 part vehicles grounded at y = 0 */
export function buildVehicleModel(spec: VehicleSpec, shadowTex: THREE.CanvasTexture): VehicleRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.color),
    roughness: spec.category === 'tractor' || spec.category === 'heavy' ? 0.52 : 0.24,
    metalness: spec.category === 'bike' || spec.category === 'sedan' || spec.category === 'mpv' ? 0.45 : 0.22,
    clearcoat: spec.category === 'tractor' ? 0.2 : 0.85,
    clearcoatRoughness: 0.16,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.accentColor),
    roughness: 0.75,
    metalness: 0.2,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd8dce0,
    roughness: 0.18,
    metalness: 0.92,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1c2c38,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.76,
    clearcoat: 1.0,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x1d1f21,
    roughness: 0.9,
    metalness: 0.02,
  });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: 0xffe099,
    emissiveIntensity: 0.35,
    roughness: 0.15,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0x9b1c1c,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.25,
    roughness: 0.25,
  });

  const wheels: THREE.Object3D[] = [];
  const headlightMeshes: THREE.Mesh[] = [];

  const makeWheel = (r: number, w: number, x: number, y: number, z: number): THREE.Group => {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 16), rubberMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wg.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.56, w + 0.02, 10), chromeMat);
    rim.rotation.z = Math.PI / 2;
    wg.add(rim);
    const hub = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, r * 0.8, r * 0.14), trimMat);
    wg.add(hub);
    wg.position.set(x, y, z);
    group.add(wg);
    wheels.push(wg);
    return wg;
  };

  if (spec.category === 'bicycle') {
    const r = spec.wheelRadius;
    makeWheel(r, 0.07, 0, r, 0.62);
    makeWheel(r, 0.07, 0, r, -0.58);
    // Diamond frame tubes
    const tubeGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.85, 8);
    const topBar = new THREE.Mesh(tubeGeo, paintMat);
    topBar.position.set(0, 0.86, 0.04);
    topBar.rotation.x = Math.PI / 2;
    body.add(topBar);
    const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.9, 8), paintMat);
    downTube.position.set(0, 0.62, 0.18);
    downTube.rotation.x = -0.82;
    body.add(downTube);
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.68, 8), chromeMat);
    fork.position.set(0, 0.66, 0.56);
    fork.rotation.x = 0.22;
    body.add(fork);
    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 8), chromeMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 1.02, 0.48);
    body.add(handlebar);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.26), trimMat);
    seat.position.set(0, 0.92, -0.22);
    body.add(seat);
    const carrier = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.42), chromeMat);
    carrier.position.set(0, 0.72, -0.58);
    body.add(carrier);
    addShadowDisc(group, shadowTex, 0.55, 1.1);
  } else if (spec.category === 'bike') {
    const r = spec.wheelRadius;
    makeWheel(r, 0.13, 0, r, 0.68);
    makeWheel(r, 0.15, 0, r, -0.66);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.95), trimMat);
    chassis.position.set(0, 0.52, -0.02);
    chassis.castShadow = true;
    body.add(chassis);

    const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.42), chromeMat);
    engineBlock.position.set(0, 0.42, 0.08);
    body.add(engineBlock);

    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.62), paintMat);
    tank.position.set(0, 0.82, 0.24);
    tank.castShadow = true;
    body.add(tank);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.72), trimMat);
    seat.position.set(0, 0.76, -0.35);
    body.add(seat);

    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.72, 8), chromeMat);
    fork.position.set(0.11, 0.68, 0.58);
    fork.rotation.x = 0.24;
    body.add(fork);
    const fork2 = fork.clone();
    fork2.position.x = -0.11;
    body.add(fork2);

    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.68, 8), chromeMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 1.05, 0.46);
    body.add(handlebar);

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.95, 10), chromeMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(0.22, 0.32, -0.36);
    body.add(exhaust);

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.14, 12), lampMat.clone());
    head.rotation.x = Math.PI / 2;
    head.position.set(0, 0.88, 0.64);
    body.add(head);
    headlightMeshes.push(head);

    addShadowDisc(group, shadowTex, 0.7, 1.3);
  } else if (spec.category === 'tractor') {
    const rRear = spec.wheelRadius;
    const rFront = rRear * 0.58;
    makeWheel(rRear, 0.42, 0.88, rRear, -0.82);
    makeWheel(rRear, 0.42, -0.88, rRear, -0.82);
    makeWheel(rFront, 0.24, 0.72, rFront, 1.05);
    makeWheel(rFront, 0.24, -0.72, rFront, 1.05);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.78, 1.95), paintMat);
    hood.position.set(0, 1.02, 0.46);
    hood.castShadow = true;
    body.add(hood);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.54, 0.08), chromeMat);
    grille.position.set(0, 0.98, 1.44);
    body.add(grille);

    const fenderGeo = new THREE.BoxGeometry(0.46, 0.16, 1.25);
    const fL = new THREE.Mesh(fenderGeo, paintMat);
    fL.position.set(0.86, 1.28, -0.8);
    body.add(fL);
    const fR = fL.clone();
    fR.position.x = -0.86;
    body.add(fR);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.52), trimMat);
    seat.position.set(0, 1.26, -0.82);
    body.add(seat);

    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 1.15, 10), trimMat);
    stack.position.set(0.36, 1.75, 0.9);
    stack.castShadow = true;
    body.add(stack);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 1.55), new THREE.MeshStandardMaterial({ color: 0x3b4856, roughness: 0.7 }));
    canopy.position.set(0, 2.24, -0.68);
    body.add(canopy);
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 6), trimMat);
    p1.position.set(0.7, 1.74, -1.25);
    body.add(p1);
    const p2 = p1.clone();
    p2.position.x = -0.7;
    body.add(p2);

    const lampL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 10), lampMat.clone());
    lampL.rotation.x = Math.PI / 2;
    lampL.position.set(0.58, 1.05, 1.28);
    body.add(lampL);
    const lampR = lampL.clone();
    lampR.position.x = -0.58;
    body.add(lampR);
    headlightMeshes.push(lampL, lampR);

    addShadowDisc(group, shadowTex, 1.4, 2.1);
  } else if (spec.category === 'heavy') {
    const r = spec.wheelRadius;
    const isBus = spec.id === 'bus';
    makeWheel(r, 0.34, spec.width * 0.48, r, spec.length * 0.31);
    makeWheel(r, 0.34, -spec.width * 0.48, r, spec.length * 0.31);
    makeWheel(r, 0.34, spec.width * 0.48, r, -spec.length * 0.28);
    makeWheel(r, 0.34, -spec.width * 0.48, r, -spec.length * 0.28);

    if (isBus) {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(spec.width, 2.2, spec.length), paintMat);
      hull.position.y = 1.66;
      hull.castShadow = true;
      hull.receiveShadow = true;
      body.add(hull);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(spec.width + 0.04, 0.44, spec.length + 0.03), trimMat);
      stripe.position.y = 1.15;
      body.add(stripe);

      const wind = new THREE.Mesh(new THREE.BoxGeometry(spec.width - 0.16, 0.85, 0.08), glassMat);
      wind.position.set(0, 2.12, spec.length * 0.5 + 0.02);
      body.add(wind);

      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(spec.width + 0.04, 0.72, spec.length - 1.2), glassMat);
      sideGlass.position.set(0, 2.08, -0.15);
      body.add(sideGlass);

      const rack = new THREE.Mesh(new THREE.BoxGeometry(spec.width - 0.28, 0.2, spec.length - 1.8), chromeMat);
      rack.position.set(0, 2.86, -0.4);
      body.add(rack);
    } else {
      // Indian Cargo Truck
      const cab = new THREE.Mesh(new THREE.BoxGeometry(spec.width - 0.1, 2.05, 2.2), paintMat);
      cab.position.set(0, 1.56, 2.25);
      cab.castShadow = true;
      body.add(cab);
      const wind = new THREE.Mesh(new THREE.BoxGeometry(spec.width - 0.32, 0.76, 0.08), glassMat);
      wind.position.set(0, 1.98, 3.36);
      body.add(wind);
      const cargo = new THREE.Mesh(
        new THREE.BoxGeometry(spec.width, 2.25, 4.9),
        new THREE.MeshStandardMaterial({ color: 0x3a5a40, roughness: 0.78 })
      );
      cargo.position.set(0, 1.85, -1.25);
      cargo.castShadow = true;
      body.add(cargo);
      const woodRim = new THREE.Mesh(new THREE.BoxGeometry(spec.width + 0.04, 0.28, 4.94), new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.6 }));
      woodRim.position.set(0, 2.85, -1.25);
      body.add(woodRim);
    }

    const lampL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), lampMat.clone());
    lampL.position.set(spec.width * 0.34, 0.92, spec.length * 0.5 + 0.03);
    body.add(lampL);
    const lampR = lampL.clone();
    lampR.position.x = -spec.width * 0.34;
    body.add(lampR);
    headlightMeshes.push(lampL, lampR);

    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.08), tailMat);
    tailL.position.set(spec.width * 0.36, 0.95, -spec.length * 0.5 - 0.02);
    body.add(tailL);
    const tailR = tailL.clone();
    tailR.position.x = -spec.width * 0.36;
    body.add(tailR);

    addShadowDisc(group, shadowTex, spec.width * 0.75, spec.length * 0.58);
  } else {
    // SUV (Thar, Scorpio), Sedan (Dzire), MPV (Ertiga)
    const r = spec.wheelRadius;
    const wheelbaseHalf = spec.length * 0.32;
    const trackHalf = spec.width * 0.45;
    makeWheel(r, 0.28, trackHalf, r, wheelbaseHalf);
    makeWheel(r, 0.28, -trackHalf, r, wheelbaseHalf);
    makeWheel(r, 0.28, trackHalf, r, -wheelbaseHalf);
    makeWheel(r, 0.28, -trackHalf, r, -wheelbaseHalf);

    const lowerH = spec.category === 'suv' ? 0.72 : 0.58;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(spec.width, lowerH, spec.length), paintMat);
    lower.position.y = r + lowerH * 0.45;
    lower.castShadow = true;
    lower.receiveShadow = true;
    body.add(lower);

    const bumperF = new THREE.Mesh(new THREE.BoxGeometry(spec.width + 0.06, 0.24, 0.32), trimMat);
    bumperF.position.set(0, r + 0.08, spec.length * 0.5 - 0.04);
    body.add(bumperF);
    const bumperR = bumperF.clone();
    bumperR.position.z = -spec.length * 0.5 + 0.04;
    body.add(bumperR);

    const isThar = spec.id === 'thar';
    const cabinLen = spec.category === 'sedan' ? spec.length * 0.52 : spec.length * 0.64;
    const cabinH = spec.category === 'sedan' ? 0.52 : 0.68;
    const cabinZ = isThar ? -0.35 : -0.22;
    const cabinMat = isThar ? trimMat : paintMat;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(spec.width - 0.14, cabinH, cabinLen), cabinMat);
    cabin.position.set(0, lower.position.y + lowerH * 0.5 + cabinH * 0.48, cabinZ);
    cabin.castShadow = true;
    body.add(cabin);

    const wind = new THREE.Mesh(new THREE.BoxGeometry(spec.width - 0.24, cabinH * 0.78, cabinLen - 0.22), glassMat);
    wind.position.set(0, cabin.position.y - 0.02, cabinZ + 0.02);
    body.add(wind);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.56, 0.28, 0.08), trimMat);
    grille.position.set(0, lower.position.y + 0.06, spec.length * 0.5 + 0.02);
    body.add(grille);

    if (spec.category === 'suv') {
      // Rear-mounted spare tire (iconic Thar & Scorpio silhouette!)
      const spare = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r * 0.88, 0.26, 14), rubberMat);
      spare.rotation.x = Math.PI / 2;
      spare.position.set(0, lower.position.y + 0.22, -spec.length * 0.5 - 0.12);
      spare.castShadow = true;
      body.add(spare);
      // Roof rails for Scorpio
      if (spec.id === 'scorpio') {
        const railGeo = new THREE.BoxGeometry(0.08, 0.08, cabinLen * 0.82);
        const rL = new THREE.Mesh(railGeo, chromeMat);
        rL.position.set(spec.width * 0.36, cabin.position.y + cabinH * 0.54, cabinZ);
        body.add(rL);
        const rR = rL.clone();
        rR.position.x = -spec.width * 0.36;
        body.add(rR);
      }
    }

    const lampShape = isThar ? new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12) : new THREE.BoxGeometry(0.32, 0.14, 0.08);
    const lampL = new THREE.Mesh(lampShape, lampMat.clone());
    if (isThar) lampL.rotation.x = Math.PI / 2;
    lampL.position.set(spec.width * 0.34, lower.position.y + 0.08, spec.length * 0.5 + 0.03);
    body.add(lampL);
    const lampR = lampL.clone();
    lampR.position.x = -spec.width * 0.34;
    body.add(lampR);
    headlightMeshes.push(lampL, lampR);

    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.07), tailMat);
    tailL.position.set(spec.width * 0.34, lower.position.y + 0.12, -spec.length * 0.5 - 0.02);
    body.add(tailL);
    const tailR = tailL.clone();
    tailR.position.x = -spec.width * 0.34;
    body.add(tailR);

    addShadowDisc(group, shadowTex, spec.width * 0.72, spec.length * 0.58);
  }

  return { group, body, wheels, headlightMeshes };
}

/** Build authentic Chhattisgarh buildings, huts, temple ruins, tea stalls, hand pump & festival stage */
export function buildBuildingModel(
  def: BuildingDef,
  tex: ProceduralTextureSet,
  houseTier: 1 | 2 | 3 = 1
): THREE.Group {
  const g = new THREE.Group();
  const s = def.scale ?? 1;

  const mudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.mudWallMap,
    bumpMap: tex.mudWallBump,
    bumpScale: 0.06,
    roughness: 0.9,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.khaprailRoofMap,
    bumpMap: tex.khaprailRoofBump,
    bumpScale: 0.12,
    roughness: 0.82,
  });
  const brickMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.sirpurBrickMap,
    bumpMap: tex.sirpurBrickBump,
    bumpScale: 0.12,
    roughness: 0.88,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.85 });
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x87402a, roughness: 0.92 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0xb9985a, roughness: 0.96 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x3b667c, roughness: 0.38, metalness: 0.72 });

  const effectiveKind =
    def.kind === 'player_house'
      ? houseTier === 1
        ? 'mud_house'
        : houseTier === 2
        ? 'brick_house'
        : 'villa'
      : def.kind;

  if (effectiveKind === 'mud_house' || effectiveKind === 'brick_house' || effectiveKind === 'villa') {
    const w = effectiveKind === 'villa' ? 9.2 : effectiveKind === 'brick_house' ? 7.6 : 6.4;
    const d = effectiveKind === 'villa' ? 7.4 : effectiveKind === 'brick_house' ? 6.0 : 5.0;
    const h = effectiveKind === 'villa' ? 4.4 : effectiveKind === 'brick_house' ? 3.5 : 2.9;

    // Raised foundation plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.42, d + 1.4), plinthMat);
    plinth.position.set(0, 0.21, 0.35);
    plinth.receiveShadow = true;
    g.add(plinth);

    const wallMat =
      effectiveKind === 'villa'
        ? new THREE.MeshStandardMaterial({ color: 0xddd0b8, roughness: 0.85 })
        : effectiveKind === 'brick_house'
        ? new THREE.MeshStandardMaterial({ color: 0xcab699, roughness: 0.88 })
        : new THREE.MeshStandardMaterial({
            color: 0xe6d8c3,
            map: tex.mudWallMap,
            bumpMap: tex.mudWallBump,
            bumpScale: 0.08,
            roughness: 0.94,
          });

    const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    walls.position.set(0, 0.42 + h / 2, -0.1);
    walls.castShadow = true;
    walls.receiveShadow = true;
    g.add(walls);

    // Front veranda (osari) wooden pillars
    const pillarGeo = new THREE.CylinderGeometry(0.11, 0.13, h - 0.1, 8);
    const pillarCount = effectiveKind === 'villa' ? 4 : 3;
    for (let i = 0; i < pillarCount; i++) {
      const px = -w * 0.4 + (i / (pillarCount - 1)) * (w * 0.8);
      const p = new THREE.Mesh(pillarGeo, woodMat);
      p.position.set(px, 0.42 + (h - 0.1) / 2, d * 0.5 + 0.78);
      p.castShadow = true;
      g.add(p);
    }

    // Wooden door with carved lintel beam & framed shutter windows
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 2.22, 0.14), woodMat);
    doorFrame.position.set(0, 0.42 + 1.1, d * 0.5 - 0.06);
    g.add(doorFrame);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.98, 0.18), new THREE.MeshStandardMaterial({ color: 0x3f2818, roughness: 0.88 }));
    door.position.set(0, 0.42 + 1.0, d * 0.5 - 0.05);
    g.add(door);

    const winFrameGeo = new THREE.BoxGeometry(1.14, 1.02, 0.14);
    const winGeo = new THREE.BoxGeometry(0.84, 0.74, 0.18);
    const winMat = new THREE.MeshStandardMaterial({ color: 0x1e2b33, emissive: 0x452d10, emissiveIntensity: 0.22, roughness: 0.35 });
    for (const sx of [-1, 1]) {
      const wf = new THREE.Mesh(winFrameGeo, woodMat);
      wf.position.set(sx * w * 0.28, 0.42 + 1.55, d * 0.5 - 0.06);
      g.add(wf);
      const wp = new THREE.Mesh(winGeo, winMat);
      wp.position.set(sx * w * 0.28, 0.42 + 1.55, d * 0.5 - 0.05);
      g.add(wp);
    }

    if (effectiveKind === 'villa') {
      // Second floor parapet & terrace room
      const upper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 2.6, d * 0.65), wallMat);
      upper.position.set(-w * 0.12, 0.42 + h + 1.3, -0.35);
      upper.castShadow = true;
      g.add(upper);
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.7, d + 1.5), plinthMat);
      parapet.position.set(0, 0.42 + h + 0.35, 0.25);
      g.add(parapet);
    } else {
      // Pitched khaprail terracotta clay roof
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 2.2, 4), roofMat);
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(1.06, 1, (d + 2.4) / (w + 1.4));
      roof.position.set(0, 0.42 + h + 0.92, 0.22);
      roof.castShadow = true;
      g.add(roof);
    }
    addShadowDisc(g, tex.contactShadowMap, w * 0.7, d * 0.75);
  } else if (effectiveKind === 'bastar_hut') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.75, 0.35, 10), plinthMat);
    base.position.y = 0.175;
    g.add(base);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.35, 2.25, 10), mudMat);
    wall.position.y = 1.45;
    wall.castShadow = true;
    g.add(wall);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.35, 2.1, 10), thatchMat);
    roof.position.y = 3.2;
    roof.castShadow = true;
    g.add(roof);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.55, 0.2), woodMat);
    door.position.set(0, 1.1, 2.25);
    g.add(door);
    // Carved Bastar bamboo fence poles
    for (let i = 0; i < 4; i++) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.4, 6), woodMat);
      pole.position.set((i - 1.5) * 0.95, 0.7, 2.95);
      g.add(pole);
    }
    addShadowDisc(g, tex.contactShadowMap, 3.6, 3.6);
  } else if (effectiveKind === 'sirpur_temple') {
    // Authentic reddish brick stepped shikhara inspired by Lakshman Temple, Sirpur
    const platform = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.35, 10.6), brickMat);
    platform.position.y = 0.675;
    platform.castShadow = true;
    platform.receiveShadow = true;
    g.add(platform);

    const sanctum = new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.4, 6.8), brickMat);
    sanctum.position.y = 1.35 + 2.2;
    sanctum.castShadow = true;
    g.add(sanctum);

    // Tapered carved brick shikhara tower tiers
    for (let i = 0; i < 5; i++) {
      const tw = 6.2 - i * 0.95;
      const th = 1.65 - i * 0.1;
      const tier = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), brickMat);
      tier.position.y = 5.75 + i * 1.45;
      tier.castShadow = true;
      g.add(tier);
    }
    const amalaka = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.85, 12), brickMat);
    amalaka.position.y = 12.6;
    g.add(amalaka);
    const kalash = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.15, 8), new THREE.MeshStandardMaterial({ color: 0xc9962b, metalness: 0.75, roughness: 0.25 }));
    kalash.position.y = 13.55;
    g.add(kalash);

    // Entrance gateway
    const gate = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.2, 2.2), brickMat);
    gate.position.set(0, 2.95, 4.1);
    gate.castShadow = true;
    g.add(gate);
    const doorway = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.35, 2.4), new THREE.MeshStandardMaterial({ color: 0x1b120e, roughness: 1 }));
    doorway.position.set(0, 2.52, 4.15);
    g.add(doorway);
    addShadowDisc(g, tex.contactShadowMap, 7.2, 7.2);
  } else if (effectiveKind === 'chai_stall' || effectiveKind === 'haat_stall') {
    const isChai = effectiveKind === 'chai_stall';
    const w = isChai ? 3.8 : 3.4;
    const d = isChai ? 2.6 : 2.2;
    const counter = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 0.95, 0.85), woodMat);
    counter.position.set(0, 0.475, 0.5);
    counter.castShadow = true;
    g.add(counter);

    const tarpColor = isChai ? 0x2663a6 : 0xc85527;
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.8, 0.12, d + 1.0),
      new THREE.MeshStandardMaterial({ color: tarpColor, roughness: 0.78 })
    );
    canopy.position.set(0, 2.55, 0.15);
    canopy.rotation.x = 0.12;
    canopy.castShadow = true;
    g.add(canopy);

    for (let sx of [-1, 1]) {
      for (let sz of [-1, 1]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), woodMat);
        pole.position.set(sx * (w * 0.46), 1.3, sz * (d * 0.42));
        g.add(pole);
      }
    }
    if (isChai) {
      // Brass tea kettle on stove
      const kettle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.22, 0.28, 10),
        new THREE.MeshStandardMaterial({ color: 0xc9a25e, metalness: 0.85, roughness: 0.22 })
      );
      kettle.position.set(0.6, 1.12, 0.5);
      g.add(kettle);
      // Warm hanging bulb
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffb703, emissiveIntensity: 1.5 })
      );
      bulb.position.set(0, 2.28, 0.5);
      g.add(bulb);
    } else {
      // Vegetable / grain baskets
      const colors = [0xd65a31, 0x4f772d, 0xe9c46a];
      colors.forEach((col, idx) => {
        const basket = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.24, 0.26, 8),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 })
        );
        basket.position.set((idx - 1) * 0.82, 1.08, 0.52);
        g.add(basket);
      });
    }
    addShadowDisc(g, tex.contactShadowMap, 2.5, 2.0);
  } else if (effectiveKind === 'hand_pump') {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.16, 10), new THREE.MeshStandardMaterial({ color: 0x9e9c96, roughness: 0.92 }));
    pad.position.y = 0.08;
    pad.receiveShadow = true;
    g.add(pad);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.15, 10), metalMat);
    body.position.y = 0.72;
    body.castShadow = true;
    g.add(body);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.42, 8), metalMat);
    spout.rotation.x = Math.PI / 2.2;
    spout.position.set(0, 0.85, 0.22);
    g.add(spout);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.85, 6), metalMat);
    handle.rotation.x = -0.65;
    handle.position.set(0, 1.22, -0.32);
    g.add(handle);
    // Terracotta clay water pot (matka) sitting beside pump
    const matka = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xa44a2a, roughness: 0.82 })
    );
    matka.position.set(0.42, 0.36, 0.3);
    matka.scale.set(1, 0.9, 1);
    g.add(matka);
  } else if (effectiveKind === 'petrol_pump') {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.24, 8.2), new THREE.MeshStandardMaterial({ color: 0x707275, roughness: 0.92 }));
    deck.position.y = 0.12;
    g.add(deck);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.65, 8.4), new THREE.MeshStandardMaterial({ color: 0xe76f24, roughness: 0.48 }));
    canopy.position.y = 4.6;
    canopy.castShadow = true;
    g.add(canopy);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.24, 8.5), new THREE.MeshStandardMaterial({ color: 0x1b4d8e, roughness: 0.42 }));
    trim.position.y = 4.95;
    g.add(trim);
    for (let px of [-4.2, 4.2]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.48, 4.5, 0.48), new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.45 }));
      col.position.set(px, 2.35, 0);
      col.castShadow = true;
      g.add(col);
    }
    for (let dx of [-1.8, 1.8]) {
      const disp = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.65, 0.55), new THREE.MeshStandardMaterial({ color: 0xd93829, roughness: 0.4 }));
      disp.position.set(dx, 0.95, 0);
      g.add(disp);
    }
  } else if (effectiveKind === 'mandi_shed') {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.35, 7.6), new THREE.MeshStandardMaterial({ color: 0x8f8c82, roughness: 0.94 }));
    floor.position.y = 0.175;
    g.add(floor);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.22, 8.6), new THREE.MeshStandardMaterial({ color: 0x475c6c, roughness: 0.6, metalness: 0.4 }));
    roof.position.y = 4.4;
    roof.castShadow = true;
    g.add(roof);
    for (let sx of [-4.8, 0, 4.8]) {
      for (let sz of [-3.0, 3.0]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.2, 8), metalMat);
        col.position.set(sx, 2.25, sz);
        g.add(col);
      }
    }
    // Stacked rice sacks (bori)
    const sackMat = new THREE.MeshStandardMaterial({ color: 0xc2aa7d, roughness: 0.95 });
    for (let i = 0; i < 6; i++) {
      const sack = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.48, 0.62), sackMat);
      sack.position.set(-2.5 + (i % 3) * 1.15, 0.58 + Math.floor(i / 3) * 0.46, -0.8);
      g.add(sack);
    }
  } else if (effectiveKind === 'village_arch') {
    // Simple authentic village entry gate with marigold arch
    for (let sx of [-4.4, 4.4]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.8, 0.65), mudMat);
      pillar.position.set(sx, 2.4, 0);
      pillar.castShadow = true;
      g.add(pillar);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.85, 0.72), new THREE.MeshStandardMaterial({ color: 0x9c4327, roughness: 0.75 }));
    beam.position.set(0, 4.75, 0);
    beam.castShadow = true;
    g.add(beam);
  } else if (effectiveKind === 'festival_stage') {
    // Sacred tribal Madai bamboo shrine & carved munda pillar
    const chab = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 0.45, 8), plinthMat);
    chab.position.y = 0.225;
    g.add(chab);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 3.6, 8), woodMat);
    pillar.position.y = 2.1;
    pillar.castShadow = true;
    g.add(pillar);
    const banner = new THREE.Mesh(
      new THREE.ConeGeometry(1.1, 1.4, 8),
      new THREE.MeshStandardMaterial({ color: 0xe76f24, roughness: 0.8 })
    );
    banner.position.y = 3.9;
    g.add(banner);
  }

  g.scale.setScalar(s);
  return g;
}

/** Articulated composite Indian villager / player character */
export function buildCharacterModel(
  shirtColor: string,
  accentColor: string,
  skinColor = '#8d5b3e',
  isPlayer = false
): CharacterRig {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.72 });
  const clothMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.85 });
  const lowerMat = new THREE.MeshStandardMaterial({ color: isPlayer ? '#2b3a4a' : accentColor, roughness: 0.88 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1b1715, roughness: 0.9 });

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.78, 0.19), lowerMat);
  leftLeg.position.set(-0.12, 0.39, 0);
  leftLeg.castShadow = true;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.78, 0.19), lowerMat);
  rightLeg.position.set(0.12, 0.39, 0);
  rightLeg.castShadow = true;
  group.add(rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.66, 0.25), clothMat);
  torso.position.set(0, 1.11, 0);
  torso.castShadow = true;
  group.add(torso);

  const gamcha = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.28), new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.8 }));
  gamcha.position.set(0, 1.38, 0);
  group.add(gamcha);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.56, 0.13), clothMat);
  leftArm.position.set(-0.31, 1.12, 0);
  leftArm.castShadow = true;
  group.add(leftArm);

  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.56, 0.13), clothMat);
  rightArm.position.set(0.31, 1.12, 0);
  rightArm.castShadow = true;
  group.add(rightArm);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), skinMat);
  head.position.set(0, 1.63, 0);
  head.castShadow = true;
  group.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.195, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.position.set(0, 1.66, -0.02);
  group.add(hair);

  return { group, leftLeg, rightLeg, leftArm, rightArm };
}

export function buildNpcModel(def: NpcDef, shadowTex: THREE.CanvasTexture): CharacterRig {
  const rig = buildCharacterModel(def.sareeOrShirt, def.accent, def.role === 'elder' ? '#7a4d33' : '#8d5b3e');
  if (def.role === 'child') rig.group.scale.setScalar(0.72);
  addShadowDisc(rig.group, shadowTex, 0.45, 0.45);
  return rig;
}

/** Composite animals: cow, buffalo, goat, chicken, dog */
export function buildAnimalModel(def: AnimalDef, shadowTex: THREE.CanvasTexture): AnimalRig {
  const g = new THREE.Group();
  const head = new THREE.Group();
  const legs: THREE.Mesh[] = [];

  const isCow = def.kind === 'cow';
  const isBuff = def.kind === 'buffalo';
  const isGoat = def.kind === 'goat';
  const isChicken = def.kind === 'chicken';

  const bodyCol = isCow ? 0xe6dfd3 : isBuff ? 0x262628 : isGoat ? 0x8d6e53 : isChicken ? 0xc26e32 : 0xb5864c;
  const mat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.92 });

  if (isChicken) {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), mat);
    body.position.y = 0.34;
    body.scale.set(0.85, 0.8, 1.2);
    g.add(body);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), mat);
    h.position.set(0, 0.56, 0.2);
    head.add(h);
    const comb = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.12), new THREE.MeshStandardMaterial({ color: 0xb82020 }));
    comb.position.set(0, 0.67, 0.2);
    head.add(comb);
    g.add(head);
    addShadowDisc(g, shadowTex, 0.25, 0.28);
    return { group: g, head, legs };
  }

  const sc = isCow || isBuff ? 1.0 : isGoat ? 0.58 : 0.46;
  const bw = 0.72 * sc;
  const bh = 0.76 * sc;
  const bl = 1.65 * sc;
  const legH = 0.78 * sc;

  const torso = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bl), mat);
  torso.position.y = legH + bh * 0.45;
  torso.castShadow = true;
  g.add(torso);

  const offsets = [
    [-bw * 0.36, bl * 0.36],
    [bw * 0.36, bl * 0.36],
    [-bw * 0.36, -bl * 0.36],
    [bw * 0.36, -bl * 0.36],
  ];
  offsets.forEach(([ox, oz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15 * sc, legH, 0.15 * sc), mat);
    leg.position.set(ox, legH * 0.5, oz);
    leg.castShadow = true;
    g.add(leg);
    legs.push(leg);
  });

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.42 * sc, 0.4 * sc, 0.58 * sc), mat);
  snout.position.set(0, legH + bh * 0.72, bl * 0.6);
  head.add(snout);
  if (isCow || isBuff) {
    const hornMat = new THREE.MeshStandardMaterial({ color: 0x3b352d, roughness: 0.7 });
    const hL = new THREE.Mesh(new THREE.ConeGeometry(0.05 * sc, 0.34 * sc, 6), hornMat);
    hL.rotation.z = 0.6;
    hL.position.set(0.24 * sc, legH + bh * 1.0, bl * 0.52);
    head.add(hL);
    const hR = hL.clone();
    hR.rotation.z = -0.6;
    hR.position.x = -0.24 * sc;
    head.add(hR);
  }
  g.add(head);

  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * sc, 0.02 * sc, 0.6 * sc, 5), mat);
  tail.position.set(0, legH + bh * 0.32, -bl * 0.54);
  tail.rotation.x = 0.35;
  g.add(tail);

  addShadowDisc(g, shadowTex, 0.85 * sc, 1.15 * sc);
  return { group: g, head, legs, tail };
}

/** Build a tall iconic sacred village Neem / Peepal tree on a raised masonry chabutra */
export function buildSacredBanyanTree(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.55, 0.62, 14),
    new THREE.MeshStandardMaterial({ color: 0xb09475, roughness: 0.92 })
  );
  base.position.y = 0.31;
  base.receiveShadow = true;
  base.castShadow = true;
  g.add(base);

  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(3.32, 3.32, 0.12, 14),
    new THREE.MeshStandardMaterial({ color: 0x8f452b, roughness: 0.9 })
  );
  rim.position.y = 0.62;
  g.add(rim);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4632, map: tex.barkMap, roughness: 0.96 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.88, 4.4, 10), trunkMat);
  trunk.position.y = 2.5;
  trunk.castShadow = true;
  g.add(trunk);

  // Aerial roots hanging down banyan style
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const root = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 3.8, 6), trunkMat);
    root.position.set(Math.cos(a) * 1.45, 2.4, Math.sin(a) * 1.45);
    root.rotation.z = Math.cos(a) * 0.18;
    root.rotation.x = -Math.sin(a) * 0.18;
    g.add(root);
  }

  const leafColors = [0x264b24, 0x2e5928, 0x38662e, 0x203f1e];
  const leafPositions: [number, number, number, number][] = [
    [0, 6.2, 0, 2.7],
    [-2.2, 5.2, 1.1, 2.1],
    [2.3, 5.4, -0.8, 2.2],
    [0.7, 5.1, 2.1, 1.9],
    [-1.3, 5.3, -1.9, 2.0],
    [1.6, 6.0, 1.3, 1.8],
    [-1.8, 6.1, -0.5, 1.9],
    [0.1, 6.9, -0.4, 1.7],
  ];
  leafPositions.forEach(([x, y, z, r], i) => {
    const mat = new THREE.MeshStandardMaterial({ color: leafColors[i % leafColors.length], roughness: 0.9 });
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
    crown.position.set(x, y, z);
    crown.scale.set(1.18, 0.68, 1.1);
    crown.castShadow = true;
    g.add(crown);
  });

  addShadowDisc(g, tex.contactShadowMap, 5.8, 5.8);
  return g;
}
