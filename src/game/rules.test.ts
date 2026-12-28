import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceFarmPlots,
  applyMissionEvent,
  canUpgradeHouse,
  computeGearLabel,
  createDefaultSave,
  createInitialMissions,
  interactWithFarmPlot,
  isPositionSwimming,
  sanitizeSaveData,
  sellRiceAtMandi,
  stepVehiclePhysics,
} from './rules';
import { VEHICLE_SPECS, WATER_LEVEL, getPondDepth, getRegionAt, groundHeightAt } from './worldData';
import type { FarmPlotState, VehicleState } from './types';

test('village hub terrain stays dry, flat, and grounded around spawn', () => {
  const h = groundHeightAt(0, 0);
  assert.ok(h > WATER_LEVEL, `Expected dry spawn terrain, got ${h}`);
  assert.ok(Math.abs(h) < 1.2, `Expected gentle flat hub terrain, got ${h}`);
  assert.equal(getRegionAt(0, 0).id, 'rajnandgaon');
});

test('ponds and Chitrakote waterfall pool are recessed below water level', () => {
  assert.ok(getPondDepth(24, 22) > 1.0);
  assert.equal(isPositionSwimming(24, 22), true);
  assert.equal(isPositionSwimming(-82, -16), true);
  assert.equal(getRegionAt(-76, -16).id, 'chitrakote');
  assert.equal(getRegionAt(80, 14).id, 'sirpur');
  assert.equal(getRegionAt(6, 74).id, 'bastar');
});

test('vehicle physics accelerate, consume fuel, clamp speed, and bounce at boundary', () => {
  const spec = VEHICLE_SPECS.thar;
  const state: VehicleState = {
    id: 'test_thar',
    specId: 'thar',
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    speed: 0,
    steerAngle: 0,
    fuel: 20,
    damage: 0,
    owned: true,
    headlightsOn: false,
    pitch: 0,
    roll: 0,
    wheelSpin: 0,
  };

  for (let i = 0; i < 60; i++) {
    stepVehiclePhysics(state, spec, 1, 0, false, 0.05);
  }
  assert.ok(state.speed > 10 && state.speed <= spec.maxSpeed);
  assert.ok(state.fuel < 20, 'Fuel must decrease while driving');
  assert.ok(state.z > 5, 'Vehicle should move forward along +Z yaw=0');
  assert.notEqual(computeGearLabel(state.speed, spec.maxSpeed), 'N');

  // Boundary clamp test
  state.x = 136;
  state.z = 0;
  state.yaw = Math.PI / 2;
  const res = stepVehiclePhysics(state, spec, 1, 0, false, 0.1);
  assert.equal(res.collidedBoundary, true);
  assert.ok(Math.hypot(state.x, state.z) <= 132);
});

test('bicycle requires zero fuel while moving', () => {
  const spec = VEHICLE_SPECS.bicycle;
  const state: VehicleState = {
    id: 'bike',
    specId: 'bicycle',
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    speed: 0,
    steerAngle: 0,
    fuel: 100,
    damage: 0,
    owned: true,
    headlightsOn: false,
    pitch: 0,
    roll: 0,
    wheelSpin: 0,
  };
  for (let i = 0; i < 30; i++) {
    stepVehiclePhysics(state, spec, 1, 0, false, 0.05);
  }
  assert.equal(state.fuel, 100);
  assert.ok(state.speed > 2);
});

test('rice farming cycle sows, grows, harvests, and sells at mandi', () => {
  const plot: FarmPlotState = { id: 'f1', x: -16, z: 18, stage: 'empty', progress: 0, watered: false };
  const inv = { riceSacks: 0, fish: 0, timber: 0, seeds: 2, chaiCups: 0 };

  const sow = interactWithFarmPlot(plot, inv);
  assert.equal(sow.sown, true);
  assert.equal(inv.seeds, 1);
  assert.equal(plot.stage, 'sown');

  advanceFarmPlots([plot], 25, true);
  assert.equal(plot.stage, 'ready');

  const harvest = interactWithFarmPlot(plot, inv);
  assert.equal(harvest.harvested, true);
  assert.equal(inv.riceSacks, 1);
  assert.equal(plot.stage, 'empty');

  const sale = sellRiceAtMandi(inv);
  assert.equal(sale.sacksSold, 1);
  assert.equal(sale.earned, 320);
  assert.equal(inv.riceSacks, 0);
});

test('missions advance and award rupees upon completion', () => {
  const missions = createInitialMissions();
  const visit = applyMissionEvent(missions, 'visit', 'chitrakote');
  assert.deepEqual(visit.newlyCompletedIds, ['m_chitrakote']);
  assert.equal(visit.totalReward, 400);

  // Duplicate visit should not double-reward
  const visitAgain = applyMissionEvent(missions, 'visit', 'chitrakote');
  assert.equal(visitAgain.totalReward, 0);

  // Multi-count mission
  const h1 = applyMissionEvent(missions, 'harvest');
  assert.equal(h1.totalReward, 0);
  const h2 = applyMissionEvent(missions, 'harvest');
  assert.deepEqual(h2.newlyCompletedIds, ['m_harvest']);
  assert.equal(h2.totalReward, 500);
});

test('house upgrades and save sanitization enforce valid ranges', () => {
  assert.equal(canUpgradeHouse(1, 500).ok, false);
  assert.equal(canUpgradeHouse(1, 1000).ok, true);
  assert.equal(canUpgradeHouse(3, 99999).ok, false);

  const badSave = sanitizeSaveData({ money: -500, houseTier: 99, timeOfDay: 30 });
  assert.equal(badSave.money, 0);
  assert.equal(badSave.houseTier, 1);
  assert.equal(badSave.timeOfDay, 6);
  assert.ok(createDefaultSave().ownedVehicles.includes('thar'));
});
