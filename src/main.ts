import { animateGame, renderer } from './game';
import './menu';
import { totalBiscuitsP } from './menu';
import { totalBiscuits } from './state';

let lastTime = 0;
renderer.setAnimationLoop(() => {
  const delta = Math.min(performance.now() / 1000 - lastTime, 0.1);
  lastTime = performance.now() / 1000;

  totalBiscuitsP.textContent = `Biscuits: ${totalBiscuits.v}`;

  animateGame(delta, lastTime);
});

const bg = document.getElementById('bg') as HTMLAudioElement;

document.body.addEventListener('click', () => {
  bg.play();
});

bg.addEventListener('pause', () => {
  bg.play();
});
