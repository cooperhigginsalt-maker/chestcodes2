import { HALL_DEFINITIONS, HallId, StorageItemInput } from '../data/items';
import { EncodedCatalogRow, toMinecraftItemId } from './encoder';

export const REMOTE_EXTRA_BULK_TOTAL_SLICES = 81;

export type ExtraBulkPresetId = 'farm-weighted' | 'balanced-quadrants';

export interface ExtraBulkPresetItem {
  itemId: string;
  slices: number;
  farmSource: string;
}

export interface ExtraBulkEntry {
  itemId: string;
  itemName: string;
  minecraftId: string;
  hallId: HallId;
  hallName: string;
  physicalLocation: string;
  code8: string;
  placementSummary: string;
  slices: number;
  farmSource: string;
}

export interface ExtraBulkHallGroup {
  hallId: HallId;
  hallName: string;
  physicalLocation: string;
  summary: string;
  totalSlices: number;
  entries: ExtraBulkEntry[];
}

export const FARM_WEIGHTED_81_PRESET: ExtraBulkPresetItem[] = [
  // Hall 1 · Corridor 1 Left (15 slices)
  { itemId: 'h1-1', slices: 4, farmSource: 'TNT stone generator / world-eater bulk' },
  { itemId: 'h1-2', slices: 4, farmSource: 'Blast-chamber cobblestone generator' },
  { itemId: 'h1-10', slices: 2, farmSource: 'Perimeter & quarry deepslate bulk' },
  { itemId: 'h1-13', slices: 2, farmSource: 'Basalt delta / piglin bartering bulk' },
  { itemId: 'h1-60', slices: 2, farmSource: 'Fast sheep shearing wool array' },
  { itemId: 'h1-28', slices: 1, farmSource: 'Bulk concrete converter output' },

  // Hall 2 · Corridor 1 Right (15 slices)
  { itemId: 'h2-1', slices: 5, farmSource: 'End-portal gravity sand duper' },
  { itemId: 'h2-13', slices: 3, farmSource: 'Blue-ice & soul-soil basalt generator' },
  { itemId: 'h2-5', slices: 2, farmSource: 'Piglin bartering + gravity duper' },
  { itemId: 'h2-2', slices: 2, farmSource: 'End-portal gravity red sand duper' },
  { itemId: 'h2-16', slices: 1, farmSource: 'Super-smelter output from duped sand' },
  { itemId: 'h2-8', slices: 1, farmSource: 'Crafted guardian farm bulk' },
  { itemId: 'h2-4', slices: 1, farmSource: 'Quarry & bartering dirt conversion' },

  // Hall 3 · Corridor 2 Left (25 slices)
  { itemId: 'h3-32', slices: 5, farmSource: 'Stacking raid / creeper / ghast farm' },
  { itemId: 'h3-38', slices: 4, farmSource: 'High-speed moss bonemeal farm' },
  { itemId: 'h3-28', slices: 4, farmSource: 'Flying-machine bamboo farm' },
  { itemId: 'h3-36', slices: 2, farmSource: 'Wither skeleton / general mob farm' },
  { itemId: 'h3-49', slices: 2, farmSource: 'Flying-machine sugar cane farm' },
  { itemId: 'h3-31', slices: 2, farmSource: 'Spider / piglin bartering / strider farm' },
  { itemId: 'h3-1', slices: 2, farmSource: 'TNT universal tree farm' },
  { itemId: 'h3-60', slices: 2, farmSource: 'Stacking raid / witch farm' },
  { itemId: 'h3-58', slices: 1, farmSource: 'Multi-tower passive cactus farm' },
  { itemId: 'h3-41', slices: 1, farmSource: 'Piston / flying-machine pumpkin farm' },

  // Hall 4 · Corridor 2 Right (26 slices)
  { itemId: 'h4-1', slices: 5, farmSource: 'Stacking raid / witch farm' },
  { itemId: 'h4-24', slices: 4, farmSource: 'Stacked portal iron farm' },
  { itemId: 'h4-28', slices: 4, farmSource: 'Portal zombified piglin gold farm' },
  { itemId: 'h4-31', slices: 2, farmSource: 'Stacking raid farm' },
  { itemId: 'h4-19', slices: 2, farmSource: 'Piglin bartering farm' },
  { itemId: 'h4-62', slices: 2, farmSource: 'Portal guardian farm' },
  { itemId: 'h4-30', slices: 2, farmSource: 'Swamp / slime-chunk portal farm' },
  { itemId: 'h4-27', slices: 2, farmSource: 'Crafted gold farm / bartering bulk' },
  { itemId: 'h4-38', slices: 1, farmSource: 'Wither / bartering / end obsidian farm' },
  { itemId: 'h4-33', slices: 1, farmSource: 'High-volume kelp farm' },
  { itemId: 'h4-49', slices: 1, farmSource: 'High-speed ice farm' },
];

export const BALANCED_QUADRANTS_81_PRESET: ExtraBulkPresetItem[] = [
  // Hall 1 · Corridor 1 Left (20 slices)
  { itemId: 'h1-1', slices: 5, farmSource: 'TNT stone generator / world-eater bulk' },
  { itemId: 'h1-2', slices: 5, farmSource: 'Blast-chamber cobblestone generator' },
  { itemId: 'h1-10', slices: 3, farmSource: 'Perimeter & quarry deepslate bulk' },
  { itemId: 'h1-13', slices: 2, farmSource: 'Basalt delta / piglin bartering bulk' },
  { itemId: 'h1-60', slices: 2, farmSource: 'Fast sheep shearing wool array' },
  { itemId: 'h1-28', slices: 2, farmSource: 'Bulk concrete converter output' },
  { itemId: 'h1-16', slices: 1, farmSource: 'Crafted from sand duper' },

  // Hall 2 · Corridor 1 Right (20 slices)
  { itemId: 'h2-1', slices: 6, farmSource: 'End-portal gravity sand duper' },
  { itemId: 'h2-13', slices: 4, farmSource: 'Blue-ice & soul-soil basalt generator' },
  { itemId: 'h2-5', slices: 3, farmSource: 'Piglin bartering + gravity duper' },
  { itemId: 'h2-2', slices: 2, farmSource: 'End-portal gravity red sand duper' },
  { itemId: 'h2-16', slices: 2, farmSource: 'Super-smelter output from duped sand' },
  { itemId: 'h2-8', slices: 2, farmSource: 'Crafted guardian farm bulk' },
  { itemId: 'h2-4', slices: 1, farmSource: 'Quarry & bartering dirt conversion' },

  // Hall 3 · Corridor 2 Left (21 slices)
  { itemId: 'h3-32', slices: 4, farmSource: 'Stacking raid / creeper / ghast farm' },
  { itemId: 'h3-38', slices: 4, farmSource: 'High-speed moss bonemeal farm' },
  { itemId: 'h3-28', slices: 3, farmSource: 'Flying-machine bamboo farm' },
  { itemId: 'h3-36', slices: 2, farmSource: 'Wither skeleton / general mob farm' },
  { itemId: 'h3-49', slices: 2, farmSource: 'Flying-machine sugar cane farm' },
  { itemId: 'h3-31', slices: 2, farmSource: 'Spider / piglin bartering / strider farm' },
  { itemId: 'h3-1', slices: 2, farmSource: 'TNT universal tree farm' },
  { itemId: 'h3-60', slices: 1, farmSource: 'Stacking raid / witch farm' },
  { itemId: 'h3-58', slices: 1, farmSource: 'Multi-tower passive cactus farm' },

  // Hall 4 · Corridor 2 Right (20 slices)
  { itemId: 'h4-1', slices: 4, farmSource: 'Stacking raid / witch farm' },
  { itemId: 'h4-24', slices: 3, farmSource: 'Stacked portal iron farm' },
  { itemId: 'h4-28', slices: 3, farmSource: 'Portal zombified piglin gold farm' },
  { itemId: 'h4-31', slices: 2, farmSource: 'Stacking raid farm' },
  { itemId: 'h4-19', slices: 2, farmSource: 'Piglin bartering farm' },
  { itemId: 'h4-62', slices: 2, farmSource: 'Portal guardian farm' },
  { itemId: 'h4-30', slices: 2, farmSource: 'Swamp / slime-chunk portal farm' },
  { itemId: 'h4-27', slices: 1, farmSource: 'Crafted gold farm / bartering bulk' },
  { itemId: 'h4-38', slices: 1, farmSource: 'Wither / bartering / end obsidian farm' },
];

const FARM_SOURCE_BY_ID = new Map<string, string>(
  [...FARM_WEIGHTED_81_PRESET, ...BALANCED_QUADRANTS_81_PRESET].map((item) => [
    item.itemId,
    item.farmSource,
  ])
);

export function getPresetSliceMap(preset: ExtraBulkPresetId): Record<string, number> {
  const source =
    preset === 'balanced-quadrants' ? BALANCED_QUADRANTS_81_PRESET : FARM_WEIGHTED_81_PRESET;
  const result: Record<string, number> = {};
  for (const entry of source) {
    result[entry.itemId] = entry.slices;
  }
  return result;
}

export function getFarmSourceHint(itemId: string): string {
  return FARM_SOURCE_BY_ID.get(itemId) ?? 'Custom high-volume bulk item';
}

export function buildExtraBulkHallGroups(
  rows: EncodedCatalogRow[],
  sliceCounts: Record<string, number>,
  items: StorageItemInput[] = []
): ExtraBulkHallGroup[] {
  const rowById = new Map(rows.map((r) => [r.id, r]));
  const itemById = new Map(items.map((i) => [i.id, i]));

  return HALL_DEFINITIONS.map((hall) => {
    const entries: ExtraBulkEntry[] = [];
    for (const row of rows) {
      if (row.hallId !== hall.id) continue;
      const slices = sliceCounts[row.id] ?? 0;
      if (slices <= 0) continue;

      entries.push({
        itemId: row.id,
        itemName: row.itemName,
        minecraftId: toMinecraftItemId(row.itemName),
        hallId: row.hallId,
        hallName: row.hallName,
        physicalLocation: row.physicalLocation,
        code8: row.code8,
        placementSummary: row.placementSummary,
        slices,
        farmSource: getFarmSourceHint(row.id),
      });
    }

    // Fallback if a custom item ID existed in sliceCounts without row match
    for (const [id, slices] of Object.entries(sliceCounts)) {
      if (slices <= 0 || rowById.has(id)) continue;
      const item = itemById.get(id);
      if (!item || item.hallId !== hall.id) continue;
      entries.push({
        itemId: id,
        itemName: item.name,
        minecraftId: toMinecraftItemId(item.name),
        hallId: hall.id,
        hallName: hall.name,
        physicalLocation: hall.physicalLocation,
        code8: '—',
        placementSummary: '—',
        slices,
        farmSource: getFarmSourceHint(id),
      });
    }

    entries.sort((a, b) => b.slices - a.slices);

    const totalSlices = entries.reduce((sum, e) => sum + e.slices, 0);

    return {
      hallId: hall.id,
      hallName: hall.name,
      physicalLocation: hall.physicalLocation,
      summary: hall.summary,
      totalSlices,
      entries,
    };
  });
}

export function formatExtraBulkStxCommand(
  listName: string,
  entries: ExtraBulkEntry[],
  options: { namespace?: boolean } = {}
): string {
  const prefix = `/stx item_list create ${listName} items`;
  const tags = entries.map((e) =>
    options.namespace ? `minecraft:${e.minecraftId}` : e.minecraftId
  );
  return tags.length > 0 ? `${prefix} ${tags.join(' ')}` : prefix;
}

export function formatExtraBulkManifestText(groups: ExtraBulkHallGroup[]): string {
  const totalSlices = groups.reduce((sum, g) => sum + g.totalSlices, 0);
  const lines: string[] = [
    `Extra Bulk Slice Plan (${totalSlices}/${REMOTE_EXTRA_BULK_TOTAL_SLICES} slices)`,
  ];

  for (const group of groups) {
    lines.push('');
    lines.push(`=== ${group.hallName} (${group.physicalLocation}) · ${group.totalSlices} slices ===`);
    for (const entry of group.entries) {
      lines.push(
        `${entry.slices}x\t${entry.itemName}\t${entry.code8}\t(${entry.farmSource})`
      );
    }
  }

  return lines.join('\n');
}
