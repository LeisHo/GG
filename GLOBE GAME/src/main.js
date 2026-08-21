// Living Globe — app bootstrap and render loop.

import * as THREE from 'three';
import { createGlobe, GLOBE_RADIUS } from './globe.js';
import { buildGrid } from './grid.js';
import { tickOrganism } from './simulation/organism.js';
import { seedPopulation } from './simulation/species.js';
import { createFoodField, tickFood } from './simulation/food.js';
import { setupInteraction } from './interaction.js';

const POP_CAP = 1000;
const HERBIVORE_SEED = 40;
const PREDATOR_SEED = 6;
const BASE_TICK_MS = 400; // sim pace at 1x
const MAX_TICKS_PER_FRAME = 40; // safety cap so a stalled/backgrounded tab can't burst-catch-up forever

const container = document.getElementById('app');
const { scene, camera, renderer, controls, globeMesh, render } = createGlobe(container);

const grid = buildGrid(4, GLOBE_RADIUS); // subdivision 3->4: 642->2562 cells, the nearest achievable step toward "3x denser" (each level is a fixed ~4x jump)

// Faint wireframe overlay so the discrete geodesic grid is visible on the globe.
const gridGeometry = new THREE.BufferGeometry();
const gridPositions = new Float32Array(grid.verts.length * 3);
grid.verts.forEach(([x, y, z], i) => {
  gridPositions[i * 3] = x * GLOBE_RADIUS * 1.002;
  gridPositions[i * 3 + 1] = y * GLOBE_RADIUS * 1.002;
  gridPositions[i * 3 + 2] = z * GLOBE_RADIUS * 1.002;
});
gridGeometry.setAttribute('position', new THREE.BufferAttribute(gridPositions, 3));
gridGeometry.setIndex(grid.faces.flat());
const wireframe = new THREE.LineSegments(
  new THREE.WireframeGeometry(gridGeometry),
  new THREE.LineBasicMaterial({ color: 0x2a6f8f, transparent: true, opacity: 0.25 })
);
scene.add(wireframe);

const state = {
  population: seedPopulation(grid, scene, HERBIVORE_SEED, PREDATOR_SEED),
  food: createFoodField(grid, scene),
  mutationBursts: [],
  tick: 0,
  cap: POP_CAP,
};

let playing = true;
let speedMultiplier = 1;

const playPauseBtn = document.getElementById('play-pause');
const statsReadout = document.getElementById('stats-readout');
const tickReadout = document.getElementById('tick-readout');
const speedButtons = Array.from(document.querySelectorAll('.speed-btn'));

playPauseBtn.addEventListener('click', () => {
  playing = !playing;
  playPauseBtn.textContent = playing ? 'Pause' : 'Play';
});

speedButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    speedMultiplier = Number(btn.dataset.speed);
    speedButtons.forEach((b) => b.classList.toggle('active', b === btn));
  });
});

function updateReadout() {
  const population = state.population;
  const herbivoreCount = population.reduce((n, o) => n + (o.diet === 'herbivore' ? 1 : 0), 0);
  const predatorCount = population.reduce((n, o) => n + (o.diet === 'predator' ? 1 : 0), 0);
  const speciesCount = (herbivoreCount > 0 ? 1 : 0) + (predatorCount > 0 ? 1 : 0);
  const maxGen = population.reduce((m, o) => Math.max(m, o.generation), 1);
  statsReadout.textContent =
    `Gen ${maxGen} · ${population.length} organisms (${herbivoreCount}H / ${predatorCount}P) · ${speciesCount} species`;
  tickReadout.textContent = `Tick: ${state.tick}`;
}
updateReadout();

function expireMutationBursts() {
  const active = [];
  for (const burst of state.mutationBursts) {
    if (state.tick >= burst.expiresAtTick) {
      scene.remove(burst.marker);
    } else {
      active.push(burst);
    }
  }
  state.mutationBursts = active;
}

function runSimTick() {
  expireMutationBursts();

  const population = state.population;
  const herbivores = population.filter((o) => o.diet === 'herbivore' && o.alive);
  const predators = population.filter((o) => o.diet === 'predator' && o.alive);
  const context = {
    food: state.food,
    herbivores,
    predators,
    population,
    births: [],
    cap: POP_CAP,
    mutationBursts: state.mutationBursts,
  };

  for (const organism of population) {
    const child = tickOrganism(grid, scene, organism, context);
    if (child) context.births.push(child);
  }

  state.population = population.filter((o) => o.alive).concat(context.births);
  tickFood(grid, scene, state.food);
  state.tick++;
}

setupInteraction({
  renderer,
  camera,
  globeMesh,
  controls,
  grid,
  scene,
  state,
  ui: {
    toolButtons: {
      food: document.getElementById('tool-food'),
      species: document.getElementById('tool-species'),
      mutation: document.getElementById('tool-mutation'),
      remove: document.getElementById('tool-remove'),
    },
    speciesToggle: document.getElementById('species-toggle'),
  },
  onStateChange: updateReadout,
});

// Debug hook for testing/automation only -- not part of the sim itself.
window.__livingGlobe = { state, grid, camera, controls };

let lastFrameTime = performance.now();
let tickAccumulator = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = now - lastFrameTime;
  lastFrameTime = now;

  if (playing) {
    tickAccumulator += dt * speedMultiplier;
    let ticksThisFrame = 0;
    while (tickAccumulator >= BASE_TICK_MS && ticksThisFrame < MAX_TICKS_PER_FRAME) {
      runSimTick();
      tickAccumulator -= BASE_TICK_MS;
      ticksThisFrame++;
    }
    if (ticksThisFrame > 0) updateReadout();
  }

  render();
}
requestAnimationFrame(animate);
