import test from 'node:test';
import assert from 'node:assert/strict';
import { readControls } from '../js/controls3d.js';

const keys = { up: 0, down: 0, left: 0, right: 0, brake: 0 };
const idle = { start: false, throttle: 0, steer: 0, brake: false };

function gamepad(x, gas, reverse) {
  const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
  buttons[7].value = gas;
  buttons[6].value = reverse;
  return { connected: true, mapping: 'standard', axes: [x, 0, 0, 0], buttons };
}

test('finds a standard pad in a later slot and combines independent controls', () => {
  const pad = gamepad(1, 1, 0);
  const pads = [null, { ...pad, mapping: '' }, pad];
  pad.buttons[0].pressed = true;
  assert.deepEqual(readControls(keys, pads), { ...idle, throttle: 1, steer: 1, brake: true });
  pad.buttons[9].pressed = true;
  assert.equal(readControls(keys, pads).start, true);
});

test('stick and trigger noise stay neutral, then input scales to full travel', () => {
  for (const x of [-0.15, 0, 0.15]) {
    assert.deepEqual(readControls(keys, [gamepad(x, 0.05, 0)]), idle);
  }
  const half = readControls(keys, [gamepad(-0.575, 0, 0.525)]);
  assert.ok(Math.abs(half.steer + 0.5) < 1e-10);
  assert.ok(Math.abs(half.throttle + 0.5) < 1e-10);
});

test('held keys override only their axis and releasing them restores the pad', () => {
  const pad = gamepad(-1, 1, 0);
  const held = { ...keys, right: 1, brake: 1 };
  assert.deepEqual(readControls(held, [pad]), { ...idle, steer: 1, throttle: 1, brake: true });
  assert.deepEqual(readControls(keys, [pad]), { ...idle, steer: -1, throttle: 1 });
  assert.deepEqual(readControls(held, [null]), { ...idle, steer: 1, brake: true });
});

test('disconnect releases only the pad and reconnect reads fresh input', () => {
  const pad = gamepad(-1, 0, 1);
  const pads = [pad];
  const held = { ...keys, up: 1 };
  pad.buttons[0].pressed = true;
  assert.deepEqual(readControls(held, pads), { ...idle, throttle: 1, steer: -1, brake: true });
  pad.connected = false;
  assert.deepEqual(readControls(held, pads), { ...idle, throttle: 1 });
  pad.connected = true;
  pad.buttons[0].pressed = false;
  assert.deepEqual(readControls(keys, pads), { ...idle, throttle: -1, steer: -1 });
});

test('keyboard and touch still work without access to a standard pad', () => {
  const held = { ...keys, down: 1, right: 1, brake: 1 };
  const other = { ...gamepad(-1, 1, 0), mapping: '' };
  other.buttons[9].pressed = true;
  for (const pads of [undefined, [], [null, other]]) {
    assert.deepEqual(readControls(held, pads), { ...idle, throttle: -1, steer: 1, brake: true });
  }
});
