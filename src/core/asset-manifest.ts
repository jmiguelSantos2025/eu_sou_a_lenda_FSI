export interface AssetEntry {
  key: string;
  path: string;
  kind: 'image' | 'audio';
}

export const ASSET_MANIFEST: Record<string, AssetEntry> = {
  'player.idle': { key: 'player.idle', path: 'assets/player/idle.png', kind: 'image' },
  'enemy.base': { key: 'enemy.base', path: 'assets/enemy/base.png', kind: 'image' },
  'tiles.district': { key: 'tiles.district', path: 'assets/tiles/district.png', kind: 'image' },
  'ui.font': { key: 'ui.font', path: 'assets/ui/font.png', kind: 'image' },
  'sfx.hit': { key: 'sfx.hit', path: 'assets/sfx/hit.wav', kind: 'audio' },
  'music.bgm': { key: 'music.bgm', path: 'music/terror.mp3', kind: 'audio' },
};

export function resolveAsset(key: string): string | null {
  return ASSET_MANIFEST[key]?.path ?? null;
}

export function assetExistsInManifest(key: string): boolean {
  return key in ASSET_MANIFEST;
}
