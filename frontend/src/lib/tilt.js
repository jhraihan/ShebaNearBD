const MAX_DEGREES = 8;

export function tiltHandlers(maxDegrees = MAX_DEGREES) {
  return {
    onPointerMove(event) {
      const box = event.currentTarget.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      event.currentTarget.style.setProperty('--tilt-y', `${(x * maxDegrees).toFixed(2)}deg`);
      event.currentTarget.style.setProperty('--tilt-x', `${(-y * maxDegrees).toFixed(2)}deg`);
    },
    onPointerLeave(event) {
      event.currentTarget.style.setProperty('--tilt-x', '0deg');
      event.currentTarget.style.setProperty('--tilt-y', '0deg');
    },
  };
}
