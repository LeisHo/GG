// Living Globe — herbivore/predator species definitions and population seeding. Phases 6-7.

import { spawnOrganism, mutateTraits } from './organism.js';

export const HERBIVORE = {
  diet: 'herbivore',
  color: 0xffe066,
  startingEnergy: 60,
  baseTraits: {
    speed: 1,
    vision: 3.5,
    size: 1,
    maxEnergy: 120,
    metabolism: 0.5,
    reproductionRate: 6,
    reproductionThreshold: 65,
  },
};

export const PREDATOR = {
  diet: 'predator',
  color: 0xef4444,
  startingEnergy: 80,
  baseTraits: {
    speed: 1.3,
    vision: 4,
    size: 1.4,
    maxEnergy: 150,
    metabolism: 0.8,
    reproductionRate: 20,
    reproductionThreshold: 150,
  },
};

function seedOne(grid, scene, species) {
  const traits = mutateTraits(species.baseTraits, 0.15); // a little starting diversity to evolve from
  const organism = spawnOrganism(grid, scene, grid.randomCell(), {
    traits,
    diet: species.diet,
    color: species.color,
    generation: 1,
  });
  organism.energy = species.startingEnergy;
  return organism;
}

export function seedPopulation(grid, scene, herbivoreCount, predatorCount) {
  const population = [];
  for (let i = 0; i < herbivoreCount; i++) population.push(seedOne(grid, scene, HERBIVORE));
  for (let i = 0; i < predatorCount; i++) population.push(seedOne(grid, scene, PREDATOR));
  return population;
}
