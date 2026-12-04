export const TILE_SIZE = 16;
export const MAP_COLS = 60;
export const MAP_ROWS = 40;
export const VIEW_WIDTH = 320;
export const VIEW_HEIGHT = 180;
export const WORLD_WIDTH = MAP_COLS * TILE_SIZE;
export const WORLD_HEIGHT = MAP_ROWS * TILE_SIZE;

export const COLORS = {
  grass: '#2f4a33',
  grassDark: '#263d2b',
  grassLight: '#3a5a3d',
  road: '#3c3c42',
  roadLine: '#b9a44c',
  sidewalk: '#54524d',
  dirt: '#4a3f30',
  wall: '#4a3b34',
  wallTop: '#5d4a3f',
  wallShadow: '#2b211d',
  floor: '#5a4b3c',
  floorAlt: '#514334',
  door: '#7a4a25',
  window: '#5b7f9a',
  tree: '#22402a',
  treeLight: '#2f5a36',
  bush: '#33553a',
  lamp: '#c9c05a',
  car: '#5c3a3a',
  nest: '#3d2a2e',
  blood: '#6b2020',
  ui: '#e8e0c8',
  uiDim: '#8f8875',
  danger: '#c8402f',
  night: '#0a0d1e',
} as const;
