// Ignore stick drift and trigger noise, then scale the remaining travel to full input.
function deadZone(value, threshold) {
  if (Math.abs(value) <= threshold) return 0;
  return (value - Math.sign(value) * threshold) / (1 - threshold);
}

export function readControls(keys, pads) {
  const pad = pads?.find(p => p?.connected && p.mapping === 'standard');
  const stick = deadZone(pad?.axes[0] || 0, 0.15);
  const gas = deadZone(pad?.buttons[7]?.value || 0, 0.05);
  const reverse = deadZone(pad?.buttons[6]?.value || 0, 0.05);

  // Held keys and touch buttons take priority on their own axis. Never latch pad input.
  return {
    start: !!pad?.buttons[9]?.pressed,
    throttle: keys.up ? 1 : keys.down ? -1 : gas - reverse,
    steer: keys.left || keys.right ? keys.right - keys.left : stick,
    brake: !!(keys.brake || pad?.buttons[0]?.pressed),
  };
}
