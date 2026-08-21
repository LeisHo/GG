# Living Globe

## 1. Project Overview

Create a small, experimental browser game/simulation built around an interactive 3D globe.

The project is primarily for fun and exploration. It should not become a large data-driven application like WikiGlobe. There is no need for live external data, databases, complicated backend infrastructure, or real-world geographic information.

The globe is essentially the game board. Underneath the visual globe is a discrete spherical grid that organisms can occupy and move across.

The central idea is to create a miniature, evolving ecosystem that the user can watch, manipulate, and experiment with.

The inspiration comes from four related ideas:

- Evolution simulation
- Predator vs. prey
- A simple food chain
- An interactive mutation/environment sandbox

The simulation should rely primarily on simple deterministic rules, lightweight calculations, randomness, and emergent behavior, rather than AI/ML.

## 2. The Core Simulation

The globe should contain a spherical grid.

The exact grid implementation can be determined during development, but conceptually every location on the globe corresponds to a discrete cell or small area that organisms can occupy.

The simulation operates in ticks.

Each tick, organisms can:

1. Perceive their surroundings
2. Decide where to move
3. Move across the spherical grid
4. Search for food or prey
5. Consume resources
6. Lose energy through metabolism
7. Interact with other organisms
8. Reproduce if conditions are satisfied
9. Pass traits to offspring
10. Potentially mutate those traits
11. Die if they run out of energy or are killed

The goal is not to create sophisticated artificial intelligence. Individual organisms should use relatively simple behavioral rules.

The interesting behavior should emerge from many simple organisms interacting over time.

## 3. Organisms

Initially, keep the number of species small.

A useful starting ecosystem could contain:

### Plants / Food

Stationary resources that periodically regenerate. They provide energy to herbivores.

### Herbivores / Prey

Move around the globe looking for food. Their priorities could be roughly:

1. Find food
2. Move toward food
3. Avoid nearby predators
4. Reproduce when sufficiently healthy

### Predators

Search for prey. Their priorities could be:

1. Detect prey
2. Chase prey
3. Eat prey
4. Reproduce when sufficiently healthy

Additional species can be added later, but the first version should remain simple.

## 4. Evolution

Each organism should have a small collection of numerical traits.

Possible traits:

- Speed
- Vision/range
- Size
- Maximum energy
- Metabolism
- Reproduction threshold
- Reproduction rate
- Aggression
- Turning/movement behavior
- Detection/avoidance ability

Offspring inherit their parent's traits with small random mutations.

Example:

Parent:
```
Speed:       6.2
Vision:      11
Size:        4.8
Metabolism:  0.42
Aggression:  0.63
```

Child:
```
Speed:       6.4
Vision:      10
Size:        4.9
Metabolism:  0.40
Aggression:  0.67
```

The goal is not to implement scientifically accurate evolution. The goal is to create a system where successful traits become more common over many generations.

## 5. Predator / Prey Dynamics

Predator and prey populations should influence each other.

More prey → more food available to predators → predator population increases.
More predators → prey population decreases.
Less prey → predators struggle to reproduce → predator population decreases.
Less predation → prey population recovers.

This should create naturally changing population dynamics without requiring scripted events. Ideally, the user can simply start the simulation and watch these relationships emerge.

## 6. Food Chain

The initial food chain should remain simple: Plants → Herbivores → Predators.

Plants regenerate. Herbivores consume plants. Predators consume herbivores. Each organism has an energy budget. Energy is gained through eating and lost through movement/metabolism. Reproduction requires sufficient energy.

This creates a simple ecological constraint where organisms cannot grow indefinitely.

## 7. Mutation Sandbox

The user should be able to interfere with the simulation. The user is essentially an observer/controller rather than a traditional player.

Possible interactions:

- **Add Food** — click or drag across the globe to create additional food. This should cause organisms to converge on the area.
- **Modify Environment** — paint regions of the globe with different environmental properties (Fertile, Barren, Hot, Cold, Poisonous, High-resource, Low-resource). The first implementation does not need physically realistic environmental simulation.
- **Introduce Species** — click a location on the globe and introduce a new organism/species. The user should be able to choose a basic organism type and perhaps adjust its starting traits.
- **Mutation Burst** — temporarily increase mutation rates to deliberately destabilize the evolutionary system.
- **Remove Organisms** — allow the user to click an organism or species and remove it.

## 8. Time Control

Time should be one of the major controls.

Provide Play / Pause and several simulation speeds such as 1× / 5× / 25× / 100×.

The simulation should also display something like:

```
Generation 428
1,247 organisms
3 species
```

## 9. Globe Interaction

The globe should be the primary interface. Avoid turning the project into a dashboard with the globe buried behind UI.

The user should be able to: rotate the globe, zoom in/out, click organisms, click/drag to add food, paint environments, introduce species, inspect populations, pause the simulation, change simulation speed.

## 10. Organism Visualization

Organisms can initially be represented very simply. A snake/worm-like organism could consist of a chain of connected spherical/grid cells, allowing organisms to visibly grow as they consume food.

The organisms do not necessarily need to look biologically realistic. A stylized glowing or low-poly appearance could work very well.

## 11. UI / UX

Keep the interface minimal. Globe occupies most of the screen; a small control bar sits along the bottom (Play/pause, speed, generation/population stats). Compact tool buttons (FOOD / ENVIRONMENT / MUTATION / + SPECIES) put the user into an interaction mode.

## 12. Organism / Species Inspector

Clicking an organism should open a small info panel: population, generation, trait bars, food eaten, kills, offspring.

## 13. Evolution History

A small timeline/statistics area could eventually show population changes over time (predator/herbivore/plant counts, species count). Scrubbing through history is a later-version feature, not required for the first prototype.

## 14. Visual Modes

Optional overlays/toggles: Life, Food, Environment, Territory, Evolution.

## 15. Technical Approach

Keep the project deliberately lightweight.

```
Browser
│
├── 3D globe renderer
│
├── Spherical grid
│
├── Simulation engine
│   ├── Organisms
│   ├── Food
│   ├── Environment
│   ├── Movement
│   ├── Eating
│   ├── Combat
│   ├── Reproduction
│   └── Mutation
│
└── UI / interaction layer
```

Runs locally in the browser. No backend, no external live data, no database.

## 16. Development Phases

1. **Globe** — interactive 3D globe + spherical coordinate/grid system.
2. **Grid** — discrete spherical grid; verify movement between neighboring cells.
3. **One organism** — a single simple organism moving naturally across the surface.
4. **Food** — organism seeks and consumes food.
5. **Reproduction** — successful organisms reproduce.
6. **Multiple species** — herbivores and predators.
7. **Evolution** — inherited traits and mutations.
8. **Environmental interaction** — food painting, environmental zones, mutation controls, species introduction.
9. **UI polish** — inspectors, statistics, controls, visual modes, animation.

Build in this order — the simulation should become interesting before the project becomes complicated.

## 17. What Success Looks Like

A small interactive digital terrarium. The user presses PLAY, organisms move/eat/reproduce, predators chase prey, populations rise and fall, traits slowly change. The user can interfere (dump food, introduce a predator, poison a region, spike mutation) and see unpredictable emergent results. No traditional win condition — the simulation itself is the toy.

## 18. Overall Design Philosophy

Keep the mechanics simple, visible, local, and emergent. No complicated AI system. No unnecessary backend infrastructure. Do not import WikiGlobe's data acquisition architecture. The globe is the visual/game surface; the spherical grid is the underlying mechanical system. The ideal result looks impressive but is built from a relatively small collection of understandable rules.
