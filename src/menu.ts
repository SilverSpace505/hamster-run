import { resetGame } from './game';
import { scene } from './state';

export const totalBiscuitsP = document.getElementById(
  'totalBiscuits',
) as HTMLParagraphElement;

export const menuDiv = document.getElementById('menu') as HTMLDivElement;

const gameDiv = document.getElementById('game') as HTMLDivElement;

const playBtn = document.getElementById('playBtn') as HTMLButtonElement;

playBtn.onclick = () => {
  scene.v = 'game';
  playBtn.blur();
  menuDiv.style.opacity = '0';
  gameDiv.style.opacity = '1';
  menuDiv.style.pointerEvents = 'none';
  resetGame();
};
