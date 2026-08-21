// Living Globe — sandbox interaction tools: FOOD / SPECIES / MUTATION / REMOVE. Phase 8.
//
// While a tool is active, globe rotation is disabled (zoom stays on) so a
// click/drag on the sphere is unambiguously a tool action, not a rotate
// gesture -- this is what keeps drag-to-rotate from ever misfiring a tool.

import * as THREE from 'three';
import { addFoodAt } from './simulation/food.js';
import { spawnOrganism } from './simulation/organism.js';
import { HERBIVORE, PREDATOR } from './simulation/species.js';

const MUTATION_BURST_DURATION_TICKS = 80;
const REMOVE_HIT_RADIUS_HOPS = 3;

export function setupInteraction({ renderer, camera, globeMesh, controls, grid, scene, state, ui, onStateChange }) {
  const notifyChange = onStateChange || (() => {});
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  let activeTool = null; // 'food' | 'species' | 'mutation' | 'remove' | null
  let speciesToSpawn = 'herbivore';
  let dragging = false;
  let lastPaintedCell = null;

  function setActiveTool(tool) {
    activeTool = activeTool === tool ? null : tool;
    controls.enableRotate = activeTool === null;
    for (const [key, btn] of Object.entries(ui.toolButtons)) {
      btn.classList.toggle('active', key === activeTool);
    }
  }

  ui.toolButtons.food.addEventListener('click', () => setActiveTool('food'));
  ui.toolButtons.species.addEventListener('click', () => setActiveTool('species'));
  ui.toolButtons.mutation.addEventListener('click', () => setActiveTool('mutation'));
  ui.toolButtons.remove.addEventListener('click', () => setActiveTool('remove'));

  ui.speciesToggle.addEventListener('click', () => {
    speciesToSpawn = speciesToSpawn === 'herbivore' ? 'predator' : 'herbivore';
    ui.speciesToggle.textContent = speciesToSpawn === 'herbivore' ? 'Herbivore' : 'Predator';
  });

  function cellFromEvent(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObject(globeMesh, false)[0];
    return hit ? grid.cellAt(hit.point) : null;
  }

  function spawnSpeciesAt(cell) {
    if (state.population.length >= state.cap) return;
    const species = speciesToSpawn === 'herbivore' ? HERBIVORE : PREDATOR;
    const organism = spawnOrganism(grid, scene, cell, {
      traits: { ...species.baseTraits },
      diet: species.diet,
      color: species.color,
      generation: 1,
    });
    organism.energy = species.startingEnergy;
    state.population.push(organism);
    notifyChange();
  }

  function spawnMutationBurst(cell) {
    const [x, y, z] = grid.positionOf(cell);
    const marker = new THREE.Mesh(
      new THREE.RingGeometry(0.175, 0.25, 24),
      new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.7, side: THREE.DoubleSide })
    );
    const lift = 1.05;
    marker.position.set(x * lift, y * lift, z * lift);
    marker.lookAt(0, 0, 0);
    scene.add(marker);

    state.mutationBursts.push({
      cell,
      expiresAtTick: state.tick + MUTATION_BURST_DURATION_TICKS,
      marker,
    });
  }

  function removeNearestOrganism(cell) {
    const hitAngle = REMOVE_HIT_RADIUS_HOPS * grid.angularDistance(0, grid.neighborsOf(0)[0]);
    let best = null;
    let bestDist = Infinity;
    for (const o of state.population) {
      if (!o.alive) continue;
      const dist = grid.angularDistance(o.cell, cell);
      if (dist < bestDist) {
        bestDist = dist;
        best = o;
      }
    }
    if (best && bestDist <= hitAngle) {
      best.alive = false;
      scene.remove(best.mesh);
      // state.population is otherwise only ever the current alive set (the tick
      // loop filters dead organisms out at the end of every tick) -- splice
      // immediately here too, since this happens between ticks, not inside one.
      const idx = state.population.indexOf(best);
      if (idx !== -1) state.population.splice(idx, 1);
      notifyChange();
    }
  }

  function applyTool(cell, isFirst) {
    if (activeTool === 'food') {
      if (cell === lastPaintedCell) return;
      lastPaintedCell = cell;
      addFoodAt(grid, scene, state.food, cell);
    } else if (activeTool === 'species' && isFirst) {
      spawnSpeciesAt(cell);
    } else if (activeTool === 'mutation' && isFirst) {
      spawnMutationBurst(cell);
    } else if (activeTool === 'remove' && isFirst) {
      removeNearestOrganism(cell);
    }
  }

  const canvas = renderer.domElement;

  canvas.addEventListener('pointerdown', (e) => {
    if (!activeTool) return;
    dragging = true;
    lastPaintedCell = null;
    const cell = cellFromEvent(e);
    if (cell !== null) applyTool(cell, true);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!dragging || activeTool !== 'food') return;
    const cell = cellFromEvent(e);
    if (cell !== null) applyTool(cell, false);
  });

  window.addEventListener('pointerup', () => {
    dragging = false;
    lastPaintedCell = null;
  });
}
