export const scene = { v: 'menu' };

export const totalBiscuits = { v: 0 };

export function saveBiscuits() {
  localStorage.setItem('biscuits', totalBiscuits.v + '');
}

const loadedBiscuits = localStorage.getItem('biscuits');

if (loadedBiscuits) totalBiscuits.v = parseInt(loadedBiscuits);

export const first = { v: true };
