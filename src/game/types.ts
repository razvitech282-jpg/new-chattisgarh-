export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type WeatherMode = 'clear' | 'monsoon' | 'thunderstorm' | 'fog';

export type SeasonMode = 'monsoon' | 'winter' | 'summer';

export type CameraMode = 'third' | 'first' | 'driving' | 'cinematic';

export type RegionId =
  | 'rajnandgaon'
  | 'chitrakote'
  | 'tirathgarh'
  | 'bastar'
  | 'kanger'
  | 'sirpur'
  | 'ambagarh'
  | 'raipur';

export type VehicleTypeId =
  | 'scorpio'
  | 'thar'
  | 'dzire'
  | 'ertiga'
  | 'royal_enfield'
  | 'splendor'
  | 'tractor'
  | 'bicycle'
  | 'bus'
  | 'truck';

export interface RegionInfo {
  id: RegionId;
  name: string;
  localName: string;
  x: number;
  z: number;
  radius: number;
  accent: string;
  description: string;
  spawnYaw: number;
}

export interface VehicleSpec {
  id: VehicleTypeId;
  name: string;
  category: 'suv' | 'sedan' | 'mpv' | 'bike' | 'tractor' | 'bicycle' | 'heavy';
  color: string;
  accentColor: string;
  maxSpeed: number; // m/s (1 m/s = 3.6 km/h)
  accel: number;
  brake: number;
  turnRate: number;
  mass: number;
  fuelCapacity: number; // liters
  fuelBurnPerMeter: number;
  price: number;
  wheelRadius: number;
  width: number;
  length: number;
  height: number;
  enginePitch: number;
}

export interface VehicleState {
  id: string;
  specId: VehicleTypeId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  steerAngle: number;
  fuel: number;
  damage: number; // 0..100
  owned: boolean;
  headlightsOn: boolean;
  pitch: number;
  roll: number;
  wheelSpin: number;
}

export interface BuildingDef {
  id: string;
  kind:
    | 'mud_house'
    | 'brick_house'
    | 'player_house'
    | 'bastar_hut'
    | 'sirpur_temple'
    | 'chai_stall'
    | 'haat_stall'
    | 'petrol_pump'
    | 'hand_pump'
    | 'mandi_shed'
    | 'village_arch'
    | 'festival_stage';
  x: number;
  z: number;
  yaw: number;
  scale?: number;
  collisionRadius: number;
  label?: string;
}

export interface NpcDef {
  id: string;
  name: string;
  role: 'elder' | 'farmer' | 'woman' | 'shopkeeper' | 'child' | 'tribal' | 'mechanic';
  x: number;
  z: number;
  yaw: number;
  region: RegionId;
  sareeOrShirt: string;
  accent: string;
  dialogueCg: string;
  dialogueHi: string;
  dialogueEn: string;
  wanderRadius: number;
  speed: number;
}

export interface AnimalDef {
  id: string;
  kind: 'cow' | 'buffalo' | 'goat' | 'chicken' | 'dog';
  x: number;
  z: number;
  yaw: number;
  wanderRadius: number;
}

export type CropStage = 'empty' | 'sown' | 'growing' | 'ready';

export interface FarmPlotState {
  id: string;
  x: number;
  z: number;
  stage: CropStage;
  progress: number; // 0..1
  watered: boolean;
}

export interface InventoryState {
  riceSacks: number;
  fish: number;
  timber: number;
  seeds: number;
  chaiCups: number;
}

export interface MissionDef {
  id: string;
  title: string;
  localHint: string;
  reward: number;
  targetType: 'visit' | 'harvest' | 'fish' | 'sell_rice' | 'festival' | 'drive';
  targetRegion?: RegionId;
  targetCount: number;
}

export interface MissionProgress {
  id: string;
  current: number;
  completed: boolean;
}

export interface ShopItem {
  id: string;
  name: string;
  localName: string;
  price: number;
  effect: 'chai' | 'seeds' | 'repair' | 'refuel' | 'timber' | 'festival_kit';
  description: string;
}

export interface InteractPrompt {
  key: string;
  label: string;
  sublabel?: string;
  kind: 'vehicle' | 'npc' | 'farm' | 'fish' | 'chai' | 'pump' | 'house' | 'mandi' | 'festival' | 'garage';
  targetId: string;
}

export interface HudSnapshot {
  screen: GameScreenState;
  money: number;
  health: number;
  stamina: number;
  regionName: string;
  regionLocalName: string;
  regionId: RegionId;
  timeOfDay: number; // 0..24
  dayCount: number;
  weather: WeatherMode;
  season: SeasonMode;
  cameraMode: CameraMode;
  muted: boolean;
  festivalActive: boolean;
  houseTier: 1 | 2 | 3;
  swimming: boolean;
  activeVehicle: {
    id: string;
    specId: VehicleTypeId;
    name: string;
    speedKmh: number;
    fuel: number;
    fuelCapacity: number;
    damage: number;
    gear: string;
    headlightsOn: boolean;
  } | null;
  interactPrompt: InteractPrompt | null;
  dialogue: {
    name: string;
    role: string;
    cg: string;
    hi: string;
    en: string;
  } | null;
  inventory: InventoryState;
  missions: {
    id: string;
    title: string;
    localHint: string;
    reward: number;
    current: number;
    targetCount: number;
    completed: boolean;
  }[];
  ownedVehicles: VehicleTypeId[];
  toast: string | null;
  playerPos: { x: number; z: number; yaw: number };
}

export interface SaveData {
  money: number;
  inventory: InventoryState;
  houseTier: 1 | 2 | 3;
  ownedVehicles: VehicleTypeId[];
  missions: MissionProgress[];
  festivalActive: boolean;
  dayCount: number;
  timeOfDay: number;
  visitedRegions: RegionId[];
}
