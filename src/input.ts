export const keys: Record<string, boolean> = {};

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
});

window.addEventListener('keyup', (e) => {
  delete keys[e.code];
});

window.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    for (const key in keys) {
      delete keys[key];
    }
  }
});
