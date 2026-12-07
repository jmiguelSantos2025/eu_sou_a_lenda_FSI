import { Canvas } from 'excalibur';
import type { EnemyKind } from '../data/enemies';
import type { ItemKind } from '../data/items';
import type { WeaponId } from '../data/weapons';
import type { NpcPalette } from '../data/story';

export type FacingDir = 'up' | 'down' | 'side';

export function pixelGraphic(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): Canvas {
  return new Canvas({ width, height, draw, smoothing: false });
}

export function facingFromVector(x: number, y: number): FacingDir {
  if (Math.abs(x) > Math.abs(y)) return 'side';
  return y < 0 ? 'up' : 'down';
}

const SKIN = '#c99b74';
const SKIN_DARK = '#a97a55';
const HAIR = '#3a2a20';
const JACKET = '#3f4b3a';
const JACKET_LIGHT = '#53624a';
const PANTS = '#2f3540';
const BOOTS = '#1d1d22';
const OUTLINE = '#16161a';

export interface PlayerWalkPose {
  bob: number;
  leftLegY: number;
  leftLegHeight: number;
  rightLegY: number;
  rightLegHeight: number;
  armSwing: number;
}

export function playerWalkPose(frame: number): PlayerWalkPose {
  const step = ((frame % 4) + 4) % 4;
  if (step === 0) {
    return { bob: 0, leftLegY: 13, leftLegHeight: 2, rightLegY: 13, rightLegHeight: 3, armSwing: 0 };
  }
  if (step === 1) {
    return { bob: -1, leftLegY: 12, leftLegHeight: 2, rightLegY: 13, rightLegHeight: 2, armSwing: -1 };
  }
  if (step === 2) {
    return { bob: 0, leftLegY: 13, leftLegHeight: 3, rightLegY: 13, rightLegHeight: 2, armSwing: 0 };
  }
  return { bob: -1, leftLegY: 13, leftLegHeight: 2, rightLegY: 12, rightLegHeight: 2, armSwing: 1 };
}

export interface PlayerAttackPose {
  armReach: number;
  armLift: number;
  flash: boolean;
}

export function playerAttackPose(progress: number): PlayerAttackPose {
  const p = Math.max(0, Math.min(1, progress));
  if (p < 0.33) return { armReach: 1, armLift: -1, flash: false };
  if (p < 0.66) return { armReach: 4, armLift: 0, flash: true };
  return { armReach: 2, armLift: 1, flash: false };
}

export interface PlayerVisual {
  dir: FacingDir;
  flipX: boolean;
  frame: number;
  weapon: WeaponId;
  attacking: boolean;
  hurt: boolean;
  moving: boolean;
  attackProgress: number;
}

function drawPlayerBody(ctx: CanvasRenderingContext2D, visual: PlayerVisual): void {
  const walk = playerWalkPose(visual.frame);
  const legs = visual.moving ? walk : playerWalkPose(0);
  const bob = visual.moving ? walk.bob : visual.frame % 2 === 1 ? -1 : 0;
  const attack = visual.attacking ? playerAttackPose(visual.attackProgress) : null;
  const { dir } = visual;

  ctx.fillStyle = OUTLINE;
  ctx.fillRect(4, 1 + bob, 8, 7);
  ctx.fillStyle = HAIR;
  ctx.fillRect(4, 1 + bob, 8, 3);
  ctx.fillStyle = SKIN;
  ctx.fillRect(5, 3 + bob, 6, 5);
  ctx.fillStyle = SKIN_DARK;
  ctx.fillRect(5, 7 + bob, 6, 1);

  if (dir === 'down') {
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(6, 5 + bob, 1, 1);
    ctx.fillRect(9, 5 + bob, 1, 1);
  } else if (dir === 'up') {
    ctx.fillStyle = HAIR;
    ctx.fillRect(5, 3 + bob, 6, 4);
  } else {
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(9, 5 + bob, 1, 1);
  }

  ctx.fillStyle = JACKET;
  ctx.fillRect(4, 8 + bob, 8, 5);
  ctx.fillStyle = JACKET_LIGHT;
  ctx.fillRect(5, 8 + bob, 2, 4);
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(3, 8 + bob, 1, 4);
  ctx.fillRect(12, 8 + bob, 1, 4);

  if (visual.moving) {
    ctx.fillStyle = SKIN;
    ctx.fillRect(3, 10 + bob + walk.armSwing, 1, 2);
    ctx.fillRect(12, 10 + bob - walk.armSwing, 1, 2);
  }

  ctx.fillStyle = PANTS;
  ctx.fillRect(5, legs.leftLegY, 2, legs.leftLegHeight);
  ctx.fillRect(9, legs.rightLegY, 2, legs.rightLegHeight);
  ctx.fillStyle = BOOTS;
  ctx.fillRect(5, legs.leftLegY + legs.leftLegHeight - 1, 2, 1);
  ctx.fillRect(9, legs.rightLegY + legs.rightLegHeight - 1, 2, 1);

  if (attack) {
    ctx.fillStyle = SKIN;
    if (dir === 'side') ctx.fillRect(11, 8 + bob + attack.armLift, 1 + attack.armReach, 2);
    else if (dir === 'up') ctx.fillRect(7, 4 + bob - attack.armReach, 2, 1 + attack.armReach);
    else ctx.fillRect(10, 11 + bob, 2, 1 + attack.armReach);
  }
}

function drawWeapon(ctx: CanvasRenderingContext2D, visual: PlayerVisual): void {
  if (visual.weapon === 'fists') return;
  const attack = visual.attacking ? playerAttackPose(visual.attackProgress) : null;
  const reach = attack ? attack.armReach : 1;
  const lift = attack ? attack.armLift : 0;
  const bob = visual.moving ? playerWalkPose(visual.frame).bob : visual.frame % 2 === 1 ? -1 : 0;
  ctx.fillStyle = visual.weapon === 'bat' ? '#8a5a2b' : '#6d6d75';
  if (visual.weapon === 'bat') {
    if (visual.dir === 'side') ctx.fillRect(10, 8 + bob + lift, Math.min(6, 4 + reach), 2);
    else if (visual.dir === 'up') ctx.fillRect(8, Math.max(0, 1 + bob - lift), 2, Math.min(8, 6 + reach));
    else ctx.fillRect(10, 12 + bob, 2, Math.min(4, 2 + reach));
  } else {
    if (visual.dir === 'side') ctx.fillRect(11, 8 + bob + lift, Math.min(5, 3 + reach), 2);
    else if (visual.dir === 'up') ctx.fillRect(8, Math.max(0, 2 + bob - lift), 2, Math.min(6, 5 + reach));
    else ctx.fillRect(10, 12 + bob, 2, Math.min(4, 2 + reach));
  }

  if (visual.weapon === 'pistol' && attack?.flash) {
    ctx.fillStyle = '#fff2a8';
    if (visual.dir === 'side') ctx.fillRect(15, 8 + bob + lift, 1, 2);
    else if (visual.dir === 'up') ctx.fillRect(7, Math.max(0, 1 + bob), 3, 2);
    else ctx.fillRect(7, 15 + bob, 3, 1);
  }
}

export function playerGraphic(visual: PlayerVisual): Canvas {
  return pixelGraphic(16, 16, (ctx) => {
    if (visual.flipX) {
      ctx.translate(16, 0);
      ctx.scale(-1, 1);
    }
    drawPlayerBody(ctx, visual);
    drawWeapon(ctx, visual);
    if (visual.hurt) {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(2, 1, 12, 14);
    }
  });
}

export function npcGraphic(palette: NpcPalette, frame: number): Canvas {
  const bob = frame % 2 === 1 ? -1 : 0;
  return pixelGraphic(16, 16, (ctx) => {
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(4, 1 + bob, 8, 7);
    ctx.fillStyle = palette.hair;
    ctx.fillRect(4, 1 + bob, 8, 3);
    ctx.fillStyle = palette.skin;
    ctx.fillRect(5, 3 + bob, 6, 5);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(6, 5 + bob, 1, 1);
    ctx.fillRect(9, 5 + bob, 1, 1);
    ctx.fillStyle = palette.coat;
    ctx.fillRect(4, 8 + bob, 8, 5);
    ctx.fillStyle = palette.coatLight;
    ctx.fillRect(5, 8 + bob, 2, 4);
    ctx.fillStyle = palette.accent;
    ctx.fillRect(4, 8 + bob, 8, 1);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(3, 8 + bob, 1, 4);
    ctx.fillRect(12, 8 + bob, 1, 4);
    ctx.fillStyle = '#2f3540';
    ctx.fillRect(5, 13, 2, 2);
    ctx.fillRect(9, 13, 2, 3);
    ctx.fillStyle = '#1d1d22';
    ctx.fillRect(5, 15, 2, 1);
    ctx.fillRect(9, 15, 2, 1);
  });
}

const ENEMY_BODY: Record<EnemyKind, { skin: string; cloth: string; eye: string }> = {
  small: { skin: '#9aa87a', cloth: '#4a4634', eye: '#c93b2e' },
  base: { skin: '#a89a86', cloth: '#3f3a33', eye: '#d6452f' },
  axe: { skin: '#8f7f74', cloth: '#332b28', eye: '#e05a2b' },
  big: { skin: '#7d6c5e', cloth: '#2f2824', eye: '#ff4d2e' },
};

export function enemyGraphic(
  kind: EnemyKind,
  dir: FacingDir,
  flipX: boolean,
  frame: number,
  sleeping: boolean,
  hurt: boolean,
): Canvas {
  const palette = ENEMY_BODY[kind];
  const step = frame % 2;
  const breath = sleeping ? step : 0;
  return pixelGraphic(16, 16, (ctx) => {
    if (flipX) {
      ctx.translate(16, 0);
      ctx.scale(-1, 1);
    }
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(4, 1 + breath, 8, 8);
    ctx.fillStyle = palette.skin;
    ctx.fillRect(5, 2 + breath, 6, 6);
    ctx.fillStyle = '#2a2a2a';
    ctx.fillRect(4, 1 + breath, 8, 2);
    ctx.fillStyle = palette.cloth;
    ctx.fillRect(4, 8 + breath, 8, 5);
    ctx.fillStyle = palette.skin;
    if (dir === 'side') ctx.fillRect(12, 9 + breath, 2, 4);
    else {
      ctx.fillRect(3, 9 + breath, 1, 4);
      ctx.fillRect(12, 9 + breath, 1, 4);
    }
    if (sleeping) {
      ctx.fillStyle = '#3a3a3a';
      if (dir === 'side') ctx.fillRect(8, 5 + breath, 2, 1);
      else {
        ctx.fillRect(6, 5 + breath, 2, 1);
        ctx.fillRect(9, 5 + breath, 2, 1);
      }
    } else {
      ctx.fillStyle = palette.eye;
      if (dir === 'side') ctx.fillRect(9, 5 + breath, 1, 1);
      else {
        ctx.fillRect(6, 5 + breath, 1, 1);
        ctx.fillRect(9, 5 + breath, 1, 1);
      }
    }
    ctx.fillStyle = palette.skin;
    if (step === 0) {
      ctx.fillRect(5, 13, 2, 2);
      ctx.fillRect(9, 13, 2, 3);
    } else {
      ctx.fillRect(5, 13, 2, 3);
      ctx.fillRect(9, 13, 2, 2);
    }
    if (kind === 'axe') {
      ctx.fillStyle = '#8a8a92';
      ctx.fillRect(13, 7 + breath, 2, 5);
      ctx.fillStyle = '#5a3d22';
      ctx.fillRect(12, 9 + breath, 2, 5);
    }
    if (hurt) {
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillRect(3, 1, 11, 14);
    }
  });
}

const ITEM_COLORS: Record<ItemKind, string> = {
  ammo: '#c9a33a',
  bandage: '#e8e8e8',
  food: '#c46a3a',
  wood: '#8a5a2b',
};

export function pickupGraphic(kind: ItemKind, bob: number): Canvas {
  const color = ITEM_COLORS[kind];
  const y = bob > 0.5 ? 1 : 0;
  return pixelGraphic(12, 12, (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(2, 10, 8, 2);
    ctx.fillStyle = color;
    if (kind === 'ammo') {
      ctx.fillRect(2, 3 + y, 8, 6);
      ctx.fillStyle = '#f0d264';
      ctx.fillRect(3, 4 + y, 2, 4);
      ctx.fillRect(6, 4 + y, 2, 4);
    } else if (kind === 'bandage') {
      ctx.fillRect(3, 2 + y, 6, 8);
      ctx.fillStyle = '#c8402f';
      ctx.fillRect(5, 3 + y, 2, 6);
      ctx.fillRect(4, 5 + y, 4, 2);
    } else if (kind === 'food') {
      ctx.fillRect(3, 3 + y, 6, 7);
      ctx.fillStyle = '#e0c98a';
      ctx.fillRect(4, 5 + y, 4, 3);
    } else {
      ctx.fillRect(2, 4 + y, 8, 2);
      ctx.fillRect(2, 7 + y, 8, 2);
      ctx.fillStyle = '#5c3a1a';
      ctx.fillRect(3, 5 + y, 1, 1);
      ctx.fillRect(8, 8 + y, 1, 1);
    }
  });
}

export function barricadeGraphic(hpRatio: number): Canvas {
  return pixelGraphic(16, 16, (ctx) => {
    ctx.fillStyle = '#6b4a26';
    ctx.fillRect(1, 4, 14, 3);
    ctx.fillRect(1, 9, 14, 3);
    ctx.fillStyle = '#8a6435';
    ctx.fillRect(2, 5, 12, 1);
    ctx.fillRect(2, 10, 12, 1);
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(3, 4, 1, 3);
    ctx.fillRect(11, 9, 1, 3);
    if (hpRatio < 0.5) {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(6, 4, 2, 8);
    }
  });
}

export function projectileGraphic(): Canvas {
  return pixelGraphic(5, 3, (ctx) => {
    ctx.fillStyle = '#f4d76b';
    ctx.fillRect(0, 1, 5, 1);
    ctx.fillStyle = '#fff6c9';
    ctx.fillRect(3, 1, 2, 1);
  });
}

export function treeGraphic(): Canvas {
  return pixelGraphic(16, 24, (ctx) => {
    ctx.fillStyle = '#2a1d14';
    ctx.fillRect(7, 15, 2, 8);
    ctx.fillStyle = '#1d3a25';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillRect(4, 0, 8, 16);
    ctx.fillStyle = '#2f5a36';
    ctx.fillRect(4, 3, 4, 4);
    ctx.fillRect(8, 6, 3, 3);
    ctx.fillStyle = '#3d6e42';
    ctx.fillRect(5, 4, 2, 2);
  });
}

export function lampGraphic(): Canvas {
  return pixelGraphic(16, 32, (ctx) => {
    ctx.fillStyle = 'rgba(201,192,90,0.12)';
    ctx.fillRect(0, 0, 16, 14);
    ctx.fillStyle = '#2b2b30';
    ctx.fillRect(7, 10, 2, 21);
    ctx.fillRect(5, 30, 6, 2);
    ctx.fillStyle = '#c9c05a';
    ctx.fillRect(5, 4, 6, 6);
    ctx.fillStyle = '#f4e9a0';
    ctx.fillRect(6, 5, 4, 3);
  });
}

export function carGraphic(): Canvas {
  return pixelGraphic(28, 16, (ctx) => {
    ctx.fillStyle = '#3a2a2a';
    ctx.fillRect(1, 6, 26, 8);
    ctx.fillStyle = '#5c3a3a';
    ctx.fillRect(2, 5, 24, 7);
    ctx.fillStyle = '#6d4747';
    ctx.fillRect(6, 2, 16, 5);
    ctx.fillStyle = '#8fa3ad';
    ctx.fillRect(8, 3, 5, 3);
    ctx.fillRect(15, 3, 5, 3);
    ctx.fillStyle = '#1d1d22';
    ctx.fillRect(4, 12, 4, 3);
    ctx.fillRect(20, 12, 4, 3);
  });
}

export function nestGraphic(): Canvas {
  return pixelGraphic(16, 16, (ctx) => {
    ctx.fillStyle = '#3d2a2e';
    ctx.fillRect(2, 6, 12, 8);
    ctx.fillStyle = '#4d3438';
    ctx.fillRect(4, 8, 8, 4);
    ctx.fillStyle = '#8a7a6a';
    ctx.fillRect(3, 12, 3, 1);
    ctx.fillRect(10, 11, 3, 1);
    ctx.fillStyle = '#c8402f';
    ctx.fillRect(7, 9, 1, 1);
  });
}

export function particleGraphic(color: string, size = 2): Canvas {
  return pixelGraphic(size, size, (ctx) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, size, size);
  });
}

export function bloodGraphic(): Canvas {
  return pixelGraphic(10, 8, (ctx) => {
    ctx.fillStyle = 'rgba(107,32,32,0.8)';
    ctx.fillRect(1, 2, 8, 5);
    ctx.fillRect(3, 0, 4, 8);
    ctx.fillRect(0, 4, 2, 2);
  });
}
