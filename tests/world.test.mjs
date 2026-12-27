import assert from 'node:assert/strict';
import test from 'node:test';
import { GRID, ROAD_EVERY, T, TILE, buildWorld, collideCircle, isRoadTile, rng } from '../js/world.js';

test('rng repeats a seed and stays in [0, 1)', () => {
  const sample = seed => Array.from({ length: 16 }, rng(seed));
  const values = sample(42);
  assert.deepEqual(sample(42), values);
  assert.notDeepEqual(sample(43), values);
  assert.ok(values.every(value => value >= 0 && value < 1));
});

test('a seed reproduces the full world, including scenery and spawn points', () => {
  const world = buildWorld(42);
  assert.deepEqual(buildWorld(42), world);
  assert.notDeepEqual(buildWorld(43).tiles, world.tiles);
});

test('roads run in both directions and match the generated tiles', () => {
  assert.equal(isRoadTile(1, 1), false);
  assert.equal(isRoadTile(ROAD_EVERY, 1), true);
  assert.equal(isRoadTile(1, ROAD_EVERY), true);
  assert.equal(isRoadTile(ROAD_EVERY, ROAD_EVERY), true);

  const { tiles } = buildWorld(42);
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      assert.equal(tiles[y * GRID + x] === T.ROAD, isRoadTile(x, y), `tile (${x}, ${y})`);
    }
  }
});

test('a circle can cross a road but is pushed flush against buildings and trees', () => {
  const tiles = new Uint8Array(GRID * GRID).fill(T.ROAD);
  const world = { tiles };
  const mid = TILE + TILE / 2;
  const radius = 10;
  assert.deepEqual(collideCircle(world, TILE - 4, mid, radius), { x: TILE - 4, y: mid });

  for (const solid of [T.BUILDING, T.TREE]) {
    tiles[GRID + 1] = solid;
    assert.deepEqual(collideCircle(world, TILE - 4, mid, radius), { x: TILE - radius, y: mid });
    assert.deepEqual(collideCircle(world, mid, TILE - 4, radius), { x: mid, y: TILE - radius });
    // A 3-4-5 offset from the corner doubles at radius 10.
    assert.deepEqual(collideCircle(world, TILE - 3, TILE - 4, radius), { x: TILE - 6, y: TILE - 8 });
  }
});
