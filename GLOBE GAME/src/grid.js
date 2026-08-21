// Living Globe — discrete spherical grid (cells, neighbors, coordinate mapping). Phase 2.
//
// Geodesic (icosphere-subdivided) grid, not lat/lon, so cell size/shape stays
// roughly uniform across the whole sphere including the poles.

const PHI = (1 + Math.sqrt(5)) / 2;

function normalize(v) {
  const len = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / len, v[1] / len, v[2] / len];
}

function icosahedron() {
  const verts = [
    [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
    [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
    [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
  ].map(normalize);

  const faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];

  return { verts, faces };
}

function subdivide(verts, faces) {
  const newVerts = verts.slice();
  const newFaces = [];
  const midCache = new Map();

  function midpoint(a, b) {
    const key = a < b ? `${a}_${b}` : `${b}_${a}`;
    if (midCache.has(key)) return midCache.get(key);
    const va = newVerts[a], vb = newVerts[b];
    const mid = normalize([
      (va[0] + vb[0]) / 2,
      (va[1] + vb[1]) / 2,
      (va[2] + vb[2]) / 2,
    ]);
    const idx = newVerts.length;
    newVerts.push(mid);
    midCache.set(key, idx);
    return idx;
  }

  for (const [a, b, c] of faces) {
    const ab = midpoint(a, b);
    const bc = midpoint(b, c);
    const ca = midpoint(c, a);
    newFaces.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
  }

  return { verts: newVerts, faces: newFaces };
}

// subdivisions=3 -> 642 cells, a good density for a single-organism prototype.
export function buildGrid(subdivisions = 3, radius = 1) {
  let { verts, faces } = icosahedron();
  for (let i = 0; i < subdivisions; i++) {
    ({ verts, faces } = subdivide(verts, faces));
  }

  const cellCount = verts.length;
  const positions = verts.map(([x, y, z]) => [x * radius, y * radius, z * radius]);

  const neighborSets = Array.from({ length: cellCount }, () => new Set());
  for (const [a, b, c] of faces) {
    neighborSets[a].add(b); neighborSets[a].add(c);
    neighborSets[b].add(a); neighborSets[b].add(c);
    neighborSets[c].add(a); neighborSets[c].add(b);
  }
  const neighbors = neighborSets.map((s) => Array.from(s));

  function neighborsOf(cellIndex) {
    return neighbors[cellIndex];
  }

  function positionOf(cellIndex) {
    return positions[cellIndex];
  }

  // Nearest cell to an arbitrary 3D point: all cell directions are unit
  // vectors, so the max dot product is the closest point on the sphere.
  function cellAt(point) {
    const px = point.x ?? point[0];
    const py = point.y ?? point[1];
    const pz = point.z ?? point[2];
    const p = normalize([px, py, pz]);
    let best = -Infinity;
    let bestIdx = 0;
    for (let i = 0; i < cellCount; i++) {
      const v = verts[i];
      const dot = p[0] * v[0] + p[1] * v[1] + p[2] * v[2];
      if (dot > best) {
        best = dot;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function randomCell() {
    return Math.floor(Math.random() * cellCount);
  }

  function angularDistance(a, b) {
    const va = verts[a];
    const vb = verts[b];
    const dot = Math.min(1, Math.max(-1, va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2]));
    return Math.acos(dot);
  }

  return {
    cellCount,
    radius,
    positions,
    verts,
    faces,
    neighborsOf,
    positionOf,
    cellAt,
    randomCell,
    angularDistance,
  };
}
