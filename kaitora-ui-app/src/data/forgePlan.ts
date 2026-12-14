import type { InventoryItem } from './gameData';

// Use the same numbers in the preview and in the inventory transaction.
export function forgePlan(item: InventoryItem, catalyst: boolean) {
  return {
    cost: Math.max(4000, item.enhanceCost + (item.level - 5) * 1200),
    attack: catalyst ? 6 : 4,
    critRate: 2,
    attackSpeed: catalyst ? 7 : 5,
  };
}
