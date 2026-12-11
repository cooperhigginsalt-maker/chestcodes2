import { StorageItemInput } from '../data/items';
import { toMinecraftItemId } from './encoder';

export type MinecraftColorKey =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'lime'
  | 'green'
  | 'light_blue'
  | 'cyan'
  | 'blue'
  | 'pink'
  | 'magenta'
  | 'purple'
  | 'white'
  | 'light_gray'
  | 'gray'
  | 'black'
  | 'brown';

export type StxTagFormat = 'stx-command' | 'stx-command-minecraft' | 'ids-space';

export interface ColorDefinition {
  key: MinecraftColorKey;
  label: string;
  swatchHex: string;
}

export const MINECRAFT_COLORS: ColorDefinition[] = [
  { key: 'red', label: 'Red', swatchHex: '#DC2626' },
  { key: 'orange', label: 'Orange', swatchHex: '#EA580C' },
  { key: 'yellow', label: 'Yellow', swatchHex: '#EAB308' },
  { key: 'lime', label: 'Lime', swatchHex: '#65A30D' },
  { key: 'green', label: 'Green', swatchHex: '#15803D' },
  { key: 'light_blue', label: 'Light Blue', swatchHex: '#38BDF8' },
  { key: 'cyan', label: 'Cyan', swatchHex: '#0891B2' },
  { key: 'blue', label: 'Blue', swatchHex: '#1D4ED8' },
  { key: 'pink', label: 'Pink', swatchHex: '#F472B6' },
  { key: 'magenta', label: 'Magenta', swatchHex: '#C026D3' },
  { key: 'purple', label: 'Purple', swatchHex: '#7E22CE' },
  { key: 'white', label: 'White', swatchHex: '#F8FAFC' },
  { key: 'light_gray', label: 'Light Gray', swatchHex: '#CBD5E1' },
  { key: 'gray', label: 'Gray', swatchHex: '#475569' },
  { key: 'black', label: 'Black', swatchHex: '#0F172A' },
  { key: 'brown', label: 'Brown', swatchHex: '#78350F' },
];

export interface BulkTagItem {
  id: string;
  itemName: string;
  itemId: string;
  hallId: number;
  color: MinecraftColorKey;
}

export interface ColorCategoryBucket {
  color: MinecraftColorKey;
  label: string;
  swatchHex: string;
  listName: MinecraftColorKey;
  items: BulkTagItem[];
}

export interface WhitelistGroupBucket {
  groupNumber: 1 | 2 | 3 | 4 | 5;
  listName: `whitelist${1 | 2 | 3 | 4 | 5}`;
  label: string;
  rangeLabel: string;
  items: BulkTagItem[];
}

const EXACT_ITEM_COLOR_MAP: Record<string, MinecraftColorKey> = {
  // Red
  red_concrete: 'red',
  red_terracotta: 'red',
  red_wool: 'red',
  red_dye: 'red',
  red_concrete_powder: 'red',
  red_sand: 'red',
  crimson_stem: 'red',
  crimson_planks: 'red',
  mangrove_planks: 'red',
  firework_rocket: 'red',
  melon_slice: 'red',
  beetroot: 'red',
  redstone: 'red',
  redstone_block: 'red',
  redstone_torch: 'red',
  repeater: 'red',
  comparator: 'red',
  powered_rail: 'red',
  detector_rail: 'red',
  activator_rail: 'red',
  tnt: 'red',
  netherrack: 'red',
  nether_wart: 'red',
  nether_wart_block: 'red',
  poppy: 'red',
  red_mushroom_block: 'red',
  red_mushroom: 'red',

  // Orange
  orange_concrete: 'orange',
  orange_terracotta: 'orange',
  orange_wool: 'orange',
  orange_dye: 'orange',
  orange_concrete_powder: 'orange',
  terracotta: 'orange',
  acacia_planks: 'orange',
  pumpkin: 'orange',
  carrot: 'orange',
  resin_clump: 'orange',
  resin_block: 'orange',
  resin_brick: 'orange',
  honey_block: 'orange',
  honey_bottle: 'orange',
  honeycomb: 'orange',
  magma_cream: 'orange',
  magma_block: 'orange',
  shroomlight: 'orange',

  // Yellow
  yellow_concrete: 'yellow',
  yellow_terracotta: 'yellow',
  yellow_wool: 'yellow',
  yellow_dye: 'yellow',
  yellow_concrete_powder: 'yellow',
  sandstone: 'yellow',
  sand: 'yellow',
  end_stone: 'yellow',
  ochre_froglight: 'yellow',
  birch_planks: 'yellow',
  bamboo_planks: 'yellow',
  golden_carrot: 'yellow',
  glowstone_dust: 'yellow',
  glowstone: 'yellow',
  scaffolding: 'yellow',
  gold_block: 'yellow',
  gold_ingot: 'yellow',
  gold_nugget: 'yellow',
  blaze_rod: 'yellow',
  wheat: 'yellow',
  hay_block: 'yellow',

  // Lime
  lime_concrete: 'lime',
  lime_terracotta: 'lime',
  lime_wool: 'lime',
  lime_dye: 'lime',
  lime_concrete_powder: 'lime',
  verdant_froglight: 'lime',
  bamboo_block: 'lime',
  bamboo: 'lime',
  melon: 'lime',
  sugar_cane: 'lime',
  sticky_piston: 'lime',
  slime_block: 'lime',
  slime_ball: 'lime',
  emerald: 'lime',
  wheat_seeds: 'lime',

  // Green
  green_concrete: 'green',
  green_terracotta: 'green',
  green_wool: 'green',
  green_dye: 'green',
  green_concrete_powder: 'green',
  grass_block: 'green',
  dark_prismarine: 'green',
  moss_block: 'green',
  moss_carpet: 'green',
  cactus: 'green',
  kelp: 'green',
  dried_kelp_block: 'green',

  // Light Blue
  light_blue_concrete: 'light_blue',
  light_blue_terracotta: 'light_blue',
  light_blue_wool: 'light_blue',
  light_blue_dye: 'light_blue',
  light_blue_concrete_powder: 'light_blue',
  sea_lantern: 'light_blue',
  glass: 'light_blue',
  ice: 'light_blue',
  prismarine_crystals: 'light_blue',

  // Cyan
  cyan_concrete: 'cyan',
  cyan_terracotta: 'cyan',
  cyan_wool: 'cyan',
  cyan_dye: 'cyan',
  cyan_concrete_powder: 'cyan',
  prismarine: 'cyan',
  prismarine_bricks: 'cyan',
  prismarine_shard: 'cyan',
  warped_stem: 'cyan',
  warped_planks: 'cyan',
  warped_wart_block: 'cyan',
  ender_pearl: 'cyan',

  // Blue
  blue_concrete: 'blue',
  blue_terracotta: 'blue',
  blue_wool: 'blue',
  blue_dye: 'blue',
  blue_concrete_powder: 'blue',
  packed_ice: 'blue',

  // Pink
  pink_concrete: 'pink',
  pink_terracotta: 'pink',
  pink_wool: 'pink',
  pink_dye: 'pink',
  pink_concrete_powder: 'pink',
  pearlescent_froglight: 'pink',
  cherry_planks: 'pink',
  cooked_porkchop: 'pink',
  cactus_flower: 'pink',

  // Magenta
  magenta_concrete: 'magenta',
  magenta_terracotta: 'magenta',
  magenta_wool: 'magenta',
  magenta_dye: 'magenta',
  magenta_concrete_powder: 'magenta',

  // Purple
  purple_concrete: 'purple',
  purple_terracotta: 'purple',
  purple_wool: 'purple',
  purple_dye: 'purple',
  purple_concrete_powder: 'purple',
  shulker_shell: 'purple',
  crying_obsidian: 'purple',

  // White
  white_concrete: 'white',
  white_terracotta: 'white',
  white_wool: 'white',
  white_dye: 'white',
  white_concrete_powder: 'white',
  diorite: 'white',
  polished_diorite: 'white',
  quartz_block: 'white',
  quartz: 'white',
  birch_log: 'white',
  pale_oak_planks: 'white',
  poplar_planks: 'white',
  string: 'white',
  bone: 'white',
  bone_block: 'white',
  bone_meal: 'white',
  paper: 'white',
  snow_block: 'white',
  mushroom_stem: 'white',

  // Light Gray
  light_gray_concrete: 'light_gray',
  light_gray_terracotta: 'light_gray',
  light_gray_wool: 'light_gray',
  light_gray_dye: 'light_gray',
  light_gray_concrete_powder: 'light_gray',
  andesite: 'light_gray',
  polished_andesite: 'light_gray',
  tuff: 'light_gray',
  gravel: 'light_gray',
  pale_oak_log: 'light_gray',
  poplar_log: 'light_gray',
  pale_moss_block: 'light_gray',
  pale_moss_carpet: 'light_gray',
  arrow: 'light_gray',
  cod: 'light_gray',
  rail: 'light_gray',
  iron_block: 'light_gray',
  iron_ingot: 'light_gray',
  iron_nugget: 'light_gray',

  // Gray
  gray_concrete: 'gray',
  gray_terracotta: 'gray',
  gray_wool: 'gray',
  gray_dye: 'gray',
  gray_concrete_powder: 'gray',
  stone: 'gray',
  cobblestone: 'gray',
  deepslate: 'gray',
  cobbled_deepslate: 'gray',
  polished_deepslate: 'gray',
  basalt: 'gray',
  polished_basalt: 'gray',
  acacia_log: 'gray',
  gunpowder: 'gray',
  observer: 'gray',
  dispenser: 'gray',
  dropper: 'gray',
  hopper: 'gray',
  piston: 'gray',

  // Black
  black_concrete: 'black',
  black_terracotta: 'black',
  black_wool: 'black',
  black_dye: 'black',
  black_concrete_powder: 'black',
  blackstone: 'black',
  polished_blackstone: 'black',
  polished_blackstone_bricks: 'black',
  smooth_basalt: 'black',
  cherry_log: 'black',
  charcoal: 'black',
  obsidian: 'black',
  dried_kelp: 'black',
  wither_rose: 'black',

  // Brown
  brown_concrete: 'brown',
  brown_terracotta: 'brown',
  brown_wool: 'brown',
  brown_dye: 'brown',
  brown_concrete_powder: 'brown',
  granite: 'brown',
  polished_granite: 'brown',
  dirt: 'brown',
  oak_log: 'brown',
  oak_planks: 'brown',
  spruce_log: 'brown',
  spruce_planks: 'brown',
  jungle_log: 'brown',
  jungle_planks: 'brown',
  dark_oak_log: 'brown',
  dark_oak_planks: 'brown',
  mangrove_log: 'brown',
  mangrove_roots: 'brown',
  stick: 'brown',
  cocoa_beans: 'brown',
  potato: 'brown',
  leather: 'brown',
  note_block: 'brown',
  redstone_lamp: 'brown',
  nether_brick: 'brown',
  soul_sand: 'brown',
  brown_mushroom_block: 'brown',
  brown_mushroom: 'brown',
};

export function inferItemColor(itemId: string): MinecraftColorKey {
  const exact = EXACT_ITEM_COLOR_MAP[itemId];
  if (exact) {
    return exact;
  }

  // Match compound color names before base names
  if (itemId.includes('light_blue')) return 'light_blue';
  if (itemId.includes('light_gray')) return 'light_gray';

  const prefixChecks: MinecraftColorKey[] = [
    'red',
    'orange',
    'yellow',
    'lime',
    'green',
    'cyan',
    'blue',
    'pink',
    'magenta',
    'purple',
    'white',
    'gray',
    'black',
    'brown',
  ];
  for (const color of prefixChecks) {
    if (itemId.includes(color)) {
      return color;
    }
  }

  if (/(gold|blaze|honey|wheat|sand|sun)/.test(itemId)) return 'yellow';
  if (/(slime|emerald|bamboo|lime)/.test(itemId)) return 'lime';
  if (/(moss|kelp|grass|leaf|leaves|cactus|vine)/.test(itemId)) return 'green';
  if (/(prismarine|warped|diamond)/.test(itemId)) return 'cyan';
  if (/(lapis|ice|water)/.test(itemId)) return 'blue';
  if (/(amethyst|purpur|chorus|shulker)/.test(itemId)) return 'purple';
  if (/(quartz|snow|bone|birch|pale)/.test(itemId)) return 'white';
  if (/(iron|andesite|tuff|gravel)/.test(itemId)) return 'light_gray';
  if (/(coal|obsidian|wither|blackstone)/.test(itemId)) return 'black';
  if (/(wood|log|plank|dirt|mud|copper|leather)/.test(itemId)) return 'brown';

  return 'gray';
}

export function buildColorCategories(items: StorageItemInput[]): ColorCategoryBucket[] {
  const bucketsByColor = new Map<MinecraftColorKey, ColorCategoryBucket>();

  for (const colorDef of MINECRAFT_COLORS) {
    bucketsByColor.set(colorDef.key, {
      color: colorDef.key,
      label: colorDef.label,
      swatchHex: colorDef.swatchHex,
      listName: colorDef.key,
      items: [],
    });
  }

  for (const item of items) {
    const itemId = toMinecraftItemId(item.name);
    const color = inferItemColor(itemId);
    bucketsByColor.get(color)!.items.push({
      id: item.id,
      itemName: item.name,
      itemId,
      hallId: item.hallId,
      color,
    });
  }

  return MINECRAFT_COLORS.map((c) => bucketsByColor.get(c.key)!);
}

export function buildWhitelistGroups(items: StorageItemInput[]): WhitelistGroupBucket[] {
  const total = items.length;
  const groupCount = 5;
  const baseSize = Math.floor(total / groupCount);
  const remainder = total % groupCount;

  const groups: WhitelistGroupBucket[] = [];
  let cursor = 0;

  for (let i = 0; i < groupCount; i++) {
    const groupNumber = (i + 1) as 1 | 2 | 3 | 4 | 5;
    const size = baseSize + (i < remainder ? 1 : 0);
    const slice = items.slice(cursor, cursor + size);
    const startNum = size > 0 ? cursor + 1 : 0;
    const endNum = cursor + size;
    cursor += size;

    groups.push({
      groupNumber,
      listName: `whitelist${groupNumber}`,
      label: `Whitelist ${groupNumber}`,
      rangeLabel: size > 0 ? `Items ${startNum}–${endNum}` : 'Empty',
      items: slice.map((item) => {
        const itemId = toMinecraftItemId(item.name);
        return {
          id: item.id,
          itemName: item.name,
          itemId,
          hallId: item.hallId,
          color: inferItemColor(itemId),
        };
      }),
    });
  }

  return groups;
}

export function formatStxListCommand(
  listName: string,
  items: Pick<BulkTagItem, 'itemId'>[],
  format: StxTagFormat = 'stx-command'
): string {
  const tags =
    format === 'stx-command-minecraft'
      ? items.map((item) => `minecraft:${item.itemId}`)
      : items.map((item) => item.itemId);

  if (format === 'ids-space') {
    return tags.join(' ');
  }

  const prefix = `/stx item_list create ${listName} items`;
  return tags.length > 0 ? `${prefix} ${tags.join(' ')}` : prefix;
}

export function formatAllStxLists(
  entries: Array<{ listName: string; items: Pick<BulkTagItem, 'itemId'>[] }>,
  format: StxTagFormat = 'stx-command'
): string {
  return entries.map((entry) => formatStxListCommand(entry.listName, entry.items, format)).join('\n');
}
