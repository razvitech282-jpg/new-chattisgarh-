import type {
  AnimalDef,
  BuildingDef,
  MissionDef,
  NpcDef,
  RegionId,
  RegionInfo,
  ShopItem,
  VehicleSpec,
  VehicleTypeId,
} from './types';

export const WORLD_PLAYABLE_RADIUS = 138;
export const WORLD_TERRAIN_SIZE = 440;
export const WATER_LEVEL = -0.35;

export const REGIONS: RegionInfo[] = [
  {
    id: 'rajnandgaon',
    name: 'Rajnandgaon Village',
    localName: 'राजनांदगांव गाँव',
    x: 0,
    z: 0,
    radius: 42,
    accent: '#c87533',
    description: 'Traditional mud & khaprail village hub, paddy fields, chai stall, pond and homestead.',
    spawnYaw: Math.PI,
  },
  {
    id: 'chitrakote',
    name: 'Chitrakote Waterfall',
    localName: 'चित्रकूट जलप्रपात',
    x: -58,
    z: -16,
    radius: 38,
    accent: '#3b8ea5',
    description: 'The horseshoe cascade plunging into the Indravati gorge pool.',
    spawnYaw: -Math.PI * 0.5,
  },
  {
    id: 'tirathgarh',
    name: 'Tirathgarh Waterfall',
    localName: 'तीरथगढ़ जलप्रपात',
    x: -52,
    z: 56,
    radius: 32,
    accent: '#2f7f78',
    description: 'Stepped jungle waterfall surrounded by dense bamboo & teak canopy.',
    spawnYaw: -Math.PI * 0.25,
  },
  {
    id: 'bastar',
    name: 'Bastar Tribal Village',
    localName: 'बस्तर आदिवासी गाँव',
    x: 6,
    z: 74,
    radius: 30,
    accent: '#b65b32',
    description: 'Bamboo huts, carved wooden munda pillars, and the Madai festival ground.',
    spawnYaw: 0,
  },
  {
    id: 'kanger',
    name: 'Kanger Valley Forest',
    localName: 'कांगेर घाटी वन',
    x: -28,
    z: 54,
    radius: 26,
    accent: '#3d6e43',
    description: 'Protected Sal, Teak & Bamboo reserve filled with forest birdlife.',
    spawnYaw: -Math.PI * 0.25,
  },
  {
    id: 'sirpur',
    name: 'Sirpur Heritage Ruins',
    localName: 'सिरपुर प्राचीन नगरी',
    x: 78,
    z: 18,
    radius: 30,
    accent: '#b04e36',
    description: 'Ancient reddish brick temple shikhara and stepped ceremonial pond.',
    spawnYaw: -Math.PI * 0.5,
  },
  {
    id: 'ambagarh',
    name: 'Ambagarh & Mohla Hills',
    localName: 'अंबागढ़ चौकी - मोहला',
    x: -54,
    z: -74,
    radius: 32,
    accent: '#6f8f45',
    description: 'Rolling red-laterite hills with panoramic sunset trails.',
    spawnYaw: -Math.PI * 0.85,
  },
  {
    id: 'raipur',
    name: 'Raipur Highway & Mandi',
    localName: 'रायपुर मंडी मार्ग',
    x: 68,
    z: -58,
    radius: 34,
    accent: '#d99b26',
    description: 'Asphalt highway, grain mandi market, pucca brick shops and fuel station.',
    spawnYaw: -Math.PI * 0.72,
  },
];

export const REGION_MAP: Record<RegionId, RegionInfo> = REGIONS.reduce(
  (acc, r) => {
    acc[r.id] = r;
    return acc;
  },
  {} as Record<RegionId, RegionInfo>
);

export const VEHICLE_SPECS: Record<VehicleTypeId, VehicleSpec> = {
  thar: {
    id: 'thar',
    name: 'Mahindra Thar',
    category: 'suv',
    color: '#6e2420',
    accentColor: '#1f2326',
    maxSpeed: 21,
    accel: 12,
    brake: 18,
    turnRate: 2.0,
    mass: 1750,
    fuelCapacity: 57,
    fuelBurnPerMeter: 0.018,
    price: 0,
    wheelRadius: 0.44,
    width: 1.92,
    length: 4.05,
    height: 1.9,
    enginePitch: 62,
  },
  scorpio: {
    id: 'scorpio',
    name: 'Mahindra Scorpio',
    category: 'suv',
    color: '#e8e4db',
    accentColor: '#25292d',
    maxSpeed: 24,
    accel: 13.5,
    brake: 20,
    turnRate: 1.85,
    mass: 1950,
    fuelCapacity: 60,
    fuelBurnPerMeter: 0.019,
    price: 2500,
    wheelRadius: 0.42,
    width: 1.95,
    length: 4.45,
    height: 1.96,
    enginePitch: 58,
  },
  dzire: {
    id: 'dzire',
    name: 'Maruti Swift Dzire',
    category: 'sedan',
    color: '#c2c8cc',
    accentColor: '#262d32',
    maxSpeed: 25,
    accel: 13,
    brake: 22,
    turnRate: 2.25,
    mass: 980,
    fuelCapacity: 37,
    fuelBurnPerMeter: 0.011,
    price: 1600,
    wheelRadius: 0.34,
    width: 1.78,
    length: 4.0,
    height: 1.48,
    enginePitch: 78,
  },
  ertiga: {
    id: 'ertiga',
    name: 'Maruti Ertiga',
    category: 'mpv',
    color: '#5a6166',
    accentColor: '#1d2226',
    maxSpeed: 22,
    accel: 11,
    brake: 19,
    turnRate: 1.95,
    mass: 1220,
    fuelCapacity: 45,
    fuelBurnPerMeter: 0.013,
    price: 2000,
    wheelRadius: 0.36,
    width: 1.84,
    length: 4.35,
    height: 1.72,
    enginePitch: 72,
  },
  royal_enfield: {
    id: 'royal_enfield',
    name: 'Royal Enfield Classic',
    category: 'bike',
    color: '#1f2326',
    accentColor: '#c9a25e',
    maxSpeed: 22,
    accel: 15,
    brake: 22,
    turnRate: 2.75,
    mass: 195,
    fuelCapacity: 13,
    fuelBurnPerMeter: 0.008,
    price: 0,
    wheelRadius: 0.34,
    width: 0.78,
    length: 2.15,
    height: 1.18,
    enginePitch: 48,
  },
  splendor: {
    id: 'splendor',
    name: 'Hero Splendor',
    category: 'bike',
    color: '#9b2226',
    accentColor: '#1f2326',
    maxSpeed: 19,
    accel: 13.5,
    brake: 20,
    turnRate: 2.9,
    mass: 112,
    fuelCapacity: 10,
    fuelBurnPerMeter: 0.004,
    price: 0,
    wheelRadius: 0.31,
    width: 0.72,
    length: 1.98,
    height: 1.12,
    enginePitch: 92,
  },
  tractor: {
    id: 'tractor',
    name: 'Swaraj Tractor',
    category: 'tractor',
    color: '#204e85',
    accentColor: '#b5b8bd',
    maxSpeed: 12.5,
    accel: 8.5,
    brake: 16,
    turnRate: 1.6,
    mass: 2400,
    fuelCapacity: 60,
    fuelBurnPerMeter: 0.022,
    price: 0,
    wheelRadius: 0.58,
    width: 2.0,
    length: 3.65,
    height: 2.15,
    enginePitch: 36,
  },
  bicycle: {
    id: 'bicycle',
    name: 'Village Bicycle',
    category: 'bicycle',
    color: '#2c5e3b',
    accentColor: '#b8b8b8',
    maxSpeed: 8.8,
    accel: 7.5,
    brake: 14,
    turnRate: 3.1,
    mass: 18,
    fuelCapacity: 100,
    fuelBurnPerMeter: 0,
    price: 0,
    wheelRadius: 0.34,
    width: 0.56,
    length: 1.78,
    height: 1.08,
    enginePitch: 150,
  },
  bus: {
    id: 'bus',
    name: 'Chhattisgarh Rural Bus',
    category: 'heavy',
    color: '#d98a22',
    accentColor: '#7a2c1d',
    maxSpeed: 17.5,
    accel: 7.0,
    brake: 15,
    turnRate: 1.25,
    mass: 6800,
    fuelCapacity: 120,
    fuelBurnPerMeter: 0.032,
    price: 0,
    wheelRadius: 0.52,
    width: 2.45,
    length: 7.8,
    height: 3.15,
    enginePitch: 42,
  },
  truck: {
    id: 'truck',
    name: 'Highway Cargo Truck',
    category: 'heavy',
    color: '#c95a2b',
    accentColor: '#3a5a40',
    maxSpeed: 16.5,
    accel: 6.4,
    brake: 14,
    turnRate: 1.2,
    mass: 7500,
    fuelCapacity: 140,
    fuelBurnPerMeter: 0.036,
    price: 3500,
    wheelRadius: 0.54,
    width: 2.48,
    length: 7.4,
    height: 3.25,
    enginePitch: 38,
  },
};

export interface InitialVehiclePlacement {
  id: string;
  specId: VehicleTypeId;
  x: number;
  z: number;
  yaw: number;
  owned: boolean;
}

export const INITIAL_VEHICLES: InitialVehiclePlacement[] = [
  { id: 'v_thar', specId: 'thar', x: -6.5, z: -8, yaw: Math.PI * 0.72, owned: true },
  { id: 'v_enfield', specId: 'royal_enfield', x: 7.2, z: -5.5, yaw: -Math.PI * 0.35, owned: true },
  { id: 'v_splendor', specId: 'splendor', x: 11.5, z: 4.5, yaw: Math.PI * 0.12, owned: true },
  { id: 'v_bicycle', specId: 'bicycle', x: -4.2, z: 7.2, yaw: Math.PI * 0.42, owned: true },
  { id: 'v_tractor', specId: 'tractor', x: -24, z: 16, yaw: Math.PI * 0.18, owned: true },
  { id: 'v_bus', specId: 'bus', x: 24, z: -18, yaw: -Math.PI * 0.28, owned: true },
  { id: 'v_scorpio', specId: 'scorpio', x: 54, z: -48, yaw: Math.PI * 0.2, owned: false },
  { id: 'v_dzire', specId: 'dzire', x: 46, z: -40, yaw: -Math.PI * 0.72, owned: false },
  { id: 'v_ertiga', specId: 'ertiga', x: 64, z: -44, yaw: Math.PI * 0.9, owned: false },
  { id: 'v_truck', specId: 'truck', x: 76, z: -64, yaw: -Math.PI * 0.15, owned: false },
];

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'chai',
    name: 'Masala Chai',
    localName: 'गरमा-गरम चाय',
    price: 20,
    effect: 'chai',
    description: 'Restores +40 Health and +60 Stamina immediately.',
  },
  {
    id: 'seeds',
    name: 'Dhan Paddy Seeds (x3)',
    localName: 'धान के बीज',
    price: 120,
    effect: 'seeds',
    description: 'Sow three lush rice plots near the village pond.',
  },
  {
    id: 'refuel',
    name: 'Diesel / Petrol Fill-up',
    localName: 'पूरा टैंक ईंधन',
    price: 180,
    effect: 'refuel',
    description: 'Refuels the active or nearest vehicle to 100%.',
  },
  {
    id: 'repair',
    name: 'Mechanic Repair',
    localName: 'गाड़ी मरम्मत',
    price: 220,
    effect: 'repair',
    description: 'Repairs vehicle damage completely.',
  },
  {
    id: 'timber',
    name: 'Sal Timber Bundle',
    localName: 'साल की लकड़ी',
    price: 160,
    effect: 'timber',
    description: 'Useful material for upgrading your village house.',
  },
  {
    id: 'festival_kit',
    name: 'Madai Diya & Marigold Kit',
    localName: 'मड़ई दिया-फूल',
    price: 350,
    effect: 'festival_kit',
    description: 'Lights up the entire Chhattisgarh village festival.',
  },
];

export const MISSIONS: MissionDef[] = [
  {
    id: 'm_chitrakote',
    title: 'Visit Chitrakote Waterfall',
    localHint: 'चित्रकूट जलप्रपात दर्शन',
    reward: 400,
    targetType: 'visit',
    targetRegion: 'chitrakote',
    targetCount: 1,
  },
  {
    id: 'm_harvest',
    title: 'Harvest Rice Paddy',
    localHint: 'खेत से धान काटें',
    reward: 500,
    targetType: 'harvest',
    targetCount: 2,
  },
  {
    id: 'm_fish',
    title: 'Catch Fish at Talab',
    localHint: 'तालाब में मछली पकड़ें',
    reward: 350,
    targetType: 'fish',
    targetCount: 2,
  },
  {
    id: 'm_mandi',
    title: 'Sell Grain at Raipur Mandi',
    localHint: 'रायपुर मंडी में धान बेचें',
    reward: 650,
    targetType: 'sell_rice',
    targetCount: 1,
  },
  {
    id: 'm_festival',
    title: 'Celebrate Bastar Madai Festival',
    localHint: 'बस्तर मड़ई उत्सव मनाएं',
    reward: 1000,
    targetType: 'festival',
    targetCount: 1,
  },
];

export const FARM_PLOT_COORDS: { id: string; x: number; z: number }[] = [
  { id: 'f1', x: -16, z: 18 },
  { id: 'f2', x: -16, z: 26 },
  { id: 'f3', x: -24, z: 26 },
  { id: 'f4', x: -8, z: 26 },
];

export const HOUSE_TIERS = [
  { tier: 1 as const, name: 'Kachcha Mud House', localName: 'कच्चा खपरैल घर', cost: 0 },
  { tier: 2 as const, name: 'Brick Khaprail Home', localName: 'पक्का ईंट-खपरैल घर', cost: 900 },
  { tier: 3 as const, name: 'Grand Courtyard Villa', localName: 'बड़ा आंगन बंगला', cost: 2200 },
];

export const ROAD_SEGMENTS: { a: [number, number]; b: [number, number]; width: number; paved: boolean }[] = [
  // Village hub -> Raipur Highway (NE)
  { a: [0, -14], b: [32, -26], width: 6.8, paved: true },
  { a: [32, -26], b: [68, -58], width: 7.4, paved: true },
  { a: [68, -58], b: [112, -88], width: 7.8, paved: true },
  // Village hub -> Chitrakote (W)
  { a: [0, -4], b: [-36, -12], width: 5.4, paved: false },
  { a: [-36, -12], b: [-68, -14], width: 5.2, paved: false },
  // Village hub -> Bastar (S)
  { a: [2, 8], b: [6, 46], width: 5.2, paved: false },
  { a: [6, 46], b: [6, 74], width: 5.0, paved: false },
  // Bastar -> Tirathgarh (SW)
  { a: [6, 70], b: [-32, 62], width: 4.8, paved: false },
  { a: [-32, 62], b: [-60, 64], width: 4.8, paved: false },
  // Village hub -> Sirpur (E)
  { a: [10, 0], b: [48, 8], width: 5.4, paved: false },
  { a: [48, 8], b: [76, 18], width: 5.2, paved: false },
  // Village hub -> Ambagarh Hills (NW)
  { a: [-4, -12], b: [-28, -42], width: 4.8, paved: false },
  { a: [-28, -42], b: [-54, -72], width: 4.8, paved: false },
  // Cross road Raipur -> Sirpur
  { a: [66, -54], b: [76, 14], width: 5.6, paved: true },
];

export const PONDS: { id: string; x: number; z: number; rx: number; rz: number; depth: number }[] = [
  { id: 'village_talab', x: 24, z: 22, rx: 11.5, rz: 9.5, depth: 1.65 },
  { id: 'chitrakote_pool', x: -82, z: -16, rx: 20, rz: 16, depth: 2.3 },
  { id: 'tirathgarh_pool', x: -66, z: 68, rx: 12, rz: 11, depth: 1.9 },
  { id: 'sirpur_tank', x: 88, z: 32, rx: 8.5, rz: 7.5, depth: 1.4 },
];

export const BUILDINGS: BuildingDef[] = [
  // Player Homestead (upgraded dynamically)
  { id: 'player_home', kind: 'player_house', x: -10, z: 4, yaw: Math.PI * 0.45, collisionRadius: 4.2, label: 'Your Homestead' },

  // Rajnandgaon Village Houses
  { id: 'h1', kind: 'mud_house', x: -24, z: -18, yaw: Math.PI * 0.15, collisionRadius: 3.8 },
  { id: 'h2', kind: 'mud_house', x: 18, z: -8, yaw: -Math.PI * 0.55, collisionRadius: 3.8 },
  { id: 'h3', kind: 'brick_house', x: 15, z: -20, yaw: Math.PI * 0.85, collisionRadius: 4.2 },
  { id: 'h4', kind: 'mud_house', x: -30, z: 4, yaw: Math.PI * 0.5, collisionRadius: 3.8 },
  { id: 'h5', kind: 'brick_house', x: 8, z: 36, yaw: Math.PI, collisionRadius: 4.0 },

  // Village Social Landmarks
  { id: 'chai_tapri', kind: 'chai_stall', x: 9, z: -2, yaw: -Math.PI * 0.45, collisionRadius: 2.2, label: 'Raju Chai Tapri' },
  { id: 'haat_1', kind: 'haat_stall', x: 16, z: 8, yaw: -Math.PI * 0.25, collisionRadius: 2.1, label: 'Village Haat' },
  { id: 'haat_2', kind: 'haat_stall', x: 21, z: 3, yaw: -Math.PI * 0.45, collisionRadius: 2.0 },
  { id: 'hand_pump_1', kind: 'hand_pump', x: 4, z: 10, yaw: 0, collisionRadius: 0.9, label: 'Hand Pump' },
  { id: 'village_arch', kind: 'village_arch', x: 0, z: -18, yaw: 0.35, collisionRadius: 0.4 },

  // Bastar Tribal Village
  { id: 'b1', kind: 'bastar_hut', x: -4, z: 72, yaw: Math.PI * 0.32, collisionRadius: 3.2 },
  { id: 'b2', kind: 'bastar_hut', x: 18, z: 74, yaw: -Math.PI * 0.42, collisionRadius: 3.2 },
  { id: 'b3', kind: 'bastar_hut', x: 8, z: 86, yaw: Math.PI, collisionRadius: 3.2 },
  { id: 'madai_stage', kind: 'festival_stage', x: 6, z: 76, yaw: 0, collisionRadius: 1.5, label: 'Madai Festival Ground' },

  // Sirpur Ancient Temple Ruins
  { id: 'sirpur_main', kind: 'sirpur_temple', x: 80, z: 14, yaw: -Math.PI * 0.5, scale: 1.15, collisionRadius: 6.2, label: 'Sirpur Brick Temple' },
  { id: 'sirpur_shrine', kind: 'mud_house', x: 64, z: 24, yaw: Math.PI * 0.2, scale: 0.92, collisionRadius: 3.4 },

  // Raipur Highway & Mandi
  { id: 'mandi_1', kind: 'mandi_shed', x: 74, z: -50, yaw: -Math.PI * 0.25, collisionRadius: 4.8, label: 'Raipur Anaj Mandi' },
  { id: 'petrol_1', kind: 'petrol_pump', x: 56, z: -66, yaw: -Math.PI * 0.2, collisionRadius: 4.5, label: 'Highway Fuel Station' },
  { id: 'raipur_shop_1', kind: 'brick_house', x: 86, z: -68, yaw: -Math.PI * 0.5, scale: 1.2, collisionRadius: 4.8 },
  { id: 'raipur_shop_2', kind: 'brick_house', x: 48, z: -58, yaw: Math.PI * 0.1, scale: 1.1, collisionRadius: 4.5 },

  // Ambagarh Hills Watch Hut
  { id: 'amb_hut', kind: 'mud_house', x: -58, z: -76, yaw: Math.PI * 0.25, collisionRadius: 3.6 },
];

export const NPCS: NpcDef[] = [
  {
    id: 'ramu_kaka',
    name: 'Ramu Kaka',
    role: 'elder',
    x: 2.2,
    z: 2.4,
    yaw: Math.PI * 0.85,
    region: 'rajnandgaon',
    sareeOrShirt: '#ede6d6',
    accent: '#9c4327',
    dialogueCg: 'राम राम भैया! धान के कटोरा म तोर स्वागत हे। खेत म धान बो दे अउ चित्रकूट जरूर घूम के आ।',
    dialogueHi: 'राम राम भैया! धान के कटोरे छत्तीसगढ़ में आपका स्वागत है।',
    dialogueEn: 'Ram Ram brother! Welcome to Chhattisgarh, the Rice Bowl. Sow your paddy and visit Chitrakote.',
    wanderRadius: 2.5,
    speed: 0.9,
  },
  {
    id: 'raju_chai',
    name: 'Raju Bhai (Chaiwala)',
    role: 'shopkeeper',
    x: 7.4,
    z: -1.8,
    yaw: -Math.PI * 0.55,
    region: 'rajnandgaon',
    sareeOrShirt: '#d9a441',
    accent: '#3d312a',
    dialogueCg: 'गरमा-गरम अदरक-इलायची चाय बनत हे भैया! पी लेव, थकान तुरंत भाग जाही।',
    dialogueHi: 'गरमा-गरम चाय तैयार है! पीने से थकान मिट जाएगी।',
    dialogueEn: 'Fresh ginger-cardamom chai is brewing! Have a cup to restore your health and stamina.',
    wanderRadius: 1.0,
    speed: 0.6,
  },
  {
    id: 'kamla_didi',
    name: 'Kamla Didi',
    role: 'woman',
    x: 5.8,
    z: 10.6,
    yaw: -Math.PI * 0.72,
    region: 'rajnandgaon',
    sareeOrShirt: '#b8392e',
    accent: '#e2b13c',
    dialogueCg: 'तालाब अउ हैंडपंप के पानी बड़े मीठा हे। बस्तर के मड़ई मेला बर दिया सजात हन।',
    dialogueHi: 'हैंडपंप का पानी बहुत मीठा है। हम उत्सव की तैयारी कर रहे हैं।',
    dialogueEn: 'The hand pump water is so sweet. We are preparing diyas for the Madai festival.',
    wanderRadius: 1.8,
    speed: 0.85,
  },
  {
    id: 'suresh_kisan',
    name: 'Suresh Kisan',
    role: 'farmer',
    x: -13,
    z: 15,
    yaw: -Math.PI * 0.35,
    region: 'rajnandgaon',
    sareeOrShirt: '#e5dfd1',
    accent: '#3d6e43',
    dialogueCg: 'अउ भैया, ए दारी मानसून बढ़िया आवत हे! धान के फसल सोना असन लहलहाही।',
    dialogueHi: 'इस बार मानसून अच्छा है, धान की फसल सुनहरी होगी।',
    dialogueEn: 'Monsoon rains look great this year! The rice paddy will turn golden.',
    wanderRadius: 4.5,
    speed: 1.1,
  },
  {
    id: 'chintu',
    name: 'Chintu (Cricket)',
    role: 'child',
    x: -1,
    z: 15.5,
    yaw: Math.PI * 0.25,
    region: 'rajnandgaon',
    sareeOrShirt: '#2b6cb0',
    accent: '#f0b429',
    dialogueCg: 'भैया एक ओवर गेंद फेक ना! मोर छक्का देखबे।',
    dialogueHi: 'भैया एक ओवर खेलिए ना, मैदान यहीं है!',
    dialogueEn: 'Play one over with us, brother! Watch me hit a six.',
    wanderRadius: 3.5,
    speed: 1.7,
  },
  {
    id: 'budhram_bastar',
    name: 'Budhram Majhi',
    role: 'tribal',
    x: 9.2,
    z: 71.2,
    yaw: -Math.PI * 0.4,
    region: 'bastar',
    sareeOrShirt: '#7d3a24',
    accent: '#f2c14e',
    dialogueCg: 'बस्तर के जंगल अउ मांदर के थाप म पूरा गाँव झूमथे। मड़ई दिया बार के उत्सव शुरू कर भैया!',
    dialogueHi: 'बस्तर के मांदर की थाप पर पूरा गाँव झूमता है।',
    dialogueEn: 'Our whole village dances to the Mandar drum. Light the festival kit to begin Madai!',
    wanderRadius: 3.2,
    speed: 1.0,
  },
  {
    id: 'mohan_mandi',
    name: 'Mohan Seth (Mandi)',
    role: 'shopkeeper',
    x: 70,
    z: -48,
    yaw: -Math.PI * 0.65,
    region: 'raipur',
    sareeOrShirt: '#f1ede4',
    accent: '#c98a22',
    dialogueCg: 'धान लेके आए हस का भैया? इहां रायपुर मंडी म सबसे बढ़िया दाम मिलथे!',
    dialogueHi: 'धान लाए हो क्या? यहाँ सबसे अच्छा भाव मिलेगा!',
    dialogueEn: 'Brought rice sacks? You get the best grain price right here at Raipur Mandi!',
    wanderRadius: 2.0,
    speed: 0.7,
  },
  {
    id: 'asha_sirpur',
    name: 'Asha Pandit',
    role: 'woman',
    x: 72,
    z: 16,
    yaw: -Math.PI * 0.5,
    region: 'sirpur',
    sareeOrShirt: '#d97236',
    accent: '#f5dc96',
    dialogueCg: 'ई सिरपुर के ईंट मंदिर सैकड़ों साल पुरान हे। संध्या के बेरा एकर सुंदरता देखबे।',
    dialogueHi: 'सिरपुर का यह प्राचीन ईंट मंदिर बहुत ऐतिहासिक है।',
    dialogueEn: 'This ancient brick temple in Sirpur is centuries old. Gorgeous at sunset!',
    wanderRadius: 2.5,
    speed: 0.9,
  },
];

export const ANIMALS: AnimalDef[] = [
  { id: 'cow_1', kind: 'cow', x: -8, z: -2, yaw: 0.7, wanderRadius: 4.5 },
  { id: 'cow_2', kind: 'cow', x: 14, z: 16, yaw: 2.1, wanderRadius: 4.0 },
  { id: 'buff_1', kind: 'buffalo', x: 16, z: 26, yaw: -1.1, wanderRadius: 3.5 },
  { id: 'goat_1', kind: 'goat', x: -12, z: -10, yaw: 1.5, wanderRadius: 5.0 },
  { id: 'goat_2', kind: 'goat', x: 4, z: 68, yaw: -0.5, wanderRadius: 4.5 },
  { id: 'chick_1', kind: 'chicken', x: -5, z: 5, yaw: 0.2, wanderRadius: 3.0 },
  { id: 'chick_2', kind: 'chicken', x: -7, z: 8, yaw: 2.4, wanderRadius: 3.2 },
  { id: 'dog_1', kind: 'dog', x: -2.8, z: -2.5, yaw: 1.0, wanderRadius: 6.0 },
];

export function distanceToSegmentSq(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const c1 = vx * wx + vz * wz;
  if (c1 <= 0) return wx * wx + wz * wz;
  const c2 = vx * vx + vz * vz;
  if (c2 <= c1) {
    const dx = px - bx;
    const dz = pz - bz;
    return dx * dx + dz * dz;
  }
  const t = c1 / c2;
  const projX = ax + t * vx;
  const projZ = az + t * vz;
  const dx = px - projX;
  const dz = pz - projZ;
  return dx * dx + dz * dz;
}

export function getRoadFactor(x: number, z: number): { onRoad: boolean; paved: boolean; factor: number } {
  let minFactor = 0;
  let paved = false;
  for (let i = 0; i < ROAD_SEGMENTS.length; i++) {
    const seg = ROAD_SEGMENTS[i];
    const d = Math.sqrt(distanceToSegmentSq(x, z, seg.a[0], seg.a[1], seg.b[0], seg.b[1]));
    const half = seg.width * 0.5;
    if (d < half + 1.4) {
      const f = d <= half ? 1 : Math.max(0, 1 - (d - half) / 1.4);
      if (f > minFactor) {
        minFactor = f;
        paved = seg.paved;
      }
    }
  }
  return { onRoad: minFactor > 0.45, paved, factor: minFactor };
}

export function getPondDepth(x: number, z: number): number {
  let maxDepth = 0;
  for (let i = 0; i < PONDS.length; i++) {
    const p = PONDS[i];
    const nx = (x - p.x) / p.rx;
    const nz = (z - p.z) / p.rz;
    const r = Math.sqrt(nx * nx + nz * nz);
    if (r < 1.0) {
      const smooth = (1 - r * r);
      const d = smooth * p.depth;
      if (d > maxDepth) maxDepth = d;
    }
  }
  return maxDepth;
}

export function isNearWater(x: number, z: number, margin = 4.5): boolean {
  for (let i = 0; i < PONDS.length; i++) {
    const p = PONDS[i];
    const nx = (x - p.x) / (p.rx + margin);
    const nz = (z - p.z) / (p.rz + margin);
    if (nx * nx + nz * nz <= 1.0) return true;
  }
  return false;
}

/** Smooth deterministic terrain heightfield for all of Chhattisgarh world */
export function groundHeightAt(x: number, z: number): number {
  // Base gentle rolling Chhattisgarh plains
  let h =
    Math.sin(x * 0.022) * Math.cos(z * 0.019) * 1.15 +
    Math.sin(x * 0.055 + 1.3) * Math.sin(z * 0.048 + 0.7) * 0.38;

  // Flatten the central village hub gently so houses, chai stall & roads feel natural
  const distHub = Math.hypot(x, z);
  const hubFlat = Math.max(0, Math.min(1, (distHub - 24) / 28));
  h *= hubFlat;

  // Ambagarh & Mohla scenic hills in the North-West
  const dxAmb = x - (-60);
  const dzAmb = z - (-82);
  const dAmb = Math.hypot(dxAmb, dzAmb);
  if (dAmb < 56) {
    const t = 1 - dAmb / 56;
    h += t * t * 7.8;
  }

  // Chitrakote basalt plateau cliff behind the waterfall (x < -94 around z = -16)
  const dxCliff = x - (-106);
  const dzCliff = z - (-16);
  const cliffBand = Math.exp(-(dzCliff * dzCliff) / (2 * 26 * 26));
  if (dxCliff < 14) {
    const step = Math.max(0, Math.min(1, (14 - (x + 98)) / 8));
    h += step * cliffBand * 11.4;
  }

  // Tirathgarh canyon cliff (behind south-west pool)
  const dTir = Math.hypot(x - (-79), z - 78);
  if (dTir < 24) {
    const t = 1 - dTir / 24;
    h += t * t * 7.5;
  }

  // Gentle distant rolling horizon hills (no steep bowl wall!)
  const distEdge = Math.hypot(x, z);
  if (distEdge > 134) {
    const rim = Math.min(1, (distEdge - 134) / 72);
    const ridgeNoise = 0.65 + 0.35 * Math.sin(Math.atan2(z, x) * 6.0 + distEdge * 0.03);
    h += rim * rim * 8.5 * ridgeNoise;
  }

  // Carve smooth road leveling
  const road = getRoadFactor(x, z);
  if (road.factor > 0) {
    const roadTarget = Math.min(h, Math.max(0.08, h * 0.65));
    h = h * (1 - road.factor * 0.65) + roadTarget * (road.factor * 0.65);
  }

  // Carve water basins / ponds cleanly below WATER_LEVEL
  const depth = getPondDepth(x, z);
  if (depth > 0) {
    h = Math.min(h, WATER_LEVEL - depth + 0.25);
  }

  return h;
}

export function getRegionAt(x: number, z: number): RegionInfo {
  let best = REGIONS[0];
  let bestScore = Infinity;
  for (let i = 0; i < REGIONS.length; i++) {
    const r = REGIONS[i];
    const d = Math.hypot(x - r.x, z - r.z);
    if (d <= r.radius && d < bestScore) {
      best = r;
      bestScore = d;
    }
  }
  return best;
}
