export type WeaponId = 'fists' | 'bat' | 'pistol';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  damage: number;
  range: number;
  cooldown: number;
  arcCos: number;
  ammoPerShot: number;
  projectileSpeed: number;
  noiseRadius: number;
  knockback: number;
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  fists: {
    id: 'fists',
    name: 'Punhos',
    damage: 12,
    range: 20,
    cooldown: 0.32,
    arcCos: 0.35,
    ammoPerShot: 0,
    projectileSpeed: 0,
    noiseRadius: 40,
    knockback: 10,
  },
  bat: {
    id: 'bat',
    name: 'Taco',
    damage: 30,
    range: 30,
    cooldown: 0.55,
    arcCos: 0.15,
    ammoPerShot: 0,
    projectileSpeed: 0,
    noiseRadius: 70,
    knockback: 24,
  },
  pistol: {
    id: 'pistol',
    name: 'Pistola',
    damage: 45,
    range: 220,
    cooldown: 0.42,
    arcCos: 0.9,
    ammoPerShot: 1,
    projectileSpeed: 230,
    noiseRadius: 130,
    knockback: 14,
  },
};

export const WEAPON_ORDER: readonly WeaponId[] = ['fists', 'bat', 'pistol'];
