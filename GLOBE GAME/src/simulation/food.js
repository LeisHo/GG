// Living Globe — food (plant) resources. Phase 4.

import * as THREE from 'three';

const FOOD_TARGET_COUNT = 30;
const FOOD_ENERGY_MIN = 15;
const FOOD_ENERGY_MAX = 30;
const REGEN_INTERVAL_TICKS = 2;

export function createFoodField(grid, scene) {
  const field = {
    items: [], // { cell, energy, mesh }
    ticksSinceRegen: 0,
  };

  for (let i = 0; i < FOOD_TARGET_COUNT; i++) {
    spawnFood(grid, scene, field);
  }

  return field;
}

function randomEmptyCell(grid, field) {
  const occupied = new Set(field.items.map((f) => f.cell));
  let cell;
  let attempts = 0;
  do {
    cell = grid.randomCell();
    attempts++;
  } while (occupied.has(cell) && attempts < 50);
  return cell;
}

function spawnFood(grid, scene, field) {
  addFoodAt(grid, scene, field, randomEmptyCell(grid, field));
}

// Public: drop one food item at a specific cell (used by the FOOD interaction tool).
export function addFoodAt(grid, scene, field, cell) {
  const energy = FOOD_ENERGY_MIN + Math.random() * (FOOD_ENERGY_MAX - FOOD_ENERGY_MIN);

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x113311 })
  );
  const [x, y, z] = grid.positionOf(cell);
  const lift = 1.015;
  mesh.position.set(x * lift, y * lift, z * lift);
  scene.add(mesh);

  field.items.push({ cell, energy, mesh });
}

export function tickFood(grid, scene, field) {
  field.ticksSinceRegen++;
  if (field.ticksSinceRegen >= REGEN_INTERVAL_TICKS && field.items.length < FOOD_TARGET_COUNT) {
    field.ticksSinceRegen = 0;
    spawnFood(grid, scene, field);
  }
}

export function consumeFoodAt(scene, field, cell) {
  const idx = field.items.findIndex((f) => f.cell === cell);
  if (idx === -1) return null;
  const [item] = field.items.splice(idx, 1);
  scene.remove(item.mesh);
  return item.energy;
}
