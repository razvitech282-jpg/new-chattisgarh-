import type {
  FarmPlotState,
  InventoryState,
  MissionProgress,
  RegionId,
  SaveData,
  VehicleSpec,
  VehicleState,
  VehicleTypeId,
} from './types';
import {
  HOUSE_TIERS,
  MISSIONS,
  VEHICLE_SPECS,
  WATER_LEVEL,
  WORLD_PLAYABLE_RADIUS,
  groundHeightAt,
} from './worldData';

export const FISH_TYPES = [
  { name: 'Rohu', local: 'रोहू मछली', value: 110, stamina: 20 },
  { name: 'Katla', local: 'कतला मछली', value: 140, stamina: 25 },
  { name: 'Bam', local: 'बाम मछली', value: 185, stamina: 30 },
  { name: 'Magur', local: 'मांगुर मछली', value: 155, stamina: 28 },
];

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function clampToWorld(x: number, z: number, margin = 4): { x: number; z: number; hitBoundary: boolean } {
  const maxR = WORLD_PLAYABLE_RADIUS - margin;
  const dist = Math.hypot(x, z);
  if (dist > maxR && dist > 0.0001) {
    const scale = maxR / dist;
    return { x: x * scale, z: z * scale, hitBoundary: true };
  }
  return { x, z, hitBoundary: false };
}

export function isPositionSwimming(x: number, z: number): boolean {
  const gh = groundHeightAt(x, z);
  return gh < WATER_LEVEL - 0.35;
}

export function computeGearLabel(speedMs: number, maxSpeedMs: number): string {
  const abs = Math.abs(speedMs);
  if (abs < 0.35) return 'N';
  if (speedMs < -0.35) return 'R';
  const ratio = abs / Math.max(1, maxSpeedMs);
  if (ratio < 0.22) return '1';
  if (ratio < 0.44) return '2';
  if (ratio < 0.68) return '3';
  if (ratio < 0.88) return '4';
  return '5';
}

export function stepVehiclePhysics(
  vehicle: VehicleState,
  spec: VehicleSpec,
  throttle: number, // -1..1
  steer: number, // -1..1
  braking: boolean,
  dt: number
): { speedKmh: number; collidedBoundary: boolean; outOfFuel: boolean } {
  const hasFuel = spec.category === 'bicycle' || vehicle.fuel > 0.05;
  const effectiveThrottle = hasFuel ? throttle : 0;

  // Acceleration / Drag / Braking
  let speed = vehicle.speed;
  if (braking) {
    const decel = spec.brake * dt;
    if (Math.abs(speed) <= decel) speed = 0;
    else speed -= Math.sign(speed) * decel;
  } else if (Math.abs(effectiveThrottle) > 0.01) {
    const accelFactor = effectiveThrottle > 0 ? spec.accel : spec.accel * 0.62;
    speed += effectiveThrottle * accelFactor * dt;
  } else {
    // Natural rolling resistance
    const drag = Math.exp(-1.6 * dt);
    speed *= drag;
    if (Math.abs(speed) < 0.08) speed = 0;
  }

  // Soft penalty when severely damaged
  const damageMult = vehicle.damage >= 90 ? 0.55 : vehicle.damage >= 60 ? 0.82 : 1;
  const maxFwd = spec.maxSpeed * damageMult;
  const maxRev = -spec.maxSpeed * 0.34;
  speed = clamp(speed, maxRev, maxFwd);

  // Smooth steering
  const targetSteer = steer * 0.55;
  vehicle.steerAngle += (targetSteer - vehicle.steerAngle) * Math.min(1, dt * 8.5);

  const speedFactor = clamp(Math.abs(speed) / 3.5, 0, 1);
  if (speedFactor > 0.02) {
    const dir = speed >= 0 ? 1 : -1;
    vehicle.yaw -= steer * spec.turnRate * speedFactor * dir * dt;
  }

  const dx = Math.sin(vehicle.yaw) * speed * dt;
  const dz = Math.cos(vehicle.yaw) * speed * dt;
  const clamped = clampToWorld(vehicle.x + dx, vehicle.z + dz, 8);
  vehicle.x = clamped.x;
  vehicle.z = clamped.z;
  if (clamped.hitBoundary) {
    speed *= -0.25;
  }

  // Fuel consumption
  if (spec.category !== 'bicycle' && hasFuel) {
    const moved = Math.hypot(dx, dz);
    vehicle.fuel = Math.max(0, vehicle.fuel - moved * spec.fuelBurnPerMeter * (1 + Math.abs(effectiveThrottle) * 0.35));
  }

  // Keep vehicle grounded softly above water or on terrain
  const gh = groundHeightAt(vehicle.x, vehicle.z);
  const waterFloor = spec.category === 'tractor' || spec.category === 'suv' ? WATER_LEVEL - 0.5 : WATER_LEVEL - 0.25;
  vehicle.y = Math.max(gh, waterFloor);
  vehicle.speed = speed;
  vehicle.wheelSpin += (speed / Math.max(0.2, spec.wheelRadius)) * dt;

  // Suspension pitch/roll feel
  const targetPitch = -effectiveThrottle * 0.045 + (braking ? Math.sign(speed) * 0.055 : 0);
  const targetRoll = steer * clamp(Math.abs(speed) / 14, 0, 1) * (spec.category === 'bike' || spec.category === 'bicycle' ? 0.28 : 0.07);
  vehicle.pitch += (targetPitch - vehicle.pitch) * Math.min(1, dt * 7);
  vehicle.roll += (targetRoll - vehicle.roll) * Math.min(1, dt * 7);

  return {
    speedKmh: Math.round(Math.abs(speed) * 3.6),
    collidedBoundary: clamped.hitBoundary,
    outOfFuel: !hasFuel && Math.abs(throttle) > 0.1,
  };
}

export function advanceFarmPlots(plots: FarmPlotState[], dt: number, isRaining: boolean): void {
  for (let i = 0; i < plots.length; i++) {
    const p = plots[i];
    if (p.stage === 'sown' || p.stage === 'growing') {
      if (isRaining) p.watered = true;
      const rate = p.watered ? 0.055 : 0.022;
      p.progress = Math.min(1, p.progress + rate * dt);
      if (p.progress >= 1) {
        p.stage = 'ready';
      } else if (p.progress >= 0.38) {
        p.stage = 'growing';
      }
    }
  }
}

export function interactWithFarmPlot(
  plot: FarmPlotState,
  inventory: InventoryState
): { message: string; harvested: boolean; sown: boolean } {
  if (plot.stage === 'empty') {
    if (inventory.seeds > 0) {
      inventory.seeds -= 1;
      plot.stage = 'sown';
      plot.progress = 0.05;
      plot.watered = true;
      return { message: 'Planted fresh Dhan rice seeds! (धान बो दिया)', harvested: false, sown: true };
    }
    return { message: 'Need Dhan seeds! Buy some at the Chai Stall / Haat.', harvested: false, sown: false };
  }
  if (plot.stage === 'sown' || plot.stage === 'growing') {
    if (!plot.watered) {
      plot.watered = true;
      return { message: 'Irrigated the rice paddy. Growing faster now!', harvested: false, sown: false };
    }
    return { message: `Rice crop growing... ${Math.round(plot.progress * 100)}% ready`, harvested: false, sown: false };
  }
  plot.stage = 'empty';
  plot.progress = 0;
  plot.watered = false;
  inventory.riceSacks += 1;
  return { message: 'Harvested 1 Rice Sack (धान)! Sell at Raipur Mandi.', harvested: true, sown: false };
}

export function sellRiceAtMandi(inventory: InventoryState): { earned: number; sacksSold: number } {
  if (inventory.riceSacks <= 0) return { earned: 0, sacksSold: 0 };
  const sacksSold = inventory.riceSacks;
  const earned = sacksSold * 320;
  inventory.riceSacks = 0;
  return { earned, sacksSold };
}

export function canUpgradeHouse(tier: 1 | 2 | 3, money: number): { ok: boolean; nextTier?: 2 | 3; cost: number; name?: string } {
  if (tier >= 3) return { ok: false, cost: 0 };
  const next = HOUSE_TIERS.find((h) => h.tier === tier + 1);
  if (!next) return { ok: false, cost: 0 };
  return { ok: money >= next.cost, nextTier: next.tier as 2 | 3, cost: next.cost, name: next.name };
}

export function applyMissionEvent(
  missions: MissionProgress[],
  eventType: 'visit' | 'harvest' | 'fish' | 'sell_rice' | 'festival',
  region?: RegionId
): { newlyCompletedIds: string[]; totalReward: number } {
  const newlyCompletedIds: string[] = [];
  let totalReward = 0;

  for (let i = 0; i < MISSIONS.length; i++) {
    const def = MISSIONS[i];
    const prog = missions.find((m) => m.id === def.id);
    if (!prog || prog.completed) continue;
    if (def.targetType !== eventType) continue;
    if (def.targetType === 'visit' && def.targetRegion !== region) continue;

    prog.current = Math.min(def.targetCount, prog.current + 1);
    if (prog.current >= def.targetCount) {
      prog.completed = true;
      newlyCompletedIds.push(def.id);
      totalReward += def.reward;
    }
  }
  return { newlyCompletedIds, totalReward };
}

export function rollCatchFish(seedValue: number): { name: string; local: string; value: number; stamina: number } {
  const idx = Math.abs(Math.floor(seedValue * FISH_TYPES.length)) % FISH_TYPES.length;
  return FISH_TYPES[idx];
}

export function canPurchaseVehicle(specId: VehicleTypeId, money: number, owned: VehicleTypeId[]): { ok: boolean; cost: number } {
  if (owned.includes(specId)) return { ok: false, cost: 0 };
  const spec = VEHICLE_SPECS[specId];
  return { ok: money >= spec.price, cost: spec.price };
}

export function createInitialMissions(): MissionProgress[] {
  return MISSIONS.map((m) => ({ id: m.id, current: 0, completed: false }));
}

export function createDefaultSave(): SaveData {
  return {
    money: 1200,
    inventory: {
      riceSacks: 1,
      fish: 0,
      timber: 1,
      seeds: 3,
      chaiCups: 1,
    },
    houseTier: 1,
    ownedVehicles: ['thar', 'royal_enfield', 'splendor', 'bicycle', 'tractor', 'bus'],
    missions: createInitialMissions(),
    festivalActive: false,
    dayCount: 1,
    timeOfDay: 16.4, // Warm golden afternoon on arrival!
    visitedRegions: ['rajnandgaon'],
  };
}

export function sanitizeSaveData(raw: unknown): SaveData {
  const fallback = createDefaultSave();
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Partial<SaveData>;
  return {
    money: typeof obj.money === 'number' && Number.isFinite(obj.money) ? Math.max(0, Math.round(obj.money)) : fallback.money,
    inventory: {
      riceSacks: Number(obj.inventory?.riceSacks ?? fallback.inventory.riceSacks) || 0,
      fish: Number(obj.inventory?.fish ?? fallback.inventory.fish) || 0,
      timber: Number(obj.inventory?.timber ?? fallback.inventory.timber) || 0,
      seeds: Number(obj.inventory?.seeds ?? fallback.inventory.seeds) || 0,
      chaiCups: Number(obj.inventory?.chaiCups ?? fallback.inventory.chaiCups) || 0,
    },
    houseTier: obj.houseTier === 2 || obj.houseTier === 3 ? obj.houseTier : 1,
    ownedVehicles: Array.isArray(obj.ownedVehicles) && obj.ownedVehicles.length > 0 ? obj.ownedVehicles : fallback.ownedVehicles,
    missions: Array.isArray(obj.missions) && obj.missions.length === MISSIONS.length ? obj.missions : fallback.missions,
    festivalActive: Boolean(obj.festivalActive),
    dayCount: typeof obj.dayCount === 'number' && obj.dayCount >= 1 ? Math.round(obj.dayCount) : 1,
    timeOfDay: typeof obj.timeOfDay === 'number' ? ((obj.timeOfDay % 24) + 24) % 24 : fallback.timeOfDay,
    visitedRegions: Array.isArray(obj.visitedRegions) ? obj.visitedRegions : fallback.visitedRegions,
  };
}
