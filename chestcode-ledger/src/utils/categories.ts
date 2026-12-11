import { StorageItemInput } from '../data/items';
import { toMinecraftItemId } from './encoder';

export const CHEST_SLOT_CAPACITY = 54;

export type CategoryChestId = 1 | 2 | 3 | 4 | 5;

export type CategoryCopyFormat =
  | 'ids-space'
  | 'ids-lines'
  | 'ids-csv'
  | 'stx-command'
  | 'stx-command-minecraft';

export interface CategorizedItem {
  id: string;
  itemName: string;
  itemId: string;
  hallId: number;
}

export interface CategoryChestBucket {
  chestNumber: CategoryChestId;
  listKey: string;
  title: string;
  subtitle: string;
  isOverflow: boolean;
  capacity: number;
  items: CategorizedItem[];
}

export interface CategoryChestSummary {
  buckets: CategoryChestBucket[];
  totalItems: number;
  fittedInFourChests: number;
  overflowCount: number;
}

const CHEST_1_IDS = new Set([
  'red_concrete',
  'orange_concrete',
  'yellow_concrete',
  'lime_concrete',
  'green_concrete',
  'light_blue_concrete',
  'cyan_concrete',
  'blue_concrete',
  'pink_concrete',
  'magenta_concrete',
  'purple_concrete',
  'white_concrete',
  'light_gray_concrete',
  'gray_concrete',
  'black_concrete',
  'brown_concrete',
  'red_terracotta',
  'orange_terracotta',
  'yellow_terracotta',
  'lime_terracotta',
  'green_terracotta',
  'light_blue_terracotta',
  'cyan_terracotta',
  'blue_terracotta',
  'pink_terracotta',
  'magenta_terracotta',
  'purple_terracotta',
  'white_terracotta',
  'light_gray_terracotta',
  'gray_terracotta',
  'black_terracotta',
  'brown_terracotta',
  'red_wool',
  'orange_wool',
  'yellow_wool',
  'lime_wool',
  'green_wool',
  'light_blue_wool',
  'cyan_wool',
  'blue_wool',
  'pink_wool',
  'magenta_wool',
  'purple_wool',
  'white_wool',
  'light_gray_wool',
  'gray_wool',
  'black_wool',
  'brown_wool',
  'terracotta',
  'glass',
  'sea_lantern',
  'ochre_froglight',
  'pearlescent_froglight',
  'verdant_froglight',
]);

const CHEST_2_IDS = new Set([
  'stone',
  'cobblestone',
  'andesite',
  'polished_andesite',
  'granite',
  'polished_granite',
  'diorite',
  'polished_diorite',
  'deepslate',
  'cobbled_deepslate',
  'polished_deepslate',
  'tuff',
  'blackstone',
  'polished_blackstone',
  'polished_blackstone_bricks',
  'sandstone',
  'red_concrete_powder',
  'orange_concrete_powder',
  'yellow_concrete_powder',
  'lime_concrete_powder',
  'green_concrete_powder',
  'light_blue_concrete_powder',
  'cyan_concrete_powder',
  'blue_concrete_powder',
  'pink_concrete_powder',
  'magenta_concrete_powder',
  'purple_concrete_powder',
  'white_concrete_powder',
  'light_gray_concrete_powder',
  'gray_concrete_powder',
  'black_concrete_powder',
  'brown_concrete_powder',
  'red_dye',
  'yellow_dye',
  'orange_dye',
  'lime_dye',
  'green_dye',
  'light_blue_dye',
  'cyan_dye',
  'blue_dye',
  'pink_dye',
  'magenta_dye',
  'purple_dye',
  'white_dye',
  'light_gray_dye',
  'gray_dye',
  'black_dye',
  'brown_dye',
  'prismarine',
  'prismarine_bricks',
  'dark_prismarine',
  'end_stone',
  'quartz_block',
  'basalt',
]);

const CHEST_3_IDS = new Set([
  'oak_log',
  'oak_planks',
  'spruce_log',
  'spruce_planks',
  'birch_log',
  'birch_planks',
  'jungle_log',
  'jungle_planks',
  'acacia_log',
  'acacia_planks',
  'dark_oak_log',
  'dark_oak_planks',
  'mangrove_log',
  'mangrove_planks',
  'mangrove_roots',
  'cherry_log',
  'cherry_planks',
  'pale_oak_log',
  'pale_oak_planks',
  'poplar_log',
  'poplar_planks',
  'warped_stem',
  'warped_planks',
  'crimson_stem',
  'crimson_planks',
  'bamboo_planks',
  'bamboo_block',
  'bamboo',
  'stick',
  'arrow',
  'string',
  'gunpowder',
  'firework_rocket',
  'ender_pearl',
  'shulker_shell',
  'bone',
  'bone_block',
  'bone_meal',
  'melon_slice',
  'melon',
  'pumpkin',
  'cocoa_beans',
  'carrot',
  'golden_carrot',
  'potato',
  'beetroot',
  'cooked_porkchop',
  'leather',
  'sugar_cane',
  'paper',
  'wheat',
  'wheat_seeds',
  'hay_block',
  'cod',
]);

const CHEST_4_IDS = new Set([
  'redstone',
  'redstone_block',
  'redstone_torch',
  'repeater',
  'comparator',
  'observer',
  'dispenser',
  'dropper',
  'hopper',
  'piston',
  'sticky_piston',
  'slime_block',
  'honey_block',
  'note_block',
  'rail',
  'powered_rail',
  'detector_rail',
  'activator_rail',
  'quartz',
  'scaffolding',
  'tnt',
  'redstone_lamp',
  'iron_block',
  'iron_ingot',
  'iron_nugget',
  'gold_block',
  'gold_ingot',
  'gold_nugget',
  'charcoal',
  'slime_ball',
  'emerald',
  'netherrack',
  'obsidian',
  'crying_obsidian',
  'magma_cream',
  'magma_block',
  'nether_wart',
  'nether_brick',
  'soul_sand',
  'blaze_rod',
  'nether_wart_block',
  'warped_wart_block',
  'shroomlight',
  'glowstone_dust',
  'glowstone',
  'ice',
  'packed_ice',
  'snow_block',
  'prismarine_shard',
  'prismarine_crystals',
  'honey_bottle',
  'honeycomb',
  'kelp',
  'dried_kelp',
]);

const CHEST_5_OVERFLOW_IDS = new Set([
  'sand',
  'red_sand',
  'grass_block',
  'dirt',
  'gravel',
  'polished_basalt',
  'smooth_basalt',
  'resin_clump',
  'resin_block',
  'resin_brick',
  'moss_block',
  'moss_carpet',
  'pale_moss_block',
  'pale_moss_carpet',
  'cactus',
  'cactus_flower',
  'dried_kelp_block',
  'wither_rose',
  'poppy',
  'brown_mushroom_block',
  'brown_mushroom',
  'red_mushroom_block',
  'red_mushroom',
  'mushroom_stem',
]);

function inferPreferredChest(itemId: string): CategoryChestId {
  if (CHEST_1_IDS.has(itemId)) return 1;
  if (CHEST_2_IDS.has(itemId)) return 2;
  if (CHEST_3_IDS.has(itemId)) return 3;
  if (CHEST_4_IDS.has(itemId)) return 4;
  if (CHEST_5_OVERFLOW_IDS.has(itemId)) return 5;

  if (/(concrete(?!_powder)|terracotta|wool|glass|froglight|lantern)/.test(itemId)) {
    return 1;
  }
  if (/(dye|concrete_powder|stone|granite|diorite|andesite|deepslate|blackstone|basalt|tuff|prismarine)/.test(itemId)) {
    return 2;
  }
  if (/(log|planks|wood|stem|bamboo|seed|crop|carrot|potato|melon|pumpkin|bone|leather|arrow)/.test(itemId)) {
    return 3;
  }
  if (/(redstone|rail|piston|repeater|comparator|observer|dispenser|dropper|hopper|iron|gold|nether|obsidian|quartz|tnt)/.test(itemId)) {
    return 4;
  }
  return 5;
}

export function buildCategorizedChests(items: StorageItemInput[]): CategoryChestSummary {
  const buckets: Record<CategoryChestId, CategoryChestBucket> = {
    1: {
      chestNumber: 1,
      listKey: 'colored_blocks',
      title: 'Chest 1 · Colored Blocks & Lights',
      subtitle: '16 Concrete, 16 Terracotta, 16 Wool, Glass, Sea Lantern & Froglights',
      isOverflow: false,
      capacity: CHEST_SLOT_CAPACITY,
      items: [],
    },
    2: {
      chestNumber: 2,
      listKey: 'stone_dyes_powder',
      title: 'Chest 2 · Stone, Dyes & Concrete Powder',
      subtitle: '16 Masonry & Stone, 16 Concrete Powder, 16 Dyes & Prismarine/Basalt',
      isOverflow: false,
      capacity: CHEST_SLOT_CAPACITY,
      items: [],
    },
    3: {
      chestNumber: 3,
      listKey: 'wood_crops_drops',
      title: 'Chest 3 · Wood, Crops & Mob Drops',
      subtitle: '28 Timber & Bamboo, 10 Mob Drops & Utility, 16 Crops & Food',
      isOverflow: false,
      capacity: CHEST_SLOT_CAPACITY,
      items: [],
    },
    4: {
      chestNumber: 4,
      listKey: 'redstone_metals_nether',
      title: 'Chest 4 · Redstone, Metals & Nether',
      subtitle: '22 Redstone & Rails, 9 Metals & Gems, 14 Nether & 9 Ice/Honey/Kelp',
      isOverflow: false,
      capacity: CHEST_SLOT_CAPACITY,
      items: [],
    },
    5: {
      chestNumber: 5,
      listKey: 'overflow_terrain_flora',
      title: 'Overflow (Chest 5) · Terrain, Flora & Resin',
      subtitle: 'Items beyond the 216-slot (4 × 54) capacity of 4 double chests',
      isOverflow: true,
      capacity: CHEST_SLOT_CAPACITY,
      items: [],
    },
  };

  for (const item of items) {
    const itemId = toMinecraftItemId(item.name);
    const entry: CategorizedItem = {
      id: item.id,
      itemName: item.name,
      itemId,
      hallId: item.hallId,
    };
    const preferred = inferPreferredChest(itemId);
    if (buckets[preferred].items.length < CHEST_SLOT_CAPACITY) {
      buckets[preferred].items.push(entry);
    } else {
      buckets[5].items.push(entry);
    }
  }

  const ordered: CategoryChestBucket[] = [
    buckets[1],
    buckets[2],
    buckets[3],
    buckets[4],
  ];
  if (buckets[5].items.length > 0) {
    ordered.push(buckets[5]);
  }

  const fittedInFourChests =
    buckets[1].items.length +
    buckets[2].items.length +
    buckets[3].items.length +
    buckets[4].items.length;

  return {
    buckets: ordered,
    totalItems: items.length,
    fittedInFourChests,
    overflowCount: buckets[5].items.length,
  };
}

export function formatCategoryChestForCopy(
  bucket: CategoryChestBucket,
  format: CategoryCopyFormat = 'ids-space'
): string {
  const ids = bucket.items.map((i) => i.itemId);
  if (format === 'ids-lines') {
    return ids.join('\n');
  }
  if (format === 'ids-csv') {
    return ids.join(', ');
  }
  if (format === 'stx-command') {
    const prefix = `/stx item_list create ${bucket.listKey} items`;
    return ids.length > 0 ? `${prefix} ${ids.join(' ')}` : prefix;
  }
  if (format === 'stx-command-minecraft') {
    const prefix = `/stx item_list create ${bucket.listKey} items`;
    return ids.length > 0
      ? `${prefix} ${ids.map((id) => `minecraft:${id}`).join(' ')}`
      : prefix;
  }
  return ids.join(' ');
}

export function formatAllCategoryChestsForCopy(
  buckets: CategoryChestBucket[],
  format: CategoryCopyFormat = 'ids-space'
): string {
  if (format === 'stx-command' || format === 'stx-command-minecraft') {
    return buckets.map((b) => formatCategoryChestForCopy(b, format)).join('\n');
  }
  return buckets
    .map(
      (b) =>
        `=== ${b.title} (${b.items.length}/${b.capacity}) ===\n${formatCategoryChestForCopy(
          b,
          format
        )}`
    )
    .join('\n\n');
}
