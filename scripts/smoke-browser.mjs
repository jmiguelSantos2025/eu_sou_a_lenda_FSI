import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium } from 'playwright';

const PORT = 4173;
const URL = `http://localhost:${PORT}/`;

function startPreview() {
  return spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
    stdio: 'ignore',
    shell: process.platform === 'win32',
  });
}

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(URL);
      if (response.ok) return;
    } catch {
      // aguarda o servidor subir
    }
    await sleep(200);
  }
  throw new Error('Vite preview nao respondeu a tempo');
}

async function boot(page) {
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 20000 });
  await page.waitForSelector('canvas#game', { timeout: 10000 });
  await page.waitForTimeout(1200);
  const box = await page.locator('canvas#game').boundingBox();
  if (box) await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(1200);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(900);
}

async function run() {
  if (!existsSync('dist/index.html')) {
    throw new Error('dist/index.html ausente: rode `npm run build` antes do smoke');
  }

  const server = startPreview();
  const errors = [];
  try {
    await waitForServer();
    const browser = await chromium.launch({
      headless: true,
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--no-sandbox',
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
        '--disable-backgrounding-occluded-windows',
        '--disable-frame-rate-limit',
      ],
    });

    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));

    await boot(page);
    const started = await page.evaluate(() => {
      const scene = window.euSouALenda?.game?.currentScene;
      return {
        phase: scene?.phase,
        health: scene?.player?.health?.current,
        enemies: scene?.enemies?.length,
        pickups: scene?.pickups?.length,
      };
    });

    await page.evaluate(() => {
      const scene = window.euSouALenda.game.currentScene;
      scene.clock.update(240);
      scene.clock.update(30);
    });
    await page.waitForTimeout(800);
    const night = await page.evaluate(() => {
      const scene = window.euSouALenda.game.currentScene;
      return {
        phase: scene.clock.phase,
        label: scene.modifiers.label,
        sleeping: scene.enemies.filter((enemy) => enemy.isAsleep).length,
      };
    });

    await page.evaluate(() => {
      const scene = window.euSouALenda.game.currentScene;
      scene.director.update(8);
    });
    await page.waitForTimeout(600);
    const wave = await page.evaluate(() => {
      const scene = window.euSouALenda.game.currentScene;
      return { enemies: scene.enemies.length, waves: scene.director.wavesEmitted };
    });

    await page.evaluate(() => {
      const scene = window.euSouALenda.game.currentScene;
      scene.player.pos.x = 168;
      scene.player.pos.y = 456;
    });
    await page.waitForTimeout(300);
    await page.keyboard.press('KeyE');
    await page.waitForTimeout(300);
    const storyStarted = await page.evaluate(() => {
      const scene = window.euSouALenda.game.currentScene;
      return {
        active: scene.dialogue.active,
        visible: scene.dialogueBox.visible,
        npcs: scene.npcs.length,
      };
    });
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('KeyE');
      await page.waitForTimeout(150);
    }
    const storyEnded = await page.evaluate(() => {
      const scene = window.euSouALenda.game.currentScene;
      return { active: scene.dialogue.active, visible: scene.dialogueBox.visible };
    });

    await page.evaluate(() => {
      const scene = window.euSouALenda.game.currentScene;
      scene.player.pos.x = 376;
      scene.player.pos.y = 488;
    });
    await page.waitForTimeout(400);
    await page.keyboard.press('KeyE');
    await page.waitForTimeout(800);
    const barricade = await page.evaluate(() => {
      const scene = window.euSouALenda.game.currentScene;
      return { count: scene.barricades.size, wood: scene.player.inventory.wood };
    });

    await page.evaluate(() => {
      const scene = window.euSouALenda.game.currentScene;
      scene.player.facing = { x: 1, y: 0 };
      scene.player.setWeapon('bat');
      const enemy = scene.enemies.find((candidate) => !candidate.isDead);
      enemy.pos.x = scene.player.pos.x + 18;
      enemy.pos.y = scene.player.pos.y;
      enemy.health.current = 30;
      enemy.wake();
    });
    await page.keyboard.press('Space');
    await page.waitForTimeout(1600);
    const combat = await page.evaluate(() => {
      const scene = window.euSouALenda.game.currentScene;
      return { kills: scene.kills, playerHealth: scene.player.health.current };
    });

    await page.evaluate(() => {
      const scene = window.euSouALenda.game.currentScene;
      scene.clock.elapsed = scene.clock.totalSeconds - 0.001;
    });
    await page.waitForTimeout(800);
    const victory = await page.evaluate(() => {
      const scene = window.euSouALenda.game.currentScene;
      return { phase: scene.phase, overlay: scene.overlay.graphics.opacity };
    });
    await page.close();

    const defeatPage = await browser.newPage({ viewport: { width: 960, height: 540 } });
    defeatPage.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    defeatPage.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    await boot(defeatPage);
    await defeatPage.evaluate(() => {
      const scene = window.euSouALenda.game.currentScene;
      scene.player.health.current = 0;
    });
    await defeatPage.waitForTimeout(800);
    const defeat = await defeatPage.evaluate(() => {
      const scene = window.euSouALenda.game.currentScene;
      return { phase: scene.phase, overlay: scene.overlay.graphics.opacity };
    });
    await defeatPage.close();
    await browser.close();

    const relevantErrors = errors.filter((text) => !text.includes('favicon'));
    const report = {
      started,
      storyStarted,
      storyEnded,
      night,
      wave,
      barricade,
      combat,
      victory,
      defeat,
      errors: relevantErrors,
    };
    console.log(JSON.stringify(report, null, 2));

    const ok =
      started.phase === 'playing' &&
      started.enemies > 0 &&
      started.pickups > 0 &&
      storyStarted.active &&
      storyStarted.visible &&
      storyStarted.npcs === 4 &&
      !storyEnded.active &&
      !storyEnded.visible &&
      night.phase === 'night' &&
      night.sleeping === 0 &&
      wave.enemies > started.enemies &&
      barricade.count >= 1 &&
      combat.kills >= 1 &&
      victory.phase === 'victory' &&
      victory.overlay === 1 &&
      defeat.phase === 'defeat' &&
      defeat.overlay === 1 &&
      relevantErrors.length === 0;
    if (!ok) throw new Error('Smoke headless falhou nas asserções');
  } finally {
    server.kill('SIGTERM');
  }
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
