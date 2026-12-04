export type ItemKind = 'ammo' | 'bandage' | 'food' | 'wood';

export interface ItemDef {
  kind: ItemKind;
  label: string;
  color: string;
  amount: number;
}

export const ITEMS: Record<ItemKind, ItemDef> = {
  ammo: { kind: 'ammo', label: 'Munição', color: '#e0b341', amount: 8 },
  bandage: { kind: 'bandage', label: 'Bandagem', color: '#e8e8e8', amount: 1 },
  food: { kind: 'food', label: 'Comida', color: '#c46a3a', amount: 1 },
  wood: { kind: 'wood', label: 'Madeira', color: '#8a5a2b', amount: 2 },
};

export const ITEM_ORDER: readonly ItemKind[] = ['ammo', 'bandage', 'food', 'wood'];
