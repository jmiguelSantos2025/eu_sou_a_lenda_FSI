import { Color, DisplayMode, Engine } from 'excalibur';
import { music } from './audio/music';
import { sfx } from './audio/sfx';
import { GameScene } from './scenes/GameScene';
import { VIEW_HEIGHT, VIEW_WIDTH } from './data/config';

const game = new Engine({
  width: VIEW_WIDTH,
  height: VIEW_HEIGHT,
  displayMode: DisplayMode.FitScreen,
  pixelArt: true,
  antialiasing: false,
  snapToPixel: true,
  backgroundColor: Color.fromHex('#0a0d1e'),
  canvasElementId: 'game',
  suppressConsoleBootMessage: true,
});

game.addScene('game', new GameScene());

declare global {
  interface Window {
    euSouALenda?: { game: Engine };
  }
}
window.euSouALenda = { game };

const unlockAudio = (): void => {
  sfx.unlock();
  music.start();
};
window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });

window.addEventListener(
  'keydown',
  (event) => {
    if (event.key === 'F1') event.preventDefault();
  },
  { capture: true },
);

game.start('game').catch((error: unknown) => {
  console.error('Falha ao iniciar o jogo', error);
});
