// Living Globe — trait-based organisms: movement, feeding, reproduction. Phases 3, 5-7.

import * as THREE from 'three';
import { consumeFoodAt } from './food.js';

const PREY_ENERGY_BASE = 12;
const PREY_ENERGY_PER_SIZE = 16;
const REPRODUCTION_COST_FRACTION = 0.5;
const DEFAULT_MUTATION_RATE = 0.075;
const MUTATION_BURST_RADIUS_HOPS = 6;
const MUTATION_BURST_RATE = 0.35;

// Angular size of one grid hop, measured once from the real grid so "vision"
// (radius in hops) converts to an angle without hardcoding a guessed constant.
let hopAngleCache = null;
function hopAngle(grid) {
  if (hopAngleCache === null) {
    hopAngleCache = grid.angularDistance(0, grid.neighborsOf(0)[0]);
  }
  return hopAngleCache;
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function jitter(v, rate) {
  return v * (1 + (Math.random() * 2 - 1) * rate);
}

export function mutateTraits(traits, rate = DEFAULT_MUTATION_RATE) {
  const t = {
    speed: clamp(jitter(traits.speed, rate), 1, 3),
    vision: clamp(jitter(traits.vision, rate), 1.5, 8),
    size: clamp(jitter(traits.size, rate), 0.5, 2.5),
    maxEnergy: clamp(jitter(traits.maxEnergy, rate), 50, 250),
    metabolism: clamp(jitter(traits.metabolism, rate), 0.2, 1.5),
    reproductionRate: clamp(jitter(traits.reproductionRate, rate), 4, 25),
    reproductionThreshold: clamp(jitter(traits.reproductionThreshold, rate), 30, 200),
  };
  t.reproductionThreshold = Math.min(t.reproductionThreshold, t.maxEnergy * 0.9);
  return t;
}

export function spawnOrganism(grid, scene, cell, { traits, diet, color, generation }) {
  const radius = 0.06 + traits.size * 0.025;
  const geometry = diet === 'predator'
    ? new THREE.OctahedronGeometry(radius)
    : new THREE.SphereGeometry(radius, 10, 10);
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.25 })
  );

  const organism = {
    cell,
    diet,
    traits,
    generation,
    energy: traits.maxEnergy * 0.5,
    ticksSinceReproduction: 0,
    alive: true,
    mesh,
  };

  placeOnCell(grid, organism, cell);
  scene.add(mesh);
  return organism;
}

function placeOnCell(grid, organism, cell) {
  organism.cell = cell;
  const [x, y, z] = grid.positionOf(cell);
  const lift = 1.03; // sit slightly above the globe surface so it's not z-fighting
  organism.mesh.position.set(x * lift, y * lift, z * lift);
}

function nearestFoodCell(grid, fromCell, food, visionAngle) {
  let bestCell = null;
  let bestDist = Infinity;
  for (const item of food.items) {
    const dist = grid.angularDistance(fromCell, item.cell);
    if (dist <= visionAngle && dist < bestDist) {
      bestDist = dist;
      bestCell = item.cell;
    }
  }
  return bestCell;
}

function nearestOrganismCell(grid, fromCell, others, visionAngle) {
  let bestCell = null;
  let bestDist = Infinity;
  for (const other of others) {
    if (!other.alive) continue;
    const dist = grid.angularDistance(fromCell, other.cell);
    if (dist <= visionAngle && dist < bestDist) {
      bestDist = dist;
      bestCell = other.cell;
    }
  }
  return bestCell;
}

function bestNeighborToward(grid, fromCell, targetCell, neighbors) {
  let best = fromCell;
  let bestDist = grid.angularDistance(fromCell, targetCell);
  for (const n of neighbors) {
    const d = grid.angularDistance(n, targetCell);
    if (d < bestDist) {
      bestDist = d;
      best = n;
    }
  }
  return best;
}

function bestNeighborAway(grid, fromCell, threatCell, neighbors) {
  let best = fromCell;
  let bestDist = grid.angularDistance(fromCell, threatCell);
  for (const n of neighbors) {
    const d = grid.angularDistance(n, threatCell);
    if (d > bestDist) {
      bestDist = d;
      best = n;
    }
  }
  return best;
}

function stepHerbivore(grid, organism, context) {
  const visionAngle = organism.traits.vision * hopAngle(grid);
  const neighbors = grid.neighborsOf(organism.cell);
  const threatCell = nearestOrganismCell(grid, organism.cell, context.predators, visionAngle);

  let nextCell;
  if (threatCell !== null) {
    nextCell = bestNeighborAway(grid, organism.cell, threatCell, neighbors);
  } else {
    const foodCell = nearestFoodCell(grid, organism.cell, context.food, visionAngle);
    nextCell = foodCell !== null
      ? bestNeighborToward(grid, organism.cell, foodCell, neighbors)
      : neighbors[Math.floor(Math.random() * neighbors.length)];
  }
  placeOnCell(grid, organism, nextCell);
}

function stepPredator(grid, organism, context) {
  const visionAngle = organism.traits.vision * hopAngle(grid);
  const neighbors = grid.neighborsOf(organism.cell);
  const preyCell = nearestOrganismCell(grid, organism.cell, context.herbivores, visionAngle);

  const nextCell = preyCell !== null
    ? bestNeighborToward(grid, organism.cell, preyCell, neighbors)
    : neighbors[Math.floor(Math.random() * neighbors.length)];
  placeOnCell(grid, organism, nextCell);
}

function handleEating(grid, scene, organism, context) {
  if (organism.diet === 'herbivore') {
    const gained = consumeFoodAt(scene, context.food, organism.cell);
    if (gained !== null) {
      organism.energy = Math.min(organism.traits.maxEnergy, organism.energy + gained);
    }
    return;
  }

  const prey = context.herbivores.find((h) => h.alive && h.cell === organism.cell);
  if (prey) {
    prey.alive = false;
    scene.remove(prey.mesh);
    const gained = PREY_ENERGY_BASE + prey.traits.size * PREY_ENERGY_PER_SIZE;
    organism.energy = Math.min(organism.traits.maxEnergy, organism.energy + gained);
  }
}

// Organisms born within a few hops of an active mutation-burst marker mutate
// much harder than normal, so the sandbox's MUTATION tool has a visible effect.
function mutationRateFor(grid, cell, mutationBursts) {
  if (!mutationBursts || mutationBursts.length === 0) return DEFAULT_MUTATION_RATE;
  const burstAngle = MUTATION_BURST_RADIUS_HOPS * hopAngle(grid);
  for (const burst of mutationBursts) {
    if (grid.angularDistance(cell, burst.cell) <= burstAngle) return MUTATION_BURST_RATE;
  }
  return DEFAULT_MUTATION_RATE;
}

function tryReproduce(grid, scene, organism, context) {
  if (organism.energy < organism.traits.reproductionThreshold) return null;
  if (organism.ticksSinceReproduction < organism.traits.reproductionRate) return null;
  if (context.population.length + context.births.length >= context.cap) return null;

  const neighbors = grid.neighborsOf(organism.cell);
  const childCell = neighbors[Math.floor(Math.random() * neighbors.length)];
  const rate = mutationRateFor(grid, childCell, context.mutationBursts);
  const childTraits = mutateTraits(organism.traits, rate);
  const cost = organism.energy * REPRODUCTION_COST_FRACTION;

  organism.energy -= cost;
  organism.ticksSinceReproduction = 0;

  const child = spawnOrganism(grid, scene, childCell, {
    traits: childTraits,
    diet: organism.diet,
    color: organism.mesh.material.color.getHex(),
    generation: organism.generation + 1,
  });
  child.energy = Math.min(childTraits.maxEnergy, cost);
  return child;
}

// Returns a newborn organism if reproduction happened this tick, else null.
export function tickOrganism(grid, scene, organism, context) {
  if (!organism.alive) return null;

  const hops = Math.max(1, Math.min(3, Math.round(organism.traits.speed)));
  for (let i = 0; i < hops && organism.alive; i++) {
    if (organism.diet === 'herbivore') {
      stepHerbivore(grid, organism, context);
    } else {
      stepPredator(grid, organism, context);
    }
  }

  handleEating(grid, scene, organism, context);

  organism.energy -= organism.traits.metabolism;
  organism.ticksSinceReproduction++;

  if (organism.energy <= 0) {
    organism.alive = false;
    scene.remove(organism.mesh);
    return null;
  }

  return tryReproduce(grid, scene, organism, context);
}
