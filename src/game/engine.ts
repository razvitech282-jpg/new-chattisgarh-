import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { VillageAudioEngine } from './audio';
import {
  type AnimalRig,
  type CharacterRig,
  type VehicleRig,
  buildAnimalModel,
  buildBuildingModel,
  buildCharacterModel,
  buildNpcModel,
  buildSacredBanyanTree,
  buildVehicleModel,
} from './models';
import {
  advanceFarmPlots,
  applyMissionEvent,
  canPurchaseVehicle,
  canUpgradeHouse,
  clamp,
  clampToWorld,
  computeGearLabel,
  createDefaultSave,
  interactWithFarmPlot,
  isPositionSwimming,
  rollCatchFish,
  sanitizeSaveData,
  sellRiceAtMandi,
  stepVehiclePhysics,
} from './rules';
import { type ProceduralTextureSet, createProceduralTextures } from './textures';
import type {
  CameraMode,
  FarmPlotState,
  GameScreenState,
  HudSnapshot,
  InteractPrompt,
  InventoryState,
  MissionProgress,
  RegionId,
  SaveData,
  SeasonMode,
  VehicleState,
  VehicleTypeId,
  WeatherMode,
} from './types';
import {
  ANIMALS,
  BUILDINGS,
  FARM_PLOT_COORDS,
  INITIAL_VEHICLES,
  MISSIONS,
  NPCS,
  PONDS,
  REGION_MAP,
  REGIONS,
  ROAD_SEGMENTS,
  SHOP_ITEMS,
  VEHICLE_SPECS,
  WATER_LEVEL,
  WORLD_TERRAIN_SIZE,
  getPondDepth,
  getRegionAt,
  getRoadFactor,
  groundHeightAt,
  isNearWater,
} from './worldData';

const STORAGE_KEY = 'chhattisgarh_village_save_v1';

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

interface LiveNpc {
  def: (typeof NPCS)[number];
  rig: CharacterRig;
  x: number;
  z: number;
  yaw: number;
  targetX: number;
  targetZ: number;
  waitTimer: number;
  walkPhase: number;
}

interface LiveAnimal {
  def: (typeof ANIMALS)[number];
  rig: AnimalRig;
  x: number;
  z: number;
  yaw: number;
  targetX: number;
  targetZ: number;
  waitTimer: number;
  walkPhase: number;
}

interface LiveVehicle {
  state: VehicleState;
  rig: VehicleRig;
}

function detectSoftwareGl(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export class ChhattisgarhEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: ProceduralTextureSet;
  private audio = new VillageAudioEngine();
  private isSoftwareGl = false;

  // Lighting & Atmosphere
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private skyMat!: THREE.ShaderMaterial;
  private fog!: THREE.FogExp2;
  private sunDisc!: THREE.Mesh;
  private waterfallMeshes: THREE.Mesh[] = [];
  private mistPoints!: THREE.Points;
  private rainLines!: THREE.LineSegments;
  private waterMeshes: THREE.Mesh[] = [];
  private lanternLights: THREE.PointLight[] = [];
  private festivalGroup = new THREE.Group();
  private birdMeshes: THREE.Group[] = [];
  private starsPoints!: THREE.Points;
  private playerHouseGroup: THREE.Group | null = null;

  // Entities
  private playerRig!: CharacterRig;
  private npcs: LiveNpc[] = [];
  private animals: LiveAnimal[] = [];
  private vehicles: LiveVehicle[] = [];
  private farmPlots: { state: FarmPlotState; group: THREE.Group; cropMesh: THREE.Mesh; soilMesh: THREE.Mesh }[] = [];

  // Input
  private keys = new Set<string>();
  private justPressed = new Set<string>();
  private camOrbitYaw = 0;
  private camOrbitPitch = 0.28;
  private pointerDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Simulation State
  private screen: GameScreenState = 'title';
  private save: SaveData;
  private health = 100;
  private stamina = 100;
  private weather: WeatherMode = 'clear';
  private season: SeasonMode = 'monsoon';
  private cameraMode: CameraMode = 'third';
  private activeVehicleId: string | null = null;
  private playerX = 3.2;
  private playerY = 0;
  private playerZ = 7.4;
  private playerVy = 0;
  private playerYaw = Math.PI * 0.78;
  private walkPhase = 0;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private isGrounded = true;
  private isSwimming = false;
  private currentInteract: InteractPrompt | null = null;
  private activeDialogue: HudSnapshot['dialogue'] = null;
  private toastMsg: string | null = null;
  private toastTimer = 0;
  private lightningTimer = 7;
  private lightningFlash = 0;
  private hitstopTimer = 0;
  private trauma = 0;

  // Loop
  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private hudAccum = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver | null = null;

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void, autostart: boolean) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.save = this.loadSave();
    this.screen = autostart ? 'playing' : 'title';
    document.body.dataset.state = this.screen;

    this.initScene();
    this.buildWorld();
    this.bindEvents();
    this.emitHud();
    this.lastTime = performance.now();
    this.scheduleNextFrame();
  }

  public setMinimapCanvas(canvas: HTMLCanvasElement | null): void {
    this.minimapCanvas = canvas;
  }

  private loadSave(): SaveData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return sanitizeSaveData(JSON.parse(raw));
    } catch {
      // ignore storage errors
    }
    return createDefaultSave();
  }

  private persistSave(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.save));
    } catch {
      // ignore quota errors
    }
  }

  private initScene(): void {
    this.isSoftwareGl = detectSoftwareGl();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight);
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(0xd9ccb2, 0.0052);
    this.scene.fog = this.fog;

    const aspect = (this.container.clientWidth || window.innerWidth) / Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(58, aspect, 0.25, 480);
    this.camera.position.set(16, 12, 26);

    // Mandatory studio environment map for crisp vehicle & metal PBR reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.textures = createProceduralTextures(this.renderer);

    // Balanced warm/cool outdoor daylight rig (1 shadow caster!)
    this.hemiLight = new THREE.HemisphereLight(0xaad4f5, 0x6b5638, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe0ad, 2.1);
    this.sunLight.position.set(45, 58, 35);
    this.sunLight.castShadow = !this.isSoftwareGl;
    if (!this.isSoftwareGl) {
      this.sunLight.shadow.mapSize.set(1024, 1024);
      const d = 52;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.camera.near = 5;
      this.sunLight.shadow.camera.far = 160;
      this.sunLight.shadow.bias = -0.0006;
      this.sunLight.shadow.normalBias = 0.03;
    }
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Gradient sky dome
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(0x3a72a8) },
        uMid: { value: new THREE.Color(0x9ac1d6) },
        uHorizon: { value: new THREE.Color(0xe8cfa6) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
          col = mix(col, uTop, smoothstep(0.25, 0.85, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(280, 20, 14), this.skyMat);
    this.scene.add(skyDome);

    // Sun visual disc
    this.sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(8, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xffefc2 })
    );
    this.scene.add(this.sunDisc);

    // Night stars
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(260 * 3);
    for (let i = 0; i < 260; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(0.15 + Math.random() * 0.85);
      const r = 240;
      starPos[i * 3] = Math.sin(ph) * Math.cos(th) * r;
      starPos[i * 3 + 1] = Math.cos(ph) * r;
      starPos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * r;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starsPoints = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, transparent: true, opacity: 0 })
    );
    this.scene.add(this.starsPoints);

    // Pre-warm shaders on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private buildWorld(): void {
    this.buildTerrain();
    this.buildRoads();
    this.buildWaterAndWaterfalls();
    this.buildBuildings();
    this.buildForestAndVegetation();
    this.buildFarmPlots();
    this.buildFestivalProps();
    this.buildActors();
    this.buildVehicles();
    this.buildBirds();
    this.buildWeatherParticles();

    this.playerY = groundHeightAt(this.playerX, this.playerZ);
    this.playerRig = buildCharacterModel('#ede5d5', '#b85328', '#8d5b3e', true);
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.scene.add(this.playerRig.group);
  }

  private buildTerrain(): void {
    const segs = 112;
    const geo = new THREE.PlaneGeometry(WORLD_TERRAIN_SIZE, WORLD_TERRAIN_SIZE, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cGrass = new THREE.Color(0x4e6b35);
    const cPaddy = new THREE.Color(0x5c8030);
    const cLaterite = new THREE.Color(0x8e5d3e);
    const cHill = new THREE.Color(0x3f5732);
    const cRock = new THREE.Color(0x595149);
    const cSand = new THREE.Color(0x9a8460);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = groundHeightAt(x, z);
      pos.setY(i, h);

      const road = getRoadFactor(x, z);
      const pond = getPondDepth(x, z);

      if (pond > 0.1 || h < WATER_LEVEL + 0.15) {
        _color.copy(cSand);
      } else if (road.factor > 0.25) {
        _color.copy(road.paved ? new THREE.Color(0x434648) : cLaterite);
      } else if (h > 6.5) {
        _color.copy(x < -90 ? cRock : cHill);
      } else if (Math.hypot(x + 16, z - 24) < 18) {
        _color.copy(cPaddy);
      } else {
        const n = 0.5 + 0.5 * Math.sin(x * 0.08 + z * 0.06);
        _color.copy(cGrass).lerp(cLaterite, n * 0.24);
      }
      colors[i * 3] = _color.r;
      colors[i * 3 + 1] = _color.g;
      colors[i * 3 + 2] = _color.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.textures.terrainMap,
      roughness: 0.96,
      metalness: 0.01,
    });
    const terrain = new THREE.Mesh(geo, mat);
    terrain.receiveShadow = true;
    this.scene.add(terrain);
  }

  private buildRoads(): void {
    const asphaltMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.asphaltMap,
      roughness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const dirtMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.dirtRoadMap,
      roughness: 0.96,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xe6e1d3, polygonOffset: true, polygonOffsetFactor: -2 });

    ROAD_SEGMENTS.forEach((seg) => {
      const [ax, az] = seg.a;
      const [bx, bz] = seg.b;
      const len = Math.hypot(bx - ax, bz - az);
      const steps = Math.max(4, Math.ceil(len / 4));
      const yaw = Math.atan2(bx - ax, bz - az);

      for (let i = 0; i < steps; i++) {
        const t0 = i / steps;
        const t1 = (i + 1) / steps;
        const mx = ax + (bx - ax) * ((t0 + t1) * 0.5);
        const mz = az + (bz - az) * ((t0 + t1) * 0.5);
        const segLen = len / steps + 0.5;
        const x0 = ax + (bx - ax) * t0;
        const z0 = az + (bz - az) * t0;
        const x1 = ax + (bx - ax) * t1;
        const z1 = az + (bz - az) * t1;
        const h0 = groundHeightAt(x0, z0);
        const h1 = groundHeightAt(x1, z1);
        const my = (h0 + h1) * 0.5 + 0.08;
        const slope = Math.atan2(h1 - h0, len / steps);

        const strip = new THREE.Mesh(
          new THREE.PlaneGeometry(seg.width, segLen),
          seg.paved ? asphaltMat : dirtMat
        );
        strip.rotation.order = 'YXZ';
        strip.rotation.y = yaw;
        strip.rotation.x = -Math.PI / 2 - slope;
        strip.position.set(mx, my, mz);
        strip.receiveShadow = true;
        this.scene.add(strip);

        if (seg.paved && i % 2 === 0) {
          const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.18, segLen * 0.52), dashMat);
          dash.rotation.order = 'YXZ';
          dash.rotation.y = yaw;
          dash.rotation.x = -Math.PI / 2 - slope;
          dash.position.set(mx, my + 0.025, mz);
          this.scene.add(dash);
        }
      }

      // Soft rounded dirt shoulder caps at segment endpoints so roads never terminate sharply
      for (const [ex, ez] of [seg.a, seg.b]) {
        const cap = new THREE.Mesh(
          new THREE.CircleGeometry(seg.width * 0.52, 14),
          seg.paved ? asphaltMat : dirtMat
        );
        cap.rotation.x = -Math.PI / 2;
        cap.position.set(ex, groundHeightAt(ex, ez) + 0.075, ez);
        cap.receiveShadow = true;
        this.scene.add(cap);
      }
    });

    // Warm compacted village courtyard plaza under the central banyan tree & chai stall
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(15.5, 24), dirtMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(1.5, groundHeightAt(1.5, 0) + 0.06, 0.5);
    plaza.receiveShadow = true;
    this.scene.add(plaza);
  }

  private buildWaterAndWaterfalls(): void {
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x266d7e,
      roughness: 0.14,
      metalness: 0.28,
      transparent: true,
      opacity: 0.84,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    });

    PONDS.forEach((p) => {
      const geo = new THREE.CircleGeometry(1, 28);
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, waterMat);
      mesh.scale.set(p.rx + 1.2, 1, p.rz + 1.2);
      mesh.position.set(p.x, WATER_LEVEL, p.z);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.waterMeshes.push(mesh);
    });

    // Chitrakote Horseshoe Waterfall curtain (wide dramatic rock ledge cascade)
    const wfMat = new THREE.MeshBasicMaterial({
      map: this.textures.waterfallMap,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
    });
    const cliffRockMat = new THREE.MeshStandardMaterial({ color: 0x4b423b, roughness: 0.92 });

    // Basalt horseshoe ledge boulders behind Chitrakote
    for (let i = -5; i <= 5; i++) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(4.5 + Math.abs(i % 2) * 1.6, 1), cliffRockMat);
      const ang = (i / 6) * 0.65;
      rock.position.set(-96 - Math.cos(ang) * 4, 4.5 + (i % 2) * 1.2, -16 + i * 3.8);
      rock.scale.set(1.2, 2.2, 1.4);
      rock.castShadow = true;
      this.scene.add(rock);
    }
    const chitrakoteSheet = new THREE.Mesh(new THREE.PlaneGeometry(34, 12.2), wfMat);
    chitrakoteSheet.position.set(-92.5, 5.4, -16);
    chitrakoteSheet.rotation.y = Math.PI / 2;
    this.scene.add(chitrakoteSheet);
    this.waterfallMeshes.push(chitrakoteSheet);

    // Tirathgarh stepped jungle waterfall
    const tir1 = new THREE.Mesh(new THREE.PlaneGeometry(14, 6.2), wfMat);
    tir1.position.set(-73, 5.6, 74);
    tir1.rotation.y = Math.PI * 0.25;
    this.scene.add(tir1);
    const tir2 = new THREE.Mesh(new THREE.PlaneGeometry(16, 4.5), wfMat);
    tir2.position.set(-70, 2.1, 71);
    tir2.rotation.y = Math.PI * 0.25;
    this.scene.add(tir2);
    this.waterfallMeshes.push(tir1, tir2);

    // Rising mist particle cloud around Chitrakote & Tirathgarh
    const mistCount = 140;
    const mistPos = new Float32Array(mistCount * 3);
    for (let i = 0; i < mistCount; i++) {
      const isTir = i > 95;
      if (isTir) {
        mistPos[i * 3] = -70 + (Math.random() - 0.5) * 16;
        mistPos[i * 3 + 1] = WATER_LEVEL + Math.random() * 5;
        mistPos[i * 3 + 2] = 70 + (Math.random() - 0.5) * 14;
      } else {
        mistPos[i * 3] = -89 + Math.random() * 9;
        mistPos[i * 3 + 1] = WATER_LEVEL + Math.random() * 8;
        mistPos[i * 3 + 2] = -16 + (Math.random() - 0.5) * 32;
      }
    }
    const mistGeo = new THREE.BufferGeometry();
    mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
    this.mistPoints = new THREE.Points(
      mistGeo,
      new THREE.PointsMaterial({ color: 0xeaf6fb, size: 2.2, transparent: true, opacity: 0.42, depthWrite: false })
    );
    this.scene.add(this.mistPoints);
  }

  private buildBuildings(): void {
    BUILDINGS.forEach((def) => {
      const mesh = buildBuildingModel(def, this.textures, def.kind === 'player_house' ? this.save.houseTier : 1);
      const y = groundHeightAt(def.x, def.z);
      mesh.position.set(def.x, y - 0.08, def.z);
      mesh.rotation.y = def.yaw;
      this.scene.add(mesh);
      if (def.kind === 'player_house') {
        this.playerHouseGroup = mesh;
      }
      // Subtle evening warm lantern point lights (capped at 3 for software WebGL performance)
      if (def.id === 'chai_tapri' || def.id === 'player_home' || def.id === 'madai_stage') {
        const pl = new THREE.PointLight(0xffb55a, 0.2, 22, 1.8);
        pl.position.set(def.x, y + 3.2, def.z);
        this.scene.add(pl);
        this.lanternLights.push(pl);
      }
    });

    // Sacred Village Banyan/Neem Tree centerpiece on the courtyard
    const sacred = buildSacredBanyanTree(this.textures);
    sacred.position.set(-1.5, groundHeightAt(-1.5, -1.5), -1.5);
    this.scene.add(sacred);

    // Village Cricket Wickets for children playing
    const stumpMat = new THREE.MeshStandardMaterial({ color: 0xc9b385, roughness: 0.85 });
    for (let i = -1; i <= 1; i++) {
      const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 6), stumpMat);
      stump.position.set(i * 0.14, groundHeightAt(0, 14) + 0.42, 14);
      this.scene.add(stump);
    }
  }

  private buildForestAndVegetation(): void {
    // Instanced Sal & Teak forest trees + Bamboo groves across Bastar, Kanger, Chitrakote, Ambagarh
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.36, 4.8, 7);
    trunkGeo.translate(0, 2.4, 0);
    const canopyGeo = new THREE.DodecahedronGeometry(2.15, 0);
    canopyGeo.translate(0, 5.4, 0);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x564130, map: this.textures.barkMap, roughness: 0.96 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });

    const treeCoords: { x: number; z: number; s: number; bamboo: boolean }[] = [];
    let seed = 42;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 420; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = 26 + rand() * 116;
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist;

      // Avoid placing trees on roads, ponds, buildings, farm plots, or central spawn
      if (getRoadFactor(x, z).factor > 0.18) continue;
      if (isNearWater(x, z, 2.5)) continue;
      if (Math.hypot(x + 16, z - 24) < 15) continue;
      if (Math.hypot(x - 0, z - 0) < 22) continue;
      let blocked = false;
      for (const b of BUILDINGS) {
        if (Math.hypot(x - b.x, z - b.z) < b.collisionRadius + 4.5) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      const bamboo = z > 34 && x < 20 && rand() > 0.52;
      treeCoords.push({ x, z, s: 0.82 + rand() * 0.58, bamboo });
    }

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCoords.length);
    trunks.castShadow = !this.isSoftwareGl;
    canopies.castShadow = !this.isSoftwareGl;

    const palette = [new THREE.Color(0x2d5428), new THREE.Color(0x3a6a31), new THREE.Color(0x4c7330), new THREE.Color(0x335d3b)];

    treeCoords.forEach((tc, idx) => {
      const y = groundHeightAt(tc.x, tc.z);
      _dummy.position.set(tc.x, y - 0.15, tc.z);
      _dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      _dummy.scale.set(tc.bamboo ? 0.55 : tc.s, tc.bamboo ? tc.s * 1.4 : tc.s, tc.bamboo ? 0.55 : tc.s);
      _dummy.updateMatrix();
      trunks.setMatrixAt(idx, _dummy.matrix);
      canopies.setMatrixAt(idx, _dummy.matrix);
      canopies.setColorAt(idx, palette[idx % palette.length]);
    });

    trunks.computeBoundingSphere();
    canopies.computeBoundingSphere();
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
    this.scene.add(trunks);
    this.scene.add(canopies);

    // Scatter natural boulders near cliffs & hills
    const rockGeo = new THREE.DodecahedronGeometry(1.1, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x625a52, roughness: 0.94 });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 70);
    for (let i = 0; i < 70; i++) {
      const a = rand() * Math.PI * 2;
      const d = 32 + rand() * 98;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      const y = groundHeightAt(x, z);
      _dummy.position.set(x, y + 0.15, z);
      _dummy.rotation.set(rand(), rand(), rand());
      _dummy.scale.set(0.8 + rand() * 1.8, 0.55 + rand() * 0.9, 0.8 + rand() * 1.6);
      _dummy.updateMatrix();
      rocks.setMatrixAt(i, _dummy.matrix);
    }
    rocks.computeBoundingSphere();
    this.scene.add(rocks);
  }

  private buildFarmPlots(): void {
    const soilMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.paddySoilMap,
      roughness: 0.96,
    });
    const bundMat = new THREE.MeshStandardMaterial({ color: 0x6d4c2f, roughness: 0.95 });

    FARM_PLOT_COORDS.forEach((coord, idx) => {
      const state: FarmPlotState = {
        id: coord.id,
        x: coord.x,
        z: coord.z,
        stage: idx === 0 ? 'ready' : idx === 1 ? 'growing' : 'empty',
        progress: idx === 0 ? 1 : idx === 1 ? 0.55 : 0,
        watered: idx < 2,
      };
      const group = new THREE.Group();
      const y = groundHeightAt(coord.x, coord.z);
      group.position.set(coord.x, y + 0.04, coord.z);

      const soilMesh = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.16, 5.6), soilMat);
      soilMesh.receiveShadow = true;
      group.add(soilMesh);

      // Raised medh mud bund borders
      const edgeN = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.34, 0.42), bundMat);
      edgeN.position.set(0, 0.12, 2.85);
      group.add(edgeN);
      const edgeS = edgeN.clone();
      edgeS.position.z = -2.85;
      group.add(edgeS);

      const cropMat = new THREE.MeshStandardMaterial({ color: 0x4f772d, roughness: 0.88 });
      const cropMesh = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.85, 4.9), cropMat);
      cropMesh.position.y = 0.5;
      group.add(cropMesh);

      this.syncFarmPlotMesh(state, cropMesh);
      this.scene.add(group);
      this.farmPlots.push({ state, group, cropMesh, soilMesh });
    });
  }

  private syncFarmPlotMesh(state: FarmPlotState, cropMesh: THREE.Mesh): void {
    const mat = cropMesh.material as THREE.MeshStandardMaterial;
    if (state.stage === 'empty') {
      cropMesh.visible = false;
    } else if (state.stage === 'sown') {
      cropMesh.visible = true;
      cropMesh.scale.set(0.9, 0.22, 0.9);
      cropMesh.position.y = 0.18;
      mat.color.setHex(0x6e9e3d);
    } else if (state.stage === 'growing') {
      cropMesh.visible = true;
      cropMesh.scale.set(0.96, 0.55 + state.progress * 0.4, 0.96);
      cropMesh.position.y = 0.32 + state.progress * 0.18;
      mat.color.setHex(0x4c822b);
    } else {
      // Golden ripe Dhan rice ready for harvest!
      cropMesh.visible = true;
      cropMesh.scale.set(1.0, 1.05, 1.0);
      cropMesh.position.y = 0.56;
      mat.color.setHex(0xc9a338);
    }
  }

  private buildFestivalProps(): void {
    this.festivalGroup.visible = this.save.festivalActive;
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffc857 });
    const orangeMat = new THREE.MeshBasicMaterial({ color: 0xe76f24 });
    // String of warm marigold & diya festival lights around Rajnandgaon courtyard & Bastar Madai stage
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const d = 11.5;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), i % 2 === 0 ? bulbMat : orangeMat);
      orb.position.set(x, groundHeightAt(x, z) + 3.2 + Math.sin(i * 1.3) * 0.25, z);
      this.festivalGroup.add(orb);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const x = 6 + Math.cos(a) * 8.2;
      const z = 76 + Math.sin(a) * 8.2;
      const diya = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), bulbMat);
      diya.position.set(x, groundHeightAt(x, z) + 2.6, z);
      this.festivalGroup.add(diya);
    }
    this.scene.add(this.festivalGroup);
  }

  private buildActors(): void {
    NPCS.forEach((def) => {
      const rig = buildNpcModel(def, this.textures.contactShadowMap);
      rig.group.position.set(def.x, groundHeightAt(def.x, def.z), def.z);
      rig.group.rotation.y = def.yaw;
      this.scene.add(rig.group);
      this.npcs.push({
        def,
        rig,
        x: def.x,
        z: def.z,
        yaw: def.yaw,
        targetX: def.x,
        targetZ: def.z,
        waitTimer: 1 + Math.random() * 3,
        walkPhase: Math.random() * 6,
      });
    });

    ANIMALS.forEach((def) => {
      const rig = buildAnimalModel(def, this.textures.contactShadowMap);
      rig.group.position.set(def.x, groundHeightAt(def.x, def.z), def.z);
      rig.group.rotation.y = def.yaw;
      this.scene.add(rig.group);
      this.animals.push({
        def,
        rig,
        x: def.x,
        z: def.z,
        yaw: def.yaw,
        targetX: def.x,
        targetZ: def.z,
        waitTimer: 1.5 + Math.random() * 3.5,
        walkPhase: Math.random() * 6,
      });
    });
  }

  private buildVehicles(): void {
    INITIAL_VEHICLES.forEach((vp) => {
      const spec = VEHICLE_SPECS[vp.specId];
      const owned = vp.owned || this.save.ownedVehicles.includes(vp.specId);
      const rig = buildVehicleModel(spec, this.textures.contactShadowMap);
      const y = groundHeightAt(vp.x, vp.z);
      rig.group.position.set(vp.x, y, vp.z);
      rig.group.rotation.y = vp.yaw;
      this.scene.add(rig.group);
      this.vehicles.push({
        rig,
        state: {
          id: vp.id,
          specId: vp.specId,
          x: vp.x,
          y,
          z: vp.z,
          yaw: vp.yaw,
          speed: 0,
          steerAngle: 0,
          fuel: spec.fuelCapacity * 0.86,
          damage: 0,
          owned,
          headlightsOn: false,
          pitch: 0,
          roll: 0,
          wheelSpin: 0,
        },
      });
    });
  }

  private buildBirds(): void {
    const wingMat = new THREE.MeshBasicMaterial({ color: 0x22201d, side: THREE.DoubleSide });
    for (let i = 0; i < 10; i++) {
      const g = new THREE.Group();
      const lw = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.24), wingMat);
      lw.position.x = -0.45;
      lw.rotation.x = Math.PI / 2;
      const rw = lw.clone();
      rw.position.x = 0.45;
      g.add(lw, rw);
      g.position.set((Math.random() - 0.5) * 90, 22 + Math.random() * 14, (Math.random() - 0.5) * 90);
      this.scene.add(g);
      this.birdMeshes.push(g);
    }
  }

  private buildWeatherParticles(): void {
    const count = 520;
    const verts = new Float32Array(count * 6);
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 68;
      const y = Math.random() * 32;
      const z = (Math.random() - 0.5) * 68;
      verts[i * 6] = x;
      verts[i * 6 + 1] = y;
      verts[i * 6 + 2] = z;
      verts[i * 6 + 3] = x - 0.14;
      verts[i * 6 + 4] = y - 1.35;
      verts[i * 6 + 5] = z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    this.rainLines = new THREE.LineSegments(
      geo,
      new THREE.LineBasicMaterial({ color: 0xc8deec, transparent: true, opacity: 0.46 })
    );
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);
  }

  private bindEvents(): void {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && this.screen === 'title') {
        e.preventDefault();
        this.startGame();
        return;
      }
      if (e.code === 'Enter' && this.screen === 'title') {
        e.preventDefault();
        this.startGame();
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && this.screen === 'playing') {
        e.preventDefault();
      }
      if (!this.keys.has(e.code)) {
        this.justPressed.add(e.code);
      }
      this.keys.add(e.code);

      if (this.screen === 'playing') {
        if (e.code === 'KeyE') this.handleInteract();
        if (e.code === 'KeyF') this.handleToggleVehicle();
        if (e.code === 'KeyC') this.cycleCameraMode();
        if (e.code === 'KeyH') this.soundHorn();
        if (e.code === 'KeyL') this.toggleHeadlights();
        if (e.code === 'KeyM') this.toggleMute();
        if (e.code === 'Space') this.jumpBufferTimer = 0.12;
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (this.activeDialogue) {
          this.activeDialogue = null;
          this.emitHud();
        } else if (this.screen === 'playing') {
          this.setPaused(true);
        } else if (this.screen === 'paused') {
          this.setPaused(false);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      this.keys.delete(e.code);
      if (e.code === 'Space' && this.playerVy > 2.2) {
        this.playerVy *= 0.5;
      }
    };

    const onBlur = () => {
      this.keys.clear();
      this.pointerDragging = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (this.screen !== 'playing' || e.button !== 0) return;
      this.pointerDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!this.pointerDragging || this.screen !== 'playing') return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.camOrbitYaw -= dx * 0.0055;
      this.camOrbitPitch = clamp(this.camOrbitPitch + dy * 0.004, 0.08, 0.92);
    };

    const onPointerUp = () => {
      this.pointerDragging = false;
    };

    const onResize = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = Math.max(1, this.container.clientHeight || window.innerHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    this.renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', onResize);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(onResize);
      this.resizeObserver.observe(this.container);
    }

    this.cleanupListeners = () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      this.renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      this.resizeObserver?.disconnect();
    };
  }

  private cleanupListeners: () => void = () => {};

  // --- PUBLIC ACTIONS FOR UI ---

  public startGame(): void {
    this.audio.start();
    this.audio.resume();
    this.screen = 'playing';
    document.body.dataset.state = 'playing';
    this.keys.clear();
    this.camOrbitYaw = 0;
    this.camOrbitPitch = 0.28;
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    this.showToast('राम राम! Welcome to Rajnandgaon Village, Chhattisgarh');
    this.emitHud();
  }

  public setPaused(paused: boolean): void {
    this.screen = paused ? 'paused' : 'playing';
    document.body.dataset.state = this.screen;
    this.keys.clear();
    this.emitHud();
  }

  public returnToTitle(): void {
    this.screen = 'title';
    document.body.dataset.state = 'title';
    this.activeDialogue = null;
    this.emitHud();
  }

  public resetProgress(): void {
    this.save = createDefaultSave();
    this.persistSave();
    this.health = 100;
    this.stamina = 100;
    this.activeVehicleId = null;
    this.playerX = 0.5;
    this.playerZ = 6.2;
    this.playerY = groundHeightAt(this.playerX, this.playerZ);
    this.festivalGroup.visible = false;
    this.rebuildPlayerHouse();
    this.setPaused(false);
    this.showToast('Village life progress reset.');
  }

  public toggleMute(): void {
    this.audio.start();
    this.audio.setMuted(!this.audio.isMuted());
    this.emitHud();
  }

  public setWeather(w: WeatherMode): void {
    this.weather = w;
    if (w === 'thunderstorm') this.audio.playThunder();
    this.showToast(
      w === 'monsoon'
        ? 'Monsoon rain arrived (मानसून वर्षा)'
        : w === 'thunderstorm'
        ? 'Thunderstorm rolling in!'
        : w === 'fog'
        ? 'Foggy winter morning'
        : 'Clear sunny skies'
    );
    this.emitHud();
  }

  public setSeason(s: SeasonMode): void {
    this.season = s;
    this.emitHud();
  }

  public setTimeOfDay(hour: number): void {
    this.save.timeOfDay = ((hour % 24) + 24) % 24;
    this.emitHud();
  }

  public cycleCameraMode(): void {
    const modes: CameraMode[] = ['third', 'first', 'driving', 'cinematic'];
    const idx = (modes.indexOf(this.cameraMode) + 1) % modes.length;
    this.cameraMode = modes[idx];
    this.emitHud();
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    this.emitHud();
  }

  public teleportToRegion(id: RegionId): void {
    const r = REGION_MAP[id];
    if (!r) return;
    this.camOrbitYaw = 0;
    if (this.activeVehicleId) {
      const lv = this.vehicles.find((v) => v.state.id === this.activeVehicleId);
      if (lv) {
        lv.state.x = r.x;
        lv.state.z = r.z;
        lv.state.speed = 0;
        lv.state.yaw = r.spawnYaw;
        lv.state.y = Math.max(groundHeightAt(lv.state.x, lv.state.z), WATER_LEVEL);
      }
    } else {
      this.playerX = r.x;
      this.playerZ = r.z;
      this.playerY = Math.max(groundHeightAt(this.playerX, this.playerZ), WATER_LEVEL);
      this.playerYaw = r.spawnYaw;
    }
    this.recordRegionVisit(id);
    this.showToast(`Arrived at ${r.name} (${r.localName})`);
    this.emitHud();
  }

  public closeDialogue(): void {
    this.activeDialogue = null;
    this.emitHud();
  }

  public buyShopItem(itemId: string): void {
    const item = SHOP_ITEMS.find((s) => s.id === itemId);
    if (!item) return;
    if (this.save.money < item.price) {
      this.showToast(`Need ₹${item.price} for ${item.name}.`);
      return;
    }
    this.save.money -= item.price;
    if (item.effect === 'chai') {
      this.health = Math.min(100, this.health + 40);
      this.stamina = Math.min(100, this.stamina + 60);
      this.save.inventory.chaiCups += 1;
      this.showToast('Drank hot Masala Chai! (+40 HP, +60 Stamina)');
    } else if (item.effect === 'seeds') {
      this.save.inventory.seeds += 3;
      this.showToast('Bought 3 Dhan paddy seeds.');
    } else if (item.effect === 'timber') {
      this.save.inventory.timber += 1;
      this.showToast('Bought Sal timber bundle.');
    } else if (item.effect === 'refuel') {
      const target = this.getActiveOrNearestVehicle();
      if (target) {
        target.state.fuel = VEHICLE_SPECS[target.state.specId].fuelCapacity;
        this.showToast(`Refueled ${VEHICLE_SPECS[target.state.specId].name} to 100%!`);
      } else {
        this.showToast('Fuel voucher applied to your nearest vehicle.');
      }
    } else if (item.effect === 'repair') {
      const target = this.getActiveOrNearestVehicle();
      if (target) {
        target.state.damage = 0;
        this.showToast(`Repaired ${VEHICLE_SPECS[target.state.specId].name}!`);
      }
    } else if (item.effect === 'festival_kit') {
      this.save.festivalActive = true;
      this.festivalGroup.visible = true;
      this.save.timeOfDay = 19.3;
      this.triggerMission('festival');
      this.audio.playChime(true);
      this.showToast('मड़ई उत्सव शुरू! Madai Festival lights illuminated!');
    }
    this.audio.playChime(false);
    this.persistSave();
    this.emitHud();
  }

  public upgradeHouse(): void {
    const check = canUpgradeHouse(this.save.houseTier, this.save.money);
    if (!check.ok || !check.nextTier) {
      this.showToast(check.cost ? `Need ₹${check.cost} to upgrade your homestead.` : 'Your homestead is already Tier 3!');
      return;
    }
    this.save.money -= check.cost;
    this.save.houseTier = check.nextTier;
    this.rebuildPlayerHouse();
    this.audio.playChime(true);
    this.persistSave();
    this.showToast(`Upgraded homestead to ${check.name}!`);
    this.emitHud();
  }

  public buyOrSummonVehicle(specId: VehicleTypeId): void {
    const owned = this.save.ownedVehicles.includes(specId);
    if (!owned) {
      const check = canPurchaseVehicle(specId, this.save.money, this.save.ownedVehicles);
      if (!check.ok) {
        this.showToast(`Need ₹${check.cost} to buy ${VEHICLE_SPECS[specId].name}.`);
        return;
      }
      this.save.money -= check.cost;
      this.save.ownedVehicles.push(specId);
      const lv = this.vehicles.find((v) => v.state.specId === specId);
      if (lv) lv.state.owned = true;
      this.audio.playChime(true);
      this.showToast(`Purchased ${VEHICLE_SPECS[specId].name}!`);
    }
    // Summon near player cleanly
    const lv = this.vehicles.find((v) => v.state.specId === specId);
    if (lv) {
      lv.state.x = this.playerX + Math.sin(this.playerYaw + 0.8) * 4.5;
      lv.state.z = this.playerZ + Math.cos(this.playerYaw + 0.8) * 4.5;
      lv.state.y = Math.max(groundHeightAt(lv.state.x, lv.state.z), WATER_LEVEL);
      lv.state.speed = 0;
      lv.state.fuel = VEHICLE_SPECS[specId].fuelCapacity;
      this.activeVehicleId = lv.state.id;
      this.playerRig.group.visible = false;
      this.showToast(`Driving ${VEHICLE_SPECS[specId].name}`);
    }
    this.persistSave();
    this.emitHud();
  }

  public sellAllRice(): void {
    const sale = sellRiceAtMandi(this.save.inventory);
    if (sale.earned > 0) {
      this.save.money += sale.earned;
      this.triggerMission('sell_rice');
      this.audio.playChime(true);
      this.showToast(`Sold ${sale.sacksSold} rice sack(s) for ₹${sale.earned}!`);
      this.persistSave();
      this.emitHud();
    } else {
      this.showToast('Harvest Dhan paddy first to sell at Raipur Mandi.');
    }
  }

  public soundHorn(): void {
    if (!this.activeVehicleId) return;
    const lv = this.vehicles.find((v) => v.state.id === this.activeVehicleId);
    this.audio.playHorn(lv?.state.specId === 'bicycle');
  }

  public toggleHeadlights(): void {
    if (!this.activeVehicleId) return;
    const lv = this.vehicles.find((v) => v.state.id === this.activeVehicleId);
    if (!lv) return;
    lv.state.headlightsOn = !lv.state.headlightsOn;
    lv.rig.headlightMeshes.forEach((m) => {
      (m.material as THREE.MeshStandardMaterial).emissiveIntensity = lv.state.headlightsOn ? 2.4 : 0.35;
    });
    this.emitHud();
  }

  private rebuildPlayerHouse(): void {
    const def = BUILDINGS.find((b) => b.kind === 'player_house');
    if (!def) return;
    if (this.playerHouseGroup) {
      this.scene.remove(this.playerHouseGroup);
    }
    const next = buildBuildingModel(def, this.textures, this.save.houseTier);
    next.position.set(def.x, groundHeightAt(def.x, def.z) - 0.08, def.z);
    next.rotation.y = def.yaw;
    this.scene.add(next);
    this.playerHouseGroup = next;
  }

  private getActiveOrNearestVehicle(): LiveVehicle | null {
    if (this.activeVehicleId) {
      return this.vehicles.find((v) => v.state.id === this.activeVehicleId) ?? null;
    }
    let best: LiveVehicle | null = null;
    let bestD = 12;
    for (const lv of this.vehicles) {
      const d = Math.hypot(lv.state.x - this.playerX, lv.state.z - this.playerZ);
      if (d < bestD) {
        best = lv;
        bestD = d;
      }
    }
    return best;
  }

  private recordRegionVisit(id: RegionId): void {
    if (!this.save.visitedRegions.includes(id)) {
      this.save.visitedRegions.push(id);
    }
    this.triggerMission('visit', id);
  }

  private triggerMission(type: 'visit' | 'harvest' | 'fish' | 'sell_rice' | 'festival', region?: RegionId): void {
    const res = applyMissionEvent(this.save.missions, type, region);
    if (res.totalReward > 0) {
      this.save.money += res.totalReward;
      this.audio.playChime(true);
      this.showToast(`Mission Complete! Earned ₹${res.totalReward}`);
      this.persistSave();
    }
  }

  private showToast(msg: string): void {
    this.toastMsg = msg;
    this.toastTimer = 3.6;
  }

  private handleToggleVehicle(): void {
    if (this.activeVehicleId) {
      const lv = this.vehicles.find((v) => v.state.id === this.activeVehicleId);
      if (lv) {
        this.playerX = lv.state.x + Math.cos(lv.state.yaw) * (VEHICLE_SPECS[lv.state.specId].width * 0.8 + 0.9);
        this.playerZ = lv.state.z - Math.sin(lv.state.yaw) * (VEHICLE_SPECS[lv.state.specId].width * 0.8 + 0.9);
        this.playerY = Math.max(groundHeightAt(this.playerX, this.playerZ), WATER_LEVEL);
        lv.state.speed *= 0.2;
      }
      this.activeVehicleId = null;
      this.playerRig.group.visible = true;
      this.emitHud();
      return;
    }
    // Enter closest vehicle within 4.5m
    let best: LiveVehicle | null = null;
    let bestD = 4.6;
    for (const lv of this.vehicles) {
      const d = Math.hypot(lv.state.x - this.playerX, lv.state.z - this.playerZ);
      if (d < bestD) {
        best = lv;
        bestD = d;
      }
    }
    if (best) {
      if (!best.state.owned) {
        this.buyOrSummonVehicle(best.state.specId);
        return;
      }
      this.activeVehicleId = best.state.id;
      this.playerRig.group.visible = false;
      this.audio.start();
      this.audio.resume();
      this.showToast(`Entered ${VEHICLE_SPECS[best.state.specId].name} · [F] Exit · [H] Horn`);
      this.emitHud();
    }
  }

  private handleInteract(): void {
    const prompt = this.currentInteract;
    if (!prompt) return;

    if (prompt.kind === 'vehicle') {
      this.handleToggleVehicle();
    } else if (prompt.kind === 'npc') {
      const npc = this.npcs.find((n) => n.def.id === prompt.targetId);
      if (npc) {
        this.activeDialogue = {
          name: npc.def.name,
          role: npc.def.role,
          cg: npc.def.dialogueCg,
          hi: npc.def.dialogueHi,
          en: npc.def.dialogueEn,
        };
        this.emitHud();
      }
    } else if (prompt.kind === 'farm') {
      const fp = this.farmPlots.find((p) => p.state.id === prompt.targetId);
      if (fp) {
        const res = interactWithFarmPlot(fp.state, this.save.inventory);
        this.syncFarmPlotMesh(fp.state, fp.cropMesh);
        if (res.harvested) {
          this.triggerMission('harvest');
          this.audio.playChime(false);
        }
        this.showToast(res.message);
        this.persistSave();
        this.emitHud();
      }
    } else if (prompt.kind === 'fish') {
      const catchResult = rollCatchFish(Math.random());
      this.save.inventory.fish += 1;
      this.save.money += catchResult.value;
      this.stamina = Math.min(100, this.stamina + catchResult.stamina);
      this.audio.playSplash();
      this.triggerMission('fish');
      this.showToast(`Caught ${catchResult.name} (${catchResult.local})! +₹${catchResult.value}`);
      this.persistSave();
      this.emitHud();
    } else if (prompt.kind === 'chai') {
      this.buyShopItem('chai');
    } else if (prompt.kind === 'pump') {
      this.buyShopItem('refuel');
    } else if (prompt.kind === 'mandi') {
      this.sellAllRice();
    } else if (prompt.kind === 'house') {
      this.upgradeHouse();
    } else if (prompt.kind === 'festival') {
      this.buyShopItem('festival_kit');
    }
  }

  private computeInteractPrompt(): InteractPrompt | null {
    if (this.activeVehicleId) return null;

    // Nearby NPC
    for (const n of this.npcs) {
      if (Math.hypot(n.x - this.playerX, n.z - this.playerZ) < 3.6) {
        return { key: 'E', label: `Talk to ${n.def.name}`, sublabel: 'Hindi & Chhattisgarhi', kind: 'npc', targetId: n.def.id };
      }
    }
    // Nearby Vehicle
    for (const lv of this.vehicles) {
      const spec = VEHICLE_SPECS[lv.state.specId];
      if (Math.hypot(lv.state.x - this.playerX, lv.state.z - this.playerZ) < 4.2) {
        return {
          key: 'F',
          label: lv.state.owned ? `Drive ${spec.name}` : `Buy ${spec.name} (₹${spec.price})`,
          sublabel: spec.category.toUpperCase(),
          kind: 'vehicle',
          targetId: lv.state.id,
        };
      }
    }
    // Nearby Farm Plot
    for (const fp of this.farmPlots) {
      if (Math.hypot(fp.state.x - this.playerX, fp.state.z - this.playerZ) < 4.2) {
        const lbl =
          fp.state.stage === 'ready'
            ? 'Harvest Dhan Rice'
            : fp.state.stage === 'empty'
            ? 'Sow Paddy Seeds'
            : 'Check Rice Paddy';
        return { key: 'E', label: lbl, sublabel: fp.state.stage, kind: 'farm', targetId: fp.state.id };
      }
    }
    // Nearby Key Building Actions
    if (Math.hypot(this.playerX - 9, this.playerZ + 2) < 4.5) {
      return { key: 'E', label: 'Drink Masala Chai (₹20)', sublabel: '+40 HP · +60 Stamina', kind: 'chai', targetId: 'chai_tapri' };
    }
    if (Math.hypot(this.playerX - 74, this.playerZ + 50) < 7.5) {
      return { key: 'E', label: 'Sell Rice at Raipur Mandi', sublabel: `${this.save.inventory.riceSacks} sacks ready`, kind: 'mandi', targetId: 'mandi_1' };
    }
    if (Math.hypot(this.playerX - 56, this.playerZ + 66) < 7.5) {
      return { key: 'E', label: 'Refuel Vehicle (₹180)', sublabel: 'Highway Fuel Station', kind: 'pump', targetId: 'petrol_1' };
    }
    if (Math.hypot(this.playerX + 10, this.playerZ - 4) < 5.5) {
      const up = canUpgradeHouse(this.save.houseTier, this.save.money);
      if (up.nextTier) {
        return { key: 'E', label: `Upgrade House (₹${up.cost})`, sublabel: up.name, kind: 'house', targetId: 'player_home' };
      }
    }
    if (Math.hypot(this.playerX - 6, this.playerZ - 76) < 5.8 && !this.save.festivalActive) {
      return { key: 'E', label: 'Start Madai Festival (₹350)', sublabel: 'Light diyas & celebrate', kind: 'festival', targetId: 'madai_stage' };
    }
    // Near Water -> Fishing
    if (isNearWater(this.playerX, this.playerZ, 3.2)) {
      return { key: 'E', label: 'Catch Fish', sublabel: 'Rohu · Katla · Bam', kind: 'fish', targetId: 'water' };
    }
    return null;
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(() => this.tick(), 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.max(0, (now - this.lastTime) / 1000);
    this.lastTime = now;
    const dt = Math.min(rawDt, 0.05);
    this.elapsed += dt;

    if (this.screen !== 'paused') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        this.updateSimulation(dt);
      }
      this.updateEnvironment(dt);
      this.updateCamera(dt);
    }

    this.renderer.render(this.scene, this.camera);
    this.renderMinimap();

    this.justPressed.clear();
    this.hudAccum += dt;
    if (this.hudAccum >= 0.14) {
      this.hudAccum = 0;
      this.emitHud();
    }

    this.scheduleNextFrame();
  }

  private updateSimulation(dt: number): void {
    // Advance day clock gently (1 game hour ≈ 45 real seconds)
    if (this.screen === 'playing') {
      this.save.timeOfDay += dt * 0.022;
      if (this.save.timeOfDay >= 24) {
        this.save.timeOfDay -= 24;
        this.save.dayCount += 1;
      }
    }

    // Advance farming plots
    const raining = this.weather === 'monsoon' || this.weather === 'thunderstorm';
    advanceFarmPlots(
      this.farmPlots.map((f) => f.state),
      dt,
      raining
    );
    this.farmPlots.forEach((fp) => this.syncFarmPlotMesh(fp.state, fp.cropMesh));

    // Update toast
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastMsg = null;
    }

    // Decay camera trauma
    this.trauma = Math.max(0, this.trauma - dt * 1.8);

    // Update NPCs wandering smoothly
    this.npcs.forEach((n) => {
      n.waitTimer -= dt;
      const dx = n.targetX - n.x;
      const dz = n.targetZ - n.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.35) {
        const step = Math.min(dist, n.def.speed * dt);
        n.x += (dx / dist) * step;
        n.z += (dz / dist) * step;
        n.yaw = Math.atan2(dx, dz);
        n.walkPhase += step * 4.2;
        const swing = Math.sin(n.walkPhase) * 0.42;
        n.rig.leftLeg.rotation.x = swing;
        n.rig.rightLeg.rotation.x = -swing;
        n.rig.leftArm.rotation.x = -swing * 0.7;
        n.rig.rightArm.rotation.x = swing * 0.7;
      } else {
        n.rig.leftLeg.rotation.x *= 0.85;
        n.rig.rightLeg.rotation.x *= 0.85;
        n.rig.leftArm.rotation.x *= 0.85;
        n.rig.rightArm.rotation.x *= 0.85;
        if (n.waitTimer <= 0) {
          n.waitTimer = 2.5 + Math.random() * 4.0;
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * n.def.wanderRadius;
          n.targetX = n.def.x + Math.cos(a) * r;
          n.targetZ = n.def.z + Math.sin(a) * r;
        }
      }
      n.rig.group.position.set(n.x, groundHeightAt(n.x, n.z), n.z);
      n.rig.group.rotation.y = n.yaw;
    });

    // Update Animals
    this.animals.forEach((a) => {
      a.waitTimer -= dt;
      const dx = a.targetX - a.x;
      const dz = a.targetZ - a.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.35) {
        const speed = a.def.kind === 'dog' ? 1.5 : 0.72;
        const step = Math.min(dist, speed * dt);
        a.x += (dx / dist) * step;
        a.z += (dz / dist) * step;
        a.yaw = Math.atan2(dx, dz);
        a.walkPhase += step * 4.5;
        a.rig.legs.forEach((l, idx) => {
          l.rotation.x = Math.sin(a.walkPhase + (idx % 2) * Math.PI) * 0.3;
        });
      } else if (a.waitTimer <= 0) {
        a.waitTimer = 3.0 + Math.random() * 4.5;
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.random() * a.def.wanderRadius;
        a.targetX = a.def.x + Math.cos(ang) * rad;
        a.targetZ = a.def.z + Math.sin(ang) * rad;
      }
      a.rig.head.rotation.x = Math.sin(this.elapsed * 0.8 + a.def.x) * 0.08;
      if (a.rig.tail) a.rig.tail.rotation.z = Math.sin(this.elapsed * 3.5 + a.def.z) * 0.25;
      a.rig.group.position.set(a.x, groundHeightAt(a.x, a.z), a.z);
      a.rig.group.rotation.y = a.yaw;
    });

    // Player / Vehicle Physics
    if (this.screen === 'playing') {
      const fwd = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) - (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
      const side = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
      const run = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

      if (this.activeVehicleId) {
        const lv = this.vehicles.find((v) => v.state.id === this.activeVehicleId);
        if (lv) {
          const spec = VEHICLE_SPECS[lv.state.specId];
          const res = stepVehiclePhysics(lv.state, spec, fwd, side, this.keys.has('Space'), dt);
          if (res.collidedBoundary) {
            this.trauma = Math.min(0.6, this.trauma + 0.35);
            lv.state.damage = Math.min(100, lv.state.damage + 4);
          }
          if (res.outOfFuel && Math.random() < dt * 2) {
            this.showToast('Out of fuel! Refuel at the Highway Fuel Station.');
          }
          this.playerX = lv.state.x;
          this.playerY = lv.state.y;
          this.playerZ = lv.state.z;
          this.playerYaw = lv.state.yaw;
          this.isSwimming = false;
          this.recordRegionVisit(getRegionAt(lv.state.x, lv.state.z).id);
        }
      } else {
        // Walking / Running / Swimming / Jumping with coyote time & buffering
        const moveLen = Math.hypot(fwd, side);
        const speed = (this.isSwimming ? 4.2 : run && this.stamina > 8 ? 8.6 : 5.1);
        if (moveLen > 0.01) {
          const inputYaw = Math.atan2(side, -fwd) + this.camOrbitYaw + Math.PI;
          const vx = Math.sin(inputYaw) * speed;
          const vz = Math.cos(inputYaw) * speed;
          const next = clampToWorld(this.playerX + vx * dt, this.playerZ + vz * dt, 5);
          this.playerX = next.x;
          this.playerZ = next.z;
          this.playerYaw = inputYaw;
          this.walkPhase += speed * dt * 2.1;

          if (run && !this.isSwimming) this.stamina = Math.max(0, this.stamina - 14 * dt);
          else this.stamina = Math.min(100, this.stamina + 8 * dt);

          const swing = Math.sin(this.walkPhase) * (run ? 0.72 : 0.45);
          this.playerRig.leftLeg.rotation.x = swing;
          this.playerRig.rightLeg.rotation.x = -swing;
          this.playerRig.leftArm.rotation.x = -swing * 0.85;
          this.playerRig.rightArm.rotation.x = swing * 0.85;
        } else {
          this.stamina = Math.min(100, this.stamina + 14 * dt);
          this.playerRig.leftLeg.rotation.x *= 0.82;
          this.playerRig.rightLeg.rotation.x *= 0.82;
          this.playerRig.leftArm.rotation.x *= 0.82;
          this.playerRig.rightArm.rotation.x *= 0.82;
        }

        // Building collision resolution
        for (const b of BUILDINGS) {
          const dx = this.playerX - b.x;
          const dz = this.playerZ - b.z;
          const d = Math.hypot(dx, dz);
          const minD = b.collisionRadius + 0.55;
          if (d < minD && d > 0.001) {
            this.playerX = b.x + (dx / d) * minD;
            this.playerZ = b.z + (dz / d) * minD;
          }
        }

        const gh = groundHeightAt(this.playerX, this.playerZ);
        this.isSwimming = isPositionSwimming(this.playerX, this.playerZ);
        const floorY = this.isSwimming ? WATER_LEVEL - 0.82 : gh;

        if (this.isGrounded) this.coyoteTimer = 0.1;
        else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

        if (this.jumpBufferTimer > 0 && (this.coyoteTimer > 0 || this.isSwimming)) {
          this.playerVy = this.isSwimming ? 4.2 : 6.8;
          this.isGrounded = false;
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
        }

        if (!this.isGrounded || this.playerY > floorY) {
          this.playerVy -= 18 * dt;
          this.playerY += this.playerVy * dt;
        }
        if (this.playerY <= floorY) {
          this.playerY = floorY;
          this.playerVy = 0;
          this.isGrounded = true;
        }

        this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
        this.playerRig.group.rotation.y = this.playerYaw;
        this.recordRegionVisit(getRegionAt(this.playerX, this.playerZ).id);
      }

      this.currentInteract = this.computeInteractPrompt();
    }

    // Sync all vehicle rigs
    this.vehicles.forEach((lv) => {
      lv.rig.group.position.set(lv.state.x, lv.state.y, lv.state.z);
      lv.rig.group.rotation.y = lv.state.yaw;
      lv.rig.body.rotation.x = lv.state.pitch;
      lv.rig.body.rotation.z = lv.state.roll;
      lv.rig.wheels.forEach((w) => {
        w.rotation.x = lv.state.wheelSpin;
      });
    });

    // Audio ambience update
    const wfDist = Math.min(Math.hypot(this.playerX + 86, this.playerZ + 16), Math.hypot(this.playerX + 68, this.playerZ - 68));
    const wfProx = clamp(1 - wfDist / 48, 0, 1);
    const activeLv = this.activeVehicleId ? this.vehicles.find((v) => v.state.id === this.activeVehicleId) : null;
    const isDay = this.save.timeOfDay > 6 && this.save.timeOfDay < 19;
    this.audio.updateAmbience(
      dt,
      Boolean(activeLv),
      activeLv ? VEHICLE_SPECS[activeLv.state.specId].enginePitch : 0,
      activeLv ? Math.abs(activeLv.state.speed) / VEHICLE_SPECS[activeLv.state.specId].maxSpeed : 0,
      raining ? 1 : 0,
      wfProx,
      isDay
    );
  }

  private updateEnvironment(dt: number): void {
    // Animate waterfall scrolling curtains
    this.textures.waterfallMap.offset.y -= dt * 0.72;

    // Birds circling lazily overhead
    this.birdMeshes.forEach((b, i) => {
      const ang = this.elapsed * (0.14 + (i % 3) * 0.04) + i * 0.65;
      const rad = 28 + (i % 4) * 14;
      b.position.x = Math.cos(ang) * rad;
      b.position.z = Math.sin(ang) * rad;
      b.position.y = 20 + Math.sin(this.elapsed * 0.8 + i) * 2.2;
      b.rotation.y = -ang;
      const flap = Math.sin(this.elapsed * 5.2 + i) * 0.38;
      b.children[0].rotation.y = flap;
      b.children[1].rotation.y = -flap;
    });

    // Day/night sky & lighting progression
    const t = this.save.timeOfDay;
    const sunAngle = ((t - 6) / 12) * Math.PI;
    const elev = Math.sin(sunAngle);
    const isNight = elev < -0.05;

    const sunDist = 180;
    this.sunDisc.position.set(Math.cos(sunAngle) * sunDist, Math.max(-40, elev * sunDist), -80);
    this.sunDisc.visible = elev > -0.15;

    this.sunLight.position.set(Math.cos(sunAngle) * 58, Math.max(12, elev * 68), 32);
    this.sunLight.target.position.set(this.playerX, this.playerY, this.playerZ);

    const rainy = this.weather === 'monsoon' || this.weather === 'thunderstorm';
    const foggy = this.weather === 'fog';

    // Thunder & Lightning
    if (this.weather === 'thunderstorm') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 5 + Math.random() * 6;
        this.lightningFlash = 1.0;
        this.audio.playThunder();
      }
    }
    this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.8);

    // Sky colors blended by time of day & weather
    const top = this.skyMat.uniforms.uTop.value as THREE.Color;
    const mid = this.skyMat.uniforms.uMid.value as THREE.Color;
    const hor = this.skyMat.uniforms.uHorizon.value as THREE.Color;

    if (isNight) {
      top.setHex(0x0c1428);
      mid.setHex(0x16243d);
      hor.setHex(0x28324a);
      this.sunLight.color.setHex(0x90a8d8);
      this.sunLight.intensity = 0.45 + this.lightningFlash * 2.5;
      this.hemiLight.intensity = 0.42;
      (this.starsPoints.material as THREE.PointsMaterial).opacity = rainy ? 0.1 : 0.85;
    } else if (elev < 0.28) {
      // Golden sunrise / breathtaking Chhattisgarh sunset!
      top.setHex(0x3a4d78);
      mid.setHex(0xc97b59);
      hor.setHex(0xf2b574);
      this.sunLight.color.setHex(0xffb570);
      this.sunLight.intensity = 1.85 + this.lightningFlash * 2.0;
      this.hemiLight.intensity = 0.72;
      (this.starsPoints.material as THREE.PointsMaterial).opacity = 0.18;
    } else {
      top.setHex(rainy ? 0x4b5c68 : 0x3b76ad);
      mid.setHex(rainy ? 0x73828a : 0x8fc0dc);
      hor.setHex(rainy ? 0x9aa6ab : foggy ? 0xd8dfd8 : 0xe5d3b2);
      this.sunLight.color.setHex(rainy ? 0xcfdce0 : 0xffebd0);
      this.sunLight.intensity = (rainy ? 1.15 : 2.15) + this.lightningFlash * 2.2;
      this.hemiLight.intensity = rainy ? 0.7 : 0.88;
      (this.starsPoints.material as THREE.PointsMaterial).opacity = 0;
    }

    // Horizon-matched fog
    this.fog.color.copy(hor);
    this.fog.density = foggy ? 0.0145 : rainy ? 0.0085 : isNight ? 0.0068 : 0.0046;

    // Lantern point lights glow warmly at dusk/night or during Madai Festival
    const glow = this.save.festivalActive ? 2.6 : isNight || elev < 0.22 ? 1.9 : 0.15;
    this.lanternLights.forEach((l) => {
      l.intensity = glow;
    });

    // Rain falling streaks centered on player
    this.rainLines.visible = rainy;
    if (rainy) {
      this.rainLines.position.set(this.playerX, this.playerY, this.playerZ);
      const attr = this.rainLines.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i += 2) {
        let y = attr.getY(i) - dt * 28;
        if (y < -2) y += 34;
        attr.setY(i, y);
        attr.setY(i + 1, y - 1.45);
      }
      attr.needsUpdate = true;
    }

    // Mist drift around waterfalls
    this.mistPoints.position.y = Math.sin(this.elapsed * 0.6) * 0.45;
  }

  private updateCamera(dt: number): void {
    const damp = 1 - Math.exp(-7.5 * dt);

    if (this.screen === 'title') {
      // Smooth atmospheric flyover of sunlit Rajnandgaon Village hub
      const a = this.elapsed * 0.095 + 0.6;
      const dist = 34;
      const tx = Math.cos(a) * dist;
      const tz = Math.sin(a) * dist;
      const ty = 13.5 + Math.sin(this.elapsed * 0.35) * 1.4;
      this.camera.position.lerp(_vecA.set(tx, ty, tz), damp);
      this.camera.lookAt(0, 2.2, 2);
      return;
    }

    const shake = this.trauma * this.trauma * 0.35;
    const sx = (Math.random() - 0.5) * shake;
    const sy = (Math.random() - 0.5) * shake;

    if (this.cameraMode === 'first') {
      const eyeY = this.playerY + (this.activeVehicleId ? 1.55 : 1.62);
      this.camera.position.set(this.playerX + sx, eyeY + sy, this.playerZ);
      const lookYaw = this.playerYaw + this.camOrbitYaw;
      this.camera.lookAt(
        this.playerX + Math.sin(lookYaw) * 16,
        eyeY - 0.2,
        this.playerZ + Math.cos(lookYaw) * 16
      );
      return;
    }

    if (this.cameraMode === 'cinematic') {
      const a = this.elapsed * 0.22;
      const dist = this.activeVehicleId ? 16 : 12;
      _vecA.set(this.playerX + Math.cos(a) * dist, this.playerY + 6.5, this.playerZ + Math.sin(a) * dist);
      this.camera.position.lerp(_vecA, damp);
      this.camera.lookAt(this.playerX, this.playerY + 1.5, this.playerZ);
      return;
    }

    // Third-person / Driving chase camera
    const isDriving = Boolean(this.activeVehicleId) || this.cameraMode === 'driving';
    const dist = isDriving ? 9.8 : 7.6;
    const height = isDriving ? 4.2 : 3.2;
    const totalYaw = this.playerYaw + this.camOrbitYaw;
    const wantX = this.playerX - Math.sin(totalYaw) * dist;
    const wantZ = this.playerZ - Math.cos(totalYaw) * dist;
    const wantY = Math.max(groundHeightAt(wantX, wantZ) + 1.3, this.playerY + height + this.camOrbitPitch * 4.5);

    this.camera.position.lerp(_vecA.set(wantX + sx, wantY + sy, wantZ), damp);
    _vecB.set(this.playerX + Math.sin(totalYaw) * 2.5, this.playerY + 1.55, this.playerZ + Math.cos(totalYaw) * 2.5);
    this.camera.lookAt(_vecB);
  }

  private renderMinimap(): void {
    const c = this.minimapCanvas;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const w = c.width;
    const h = c.height;
    const scale = w / 260;
    const cx = w / 2;
    const cy = h / 2;

    ctx.clearRect(0, 0, w, h);
    // Warm parchment/topographic Chhattisgarh base
    ctx.fillStyle = '#2d3b2b';
    ctx.fillRect(0, 0, w, h);

    // Ponds & waterfalls
    ctx.fillStyle = '#3b8ea5';
    PONDS.forEach((p) => {
      ctx.beginPath();
      ctx.ellipse(cx + p.x * scale, cy + p.z * scale, p.rx * scale, p.rz * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Roads
    ctx.lineCap = 'round';
    ROAD_SEGMENTS.forEach((s) => {
      ctx.strokeStyle = s.paved ? '#6d7072' : '#9c7352';
      ctx.lineWidth = s.paved ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.moveTo(cx + s.a[0] * scale, cy + s.a[1] * scale);
      ctx.lineTo(cx + s.b[0] * scale, cy + s.b[1] * scale);
      ctx.stroke();
    });

    // Region landmarks dots
    REGIONS.forEach((r) => {
      ctx.fillStyle = r.accent;
      ctx.beginPath();
      ctx.arc(cx + r.x * scale, cy + r.z * scale, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Vehicles tiny markers
    ctx.fillStyle = '#f2e8d5';
    this.vehicles.forEach((lv) => {
      ctx.fillRect(cx + lv.state.x * scale - 1.5, cy + lv.state.z * scale - 1.5, 3, 3);
    });

    // Player heading arrow
    ctx.save();
    ctx.translate(cx + this.playerX * scale, cy + this.playerZ * scale);
    ctx.rotate(-this.playerYaw + Math.PI);
    ctx.fillStyle = '#ffbe3d';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 4.5);
    ctx.lineTo(0, 2);
    ctx.lineTo(-4.5, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private emitHud(): void {
    const region = getRegionAt(this.playerX, this.playerZ);
    const activeLv = this.activeVehicleId ? this.vehicles.find((v) => v.state.id === this.activeVehicleId) : null;
    const activeSpec = activeLv ? VEHICLE_SPECS[activeLv.state.specId] : null;

    this.onHudUpdate({
      screen: this.screen,
      money: Math.round(this.save.money),
      health: Math.round(this.health),
      stamina: Math.round(this.stamina),
      regionName: region.name,
      regionLocalName: region.localName,
      regionId: region.id,
      timeOfDay: this.save.timeOfDay,
      dayCount: this.save.dayCount,
      weather: this.weather,
      season: this.season,
      cameraMode: this.cameraMode,
      muted: this.audio.isMuted(),
      festivalActive: this.save.festivalActive,
      houseTier: this.save.houseTier,
      swimming: this.isSwimming,
      activeVehicle: activeLv && activeSpec
        ? {
            id: activeLv.state.id,
            specId: activeLv.state.specId,
            name: activeSpec.name,
            speedKmh: Math.round(Math.abs(activeLv.state.speed) * 3.6),
            fuel: Math.round(activeLv.state.fuel),
            fuelCapacity: activeSpec.fuelCapacity,
            damage: Math.round(activeLv.state.damage),
            gear: computeGearLabel(activeLv.state.speed, activeSpec.maxSpeed),
            headlightsOn: activeLv.state.headlightsOn,
          }
        : null,
      interactPrompt: this.currentInteract,
      dialogue: this.activeDialogue,
      inventory: { ...this.save.inventory },
      missions: MISSIONS.map((def) => {
        const prog = this.save.missions.find((m) => m.id === def.id) ?? { id: def.id, current: 0, completed: false };
        return {
          id: def.id,
          title: def.title,
          localHint: def.localHint,
          reward: def.reward,
          current: prog.current,
          targetCount: def.targetCount,
          completed: prog.completed,
        };
      }),
      ownedVehicles: [...this.save.ownedVehicles],
      toast: this.toastMsg,
      playerPos: { x: this.playerX, z: this.playerZ, yaw: this.playerYaw },
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupListeners();
    this.audio.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
