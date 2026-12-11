import { HALL_DEFINITIONS, HallId, StorageItemInput } from '../data/items';

export type ThreeBitChest = '000' | '001' | '010' | '011' | '100' | '101' | '110' | '111';
export type TwoBitChest = '00' | '01' | '10' | '11';
export type SectionBits = '00' | '01' | '10' | '11';
export type BitValue = '0' | '1';

export type EncodingMode =
  | 'bank3-bank2-bank1'
  | 'bank3-bank2-bank1-rev'
  | 'reversed-banks'
  | 'swapped-banks'
  | 'direct-msb';
export const DEFAULT_ENCODING_MODE: EncodingMode = 'bank3-bank2-bank1';
export type AddressLayout = 'section-suffix' | 'corridor-side' | 'section-prefix';
export const DEFAULT_ADDRESS_LAYOUT: AddressLayout = 'section-suffix';

export type SectionPrefixMap = Record<HallId, SectionBits>;

export interface CorridorSideConfig {
  corridor1Bit: BitValue;
  leftBit: BitValue;
}

export const DEFAULT_CORRIDOR_SIDE_CONFIG: CorridorSideConfig = {
  corridor1Bit: '1',
  leftBit: '0',
};

export const THREE_BIT_CHEST_LABELS: Exclude<ThreeBitChest, '000'>[] = [
  '001',
  '010',
  '011',
  '100',
  '101',
  '110',
  '111',
];

export interface Bank3ChestSlot {
  slotId: string;
  chestNumber: number;
  label: Exclude<TwoBitChest, '00'>;
  pairLabel: string;
}

export const BANK_3_CHEST_SLOTS: Bank3ChestSlot[] = [
  { slotId: 'b3-1', chestNumber: 15, label: '01', pairLabel: '01 (Chest 15)' },
  { slotId: 'b3-2', chestNumber: 16, label: '01', pairLabel: '01 (Chest 16)' },
  { slotId: 'b3-3', chestNumber: 17, label: '10', pairLabel: '10 (Chest 17)' },
  { slotId: 'b3-4', chestNumber: 18, label: '10', pairLabel: '10 (Chest 18)' },
  { slotId: 'b3-5', chestNumber: 19, label: '11', pairLabel: '11 (Chest 19)' },
  { slotId: 'b3-6', chestNumber: 20, label: '11', pairLabel: '11 (Chest 20)' },
];

/**
 * Legacy 2-bit prefix mapping kept for comparison & diff tracking against the
 * initial 20-chest assignment.
 */
export const DEFAULT_SECTION_PREFIX_MAP: SectionPrefixMap = {
  1: '01',
  2: '10',
  3: '11',
  4: '00',
};

export const SEQUENTIAL_SECTION_PREFIX_MAP: SectionPrefixMap = {
  1: '00',
  2: '01',
  3: '10',
  4: '11',
};

export const ENCODING_MODE_INFO: Record<
  EncodingMode,
  { label: string; shortFormula: string; description: string }
> = {
  'bank3-bank2-bank1': {
    label: 'Chests 1–7 = Last 3 Bits (Bank 3 + Bank 2 + Bank 1)',
    shortFormula: 'Bank 3 (b1–2) + Bank 2 (b3–5) + Bank 1 (b6–8)',
    description:
      'Chests 1–7 set the last 3 bits (bits 6–8, including the far-right side bit), Chests 8–14 set bits 3–5, and Chests 15–20 set bits 1–2.',
  },
  'bank3-bank2-bank1-rev': {
    label: 'Chests 1–7 = Last 3 Bits, Bit-Reversed per Bank',
    shortFormula: 'rev(Bank 3) + rev(Bank 2) + rev(Bank 1)',
    description:
      'Chests 1–7 set the last 3 bits (bits 6–8) reversed per chest, Chests 8–14 set bits 3–5 reversed, and Chests 15–20 set bits 1–2 reversed.',
  },
  'reversed-banks': {
    label: 'Legacy: Chests 1–7 = First 3 Bits (Reversed Banks)',
    shortFormula: 'rev(Bank 1) + rev(Bank 2) + rev(Bank 3)',
    description:
      'First 7 chests set bits 1–3 LSB-first, next 7 chests set bits 4–6 LSB-first, final 6 chests set bits 7–8 LSB-first.',
  },
  'swapped-banks': {
    label: 'Legacy: Swapped Bank 1 & Bank 2',
    shortFormula: 'Bank 2 + Bank 1 + Bank 3',
    description:
      'Next 7 chests set bits 1–3 directly, first 7 chests set bits 4–6 directly, final 6 chests set bits 7–8 directly.',
  },
  'direct-msb': {
    label: 'Legacy: Direct Left-to-Right MSB',
    shortFormula: 'Bank 1 + Bank 2 + Bank 3',
    description:
      'First 7 chests set bits 1–3 MSB-first, next 7 chests set bits 4–6 MSB-first, final 6 chests set bits 7–8 MSB-first.',
  },
};

export function reverseBits(bits: string): string {
  return bits.split('').reverse().join('');
}

export function padBinary(num: number, width: number): string {
  return num.toString(2).padStart(width, '0');
}

export interface ChestSelectionResult {
  code8: string;
  sectionBits: SectionBits;
  sliceBits: string;
  sliceNumber: number;
  corridorBit: BitValue;
  hallSliceBits: string;
  hallSliceNumber: number;
  sideBit: BitValue;
  prefixSliceBits: string;
  prefixSliceNumber: number;
  suffixSectionBits: SectionBits;
  decimalCode: number;
}

export function encodeChestsTo8Bit(
  bank1: ThreeBitChest,
  bank2: ThreeBitChest,
  bank3: TwoBitChest,
  mode: EncodingMode = DEFAULT_ENCODING_MODE
): ChestSelectionResult {
  let code8: string;
  if (mode === 'bank3-bank2-bank1') {
    code8 = bank3 + bank2 + bank1;
  } else if (mode === 'bank3-bank2-bank1-rev') {
    code8 = reverseBits(bank3) + reverseBits(bank2) + reverseBits(bank1);
  } else if (mode === 'reversed-banks') {
    code8 = reverseBits(bank1) + reverseBits(bank2) + reverseBits(bank3);
  } else if (mode === 'swapped-banks') {
    code8 = bank2 + bank1 + bank3;
  } else {
    code8 = bank1 + bank2 + bank3;
  }

  const sectionBits = code8.slice(0, 2) as SectionBits;
  const sliceBits = code8.slice(2, 8);
  const sliceNumber = parseInt(sliceBits, 2);
  const corridorBit = code8[0] as BitValue;
  const hallSliceBits = code8.slice(1, 7);
  const hallSliceNumber = parseInt(hallSliceBits, 2);
  const sideBit = code8[7] as BitValue;
  const prefixSliceBits = code8.slice(0, 6);
  const prefixSliceNumber = parseInt(prefixSliceBits, 2);
  const suffixSectionBits = code8.slice(6, 8) as SectionBits;
  const decimalCode = parseInt(code8, 2);

  return {
    code8,
    sectionBits,
    sliceBits,
    sliceNumber,
    corridorBit,
    hallSliceBits,
    hallSliceNumber,
    sideBit,
    prefixSliceBits,
    prefixSliceNumber,
    suffixSectionBits,
    decimalCode,
  };
}

export interface ChestPlacement {
  bank1: ThreeBitChest;
  bank2: ThreeBitChest;
  bank3: TwoBitChest;
  activeChests: string[];
  placementSummary: string;
  isZeroCode: boolean;
}

export function decode8BitToChests(
  code8: string,
  mode: EncodingMode = DEFAULT_ENCODING_MODE
): ChestPlacement {
  if (!/^[01]{8}$/.test(code8)) {
    throw new Error(`Invalid 8-bit binary code: "${code8}"`);
  }

  let bank1: ThreeBitChest;
  let bank2: ThreeBitChest;
  let bank3: TwoBitChest;

  if (mode === 'bank3-bank2-bank1') {
    bank3 = code8.slice(0, 2) as TwoBitChest;
    bank2 = code8.slice(2, 5) as ThreeBitChest;
    bank1 = code8.slice(5, 8) as ThreeBitChest;
  } else if (mode === 'bank3-bank2-bank1-rev') {
    bank3 = reverseBits(code8.slice(0, 2)) as TwoBitChest;
    bank2 = reverseBits(code8.slice(2, 5)) as ThreeBitChest;
    bank1 = reverseBits(code8.slice(5, 8)) as ThreeBitChest;
  } else {
    const part1 = code8.slice(0, 3);
    const part2 = code8.slice(3, 6);
    const part3 = code8.slice(6, 8);

    if (mode === 'reversed-banks') {
      bank1 = reverseBits(part1) as ThreeBitChest;
      bank2 = reverseBits(part2) as ThreeBitChest;
      bank3 = reverseBits(part3) as TwoBitChest;
    } else if (mode === 'swapped-banks') {
      bank1 = part2 as ThreeBitChest;
      bank2 = part1 as ThreeBitChest;
      bank3 = part3 as TwoBitChest;
    } else {
      bank1 = part1 as ThreeBitChest;
      bank2 = part2 as ThreeBitChest;
      bank3 = part3 as TwoBitChest;
    }
  }

  const activeChests: string[] = [];
  if (bank1 !== '000') {
    activeChests.push(`Bank 1: ${bank1}`);
  }
  if (bank2 !== '000') {
    activeChests.push(`Bank 2: ${bank2}`);
  }
  if (bank3 !== '00') {
    activeChests.push(`Bank 3: ${bank3}`);
  }

  const isZeroCode = activeChests.length === 0;
  const placementSummary = isZeroCode
    ? 'None (00000000 — requires 0 chests)'
    : activeChests.join(' + ');

  return {
    bank1,
    bank2,
    bank3,
    activeChests,
    placementSummary,
    isZeroCode,
  };
}

export interface EncodedCatalogRow {
  id: string;
  globalRowNumber: number;
  hallId: HallId;
  hallName: string;
  physicalLocation: string;
  orderInHall: number;
  itemName: string;
  sectionBits: SectionBits;
  sliceBits: string;
  sliceNumber: number;
  corridorBit: BitValue;
  sideBit: BitValue;
  sideLabel: 'Left' | 'Right';
  oppositeItemName: string | null;
  oppositeCode8: string | null;
  code8: string;
  decimalCode: number;
  bank1Chest: ThreeBitChest;
  bank2Chest: ThreeBitChest;
  bank3Chest: TwoBitChest;
  placementSummary: string;
  chestCountUsed: number;
  isZeroCode: boolean;
  isOverflowFallback?: boolean;
  hasCollision: boolean;
}

export interface CatalogValidationReport {
  totalItems: number;
  uniqueCodes: number;
  collisions: number;
  zeroCodeItems: string[];
  overflowHalls: HallId[];
  oppositePairsValid: boolean;
  isValid: boolean;
}

export interface BuildCatalogOptions {
  layout?: AddressLayout;
  corridorConfig?: CorridorSideConfig;
  prefixMap?: SectionPrefixMap;
  mode?: EncodingMode;
}

export function buildEncodedCatalog(
  items: StorageItemInput[],
  prefixMapOrOptions: SectionPrefixMap | BuildCatalogOptions = DEFAULT_CORRIDOR_SIDE_CONFIG as unknown as BuildCatalogOptions,
  modeArg: EncodingMode = DEFAULT_ENCODING_MODE
): { rows: EncodedCatalogRow[]; validation: CatalogValidationReport } {
  let layout: AddressLayout = DEFAULT_ADDRESS_LAYOUT;
  let corridorConfig: CorridorSideConfig = DEFAULT_CORRIDOR_SIDE_CONFIG;
  let prefixMap: SectionPrefixMap = DEFAULT_SECTION_PREFIX_MAP;
  let mode: EncodingMode = modeArg;

  if (
    prefixMapOrOptions &&
    typeof prefixMapOrOptions === 'object' &&
    ('layout' in prefixMapOrOptions ||
      'corridorConfig' in prefixMapOrOptions ||
      'prefixMap' in prefixMapOrOptions ||
      'mode' in prefixMapOrOptions)
  ) {
    layout = prefixMapOrOptions.layout ?? DEFAULT_ADDRESS_LAYOUT;
    corridorConfig = prefixMapOrOptions.corridorConfig ?? DEFAULT_CORRIDOR_SIDE_CONFIG;
    prefixMap = prefixMapOrOptions.prefixMap ?? DEFAULT_SECTION_PREFIX_MAP;
    mode = prefixMapOrOptions.mode ?? modeArg;
  } else if (prefixMapOrOptions && 1 in prefixMapOrOptions) {
    // Legacy positional call signature: buildEncodedCatalog(items, prefixMap, mode)
    layout = 'section-prefix';
    prefixMap = prefixMapOrOptions as SectionPrefixMap;
  }

  const hallMap = new Map(HALL_DEFINITIONS.map((h) => [h.id, h]));

  const itemsByHall = new Map<HallId, StorageItemInput[]>([
    [1, []],
    [2, []],
    [3, []],
    [4, []],
  ]);

  for (const item of items) {
    const list = itemsByHall.get(item.hallId);
    if (list) {
      list.push(item);
    }
  }

  const rawRows: Omit<
    EncodedCatalogRow,
    'hasCollision' | 'oppositeItemName' | 'oppositeCode8'
  >[] = [];
  const overflowHalls: HallId[] = [];
  const zeroCodeItems: string[] = [];
  let globalRowNumber = 0;

  const corridor2Bit: BitValue = corridorConfig.corridor1Bit === '1' ? '0' : '1';
  const rightBit: BitValue = corridorConfig.leftBit === '1' ? '0' : '1';

  for (const hallId of [1, 2, 3, 4] as HallId[]) {
    const hallItems = [...(itemsByHall.get(hallId) ?? [])].sort(
      (a, b) => a.orderInHall - b.orderInHall
    );
    const hallMeta = hallMap.get(hallId)!;
    const isLeftSide = hallId === 1 || hallId === 3;
    const sideLabel: 'Left' | 'Right' = isLeftSide ? 'Left' : 'Right';

    if (hallItems.length > 64) {
      overflowHalls.push(hallId);
    }

    if (layout === 'section-suffix') {
      const baseCorridorBit: BitValue = hallId <= 2 ? '0' : '1';
      const baseSideBit: BitValue = isLeftSide ? corridorConfig.leftBit : rightBit;
      const baseSuffix = `${baseCorridorBit}${baseSideBit}` as SectionBits;

      hallItems.forEach((item, idx) => {
        globalRowNumber += 1;
        const isZeroZeroOverflow = baseSuffix === '00' && idx === 63;
        const sliceNumber = isZeroZeroOverflow
          ? 0
          : idx < 32
            ? 32 + idx
            : idx === 63
              ? 0
              : idx - 31;
        const sliceBits = padBinary(sliceNumber % 64, 6);
        const corridorBit: BitValue = baseCorridorBit;
        const sideBit: BitValue = isZeroZeroOverflow
          ? baseSideBit === '0'
            ? '1'
            : '0'
          : baseSideBit;
        const sectionBits = `${corridorBit}${sideBit}` as SectionBits;
        const code8 = `${sliceBits}${sectionBits}`;
        const placement = decode8BitToChests(code8, mode);

        if (placement.isZeroCode) {
          zeroCodeItems.push(item.name);
        }

        rawRows.push({
          id: item.id,
          globalRowNumber,
          hallId,
          hallName: hallMeta.name,
          physicalLocation: hallMeta.physicalLocation,
          orderInHall: idx + 1,
          itemName: item.name,
          sectionBits,
          sliceBits,
          sliceNumber,
          corridorBit,
          sideBit,
          sideLabel,
          code8,
          decimalCode: parseInt(code8, 2),
          bank1Chest: placement.bank1,
          bank2Chest: placement.bank2,
          bank3Chest: placement.bank3,
          placementSummary: placement.placementSummary,
          chestCountUsed: placement.activeChests.length,
          isZeroCode: placement.isZeroCode,
          isOverflowFallback: isZeroZeroOverflow,
        });
      });
    } else if (layout === 'corridor-side') {
      const corridorBit: BitValue =
        hallId === 1 || hallId === 2 ? corridorConfig.corridor1Bit : corridor2Bit;
      const sideBit: BitValue = isLeftSide ? corridorConfig.leftBit : rightBit;
      const startOffset = corridorBit === '0' ? 1 : 0;

      hallItems.forEach((item, idx) => {
        globalRowNumber += 1;
        const sliceNumber = idx + startOffset;
        if (sliceNumber >= 64 && !overflowHalls.includes(hallId)) {
          overflowHalls.push(hallId);
        }
        const sliceBits = padBinary(sliceNumber % 64, 6);
        const code8 = `${corridorBit}${sliceBits}${sideBit}`;
        const placement = decode8BitToChests(code8, mode);

        if (placement.isZeroCode) {
          zeroCodeItems.push(item.name);
        }

        rawRows.push({
          id: item.id,
          globalRowNumber,
          hallId,
          hallName: hallMeta.name,
          physicalLocation: hallMeta.physicalLocation,
          orderInHall: idx + 1,
          itemName: item.name,
          sectionBits: code8.slice(0, 2) as SectionBits,
          sliceBits,
          sliceNumber,
          corridorBit,
          sideBit,
          sideLabel,
          code8,
          decimalCode: parseInt(code8, 2),
          bank1Chest: placement.bank1,
          bank2Chest: placement.bank2,
          bank3Chest: placement.bank3,
          placementSummary: placement.placementSummary,
          chestCountUsed: placement.activeChests.length,
          isZeroCode: placement.isZeroCode,
        });
      });
    } else {
      const sectionBits = prefixMap[hallId];
      // If a hall with <= 63 items is assigned to section "00", start slices at 1 (000001)
      // so slice 000000 (00000000 = 0 chests) is avoided automatically.
      const startOffset = sectionBits === '00' && hallItems.length <= 63 ? 1 : 0;

      hallItems.forEach((item, idx) => {
        globalRowNumber += 1;
        const sliceNumber = (idx + startOffset) % 64;
        const sliceBits = padBinary(sliceNumber, 6);
        const code8 = `${sectionBits}${sliceBits}`;
        const placement = decode8BitToChests(code8, mode);

        if (placement.isZeroCode) {
          zeroCodeItems.push(item.name);
        }

        rawRows.push({
          id: item.id,
          globalRowNumber,
          hallId,
          hallName: hallMeta.name,
          physicalLocation: hallMeta.physicalLocation,
          orderInHall: idx + 1,
          itemName: item.name,
          sectionBits,
          sliceBits,
          sliceNumber,
          corridorBit: code8[0] as BitValue,
          sideBit: code8[7] as BitValue,
          sideLabel,
          code8,
          decimalCode: parseInt(code8, 2),
          bank1Chest: placement.bank1,
          bank2Chest: placement.bank2,
          bank3Chest: placement.bank3,
          placementSummary: placement.placementSummary,
          chestCountUsed: placement.activeChests.length,
          isZeroCode: placement.isZeroCode,
        });
      });
    }
  }

  const codeCounts = new Map<string, number>();
  const rowByCode = new Map<string, (typeof rawRows)[number]>();
  for (const row of rawRows) {
    codeCounts.set(row.code8, (codeCounts.get(row.code8) ?? 0) + 1);
    rowByCode.set(row.code8, row);
  }

  let collisions = 0;
  let oppositePairsValid = true;
  const rows: EncodedCatalogRow[] = rawRows.map((row) => {
    const hasCollision = (codeCounts.get(row.code8) ?? 0) > 1;
    if (hasCollision) {
      collisions += 1;
    }

    const flippedRightBit: BitValue = row.code8[7] === '1' ? '0' : '1';
    const hasPairBit = layout === 'corridor-side' || layout === 'section-suffix';
    const expectedOppositeCode =
      hasPairBit && !row.isOverflowFallback
        ? `${row.code8.slice(0, 7)}${flippedRightBit}`
        : null;
    const oppositeRow = expectedOppositeCode ? rowByCode.get(expectedOppositeCode) : undefined;

    if (hasPairBit && oppositeRow) {
      const sameCorridor =
        (row.hallId <= 2 && oppositeRow.hallId <= 2) ||
        (row.hallId >= 3 && oppositeRow.hallId >= 3);
      if (!sameCorridor || oppositeRow.orderInHall !== row.orderInHall) {
        oppositePairsValid = false;
      }
    }

    return {
      ...row,
      oppositeItemName: oppositeRow ? oppositeRow.itemName : null,
      oppositeCode8: expectedOppositeCode,
      hasCollision,
    };
  });

  if (layout === 'section-prefix') {
    oppositePairsValid = false;
  }

  const validation: CatalogValidationReport = {
    totalItems: rows.length,
    uniqueCodes: codeCounts.size,
    collisions,
    zeroCodeItems,
    overflowHalls,
    oppositePairsValid,
    isValid: collisions === 0 && zeroCodeItems.length === 0 && overflowHalls.length === 0,
  };

  return { rows, validation };
}

export type ChestCopyFormat =
  | 'stx-command'
  | 'stx-command-minecraft'
  | 'lines'
  | 'csv'
  | 'with-codes';

const MINECRAFT_ITEM_ID_ALIASES: Record<string, string> = {
  'block of iron': 'iron_block',
  'block of gold': 'gold_block',
  'block of redstone': 'redstone_block',
  'block of diamond': 'diamond_block',
  'block of emerald': 'emerald_block',
  'block of coal': 'coal_block',
  'block of copper': 'copper_block',
  'block of netherite': 'netherite_block',
  'block of quartz': 'quartz_block',
  'redstone dust': 'redstone',
  'nether quartz': 'quartz',
  'hay bale': 'hay_block',
  slimeball: 'slime_ball',
  'slime ball': 'slime_ball',
  "jack o'lantern": 'jack_o_lantern',
  'clay ball': 'clay_ball',
  'sugar cane': 'sugar_cane',
  'nether brick': 'nether_brick',
  'nether bricks': 'nether_bricks',
  melon: 'melon',
  'melon slice': 'melon_slice',
  tnt: 'tnt',
};

export function toMinecraftItemId(
  itemName: string,
  options: { namespace?: boolean } = {}
): string {
  const trimmed = itemName.trim();
  const withoutNamespace = trimmed.replace(/^minecraft:/i, '');
  const lower = withoutNamespace.toLowerCase();
  const baseId =
    MINECRAFT_ITEM_ID_ALIASES[lower] ??
    lower
      .replace(/['’]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');

  return options.namespace ? `minecraft:${baseId}` : baseId;
}

export interface ChestManifestEntry {
  chestNumber: number;
  bank: 1 | 2 | 3;
  bankLabel: string;
  chestLabel: string;
  partLabel: string | null;
  items: EncodedCatalogRow[];
}

export function buildChestManifests(rows: EncodedCatalogRow[]): ChestManifestEntry[] {
  const manifests: ChestManifestEntry[] = [];

  // Bank 1: Chests 1-7
  THREE_BIT_CHEST_LABELS.forEach((label, idx) => {
    manifests.push({
      chestNumber: idx + 1,
      bank: 1,
      bankLabel: 'Bank 1 (First 7)',
      chestLabel: label,
      partLabel: null,
      items: rows.filter((r) => r.bank1Chest === label),
    });
  });

  // Bank 2: Chests 8-14
  THREE_BIT_CHEST_LABELS.forEach((label, idx) => {
    manifests.push({
      chestNumber: idx + 8,
      bank: 2,
      bankLabel: 'Bank 2 (Next 7)',
      chestLabel: label,
      partLabel: null,
      items: rows.filter((r) => r.bank2Chest === label),
    });
  });

  // Bank 3: Chests 15-20 (paired chests per 2-bit suffix: 01, 10, 11)
  const bank3Pairs: Array<{ label: Exclude<TwoBitChest, '00'>; chestA: number; chestB: number }> = [
    { label: '01', chestA: 15, chestB: 16 },
    { label: '10', chestA: 17, chestB: 18 },
    { label: '11', chestA: 19, chestB: 20 },
  ];

  for (const pair of bank3Pairs) {
    const matching = rows.filter((r) => r.bank3Chest === pair.label);
    const splitPoint = Math.ceil(matching.length / 2);
    manifests.push({
      chestNumber: pair.chestA,
      bank: 3,
      bankLabel: 'Bank 3 (Final 6)',
      chestLabel: pair.label,
      partLabel: 'Part 1 of 2',
      items: matching.slice(0, splitPoint),
    });
    manifests.push({
      chestNumber: pair.chestB,
      bank: 3,
      bankLabel: 'Bank 3 (Final 6)',
      chestLabel: pair.label,
      partLabel: 'Part 2 of 2',
      items: matching.slice(splitPoint),
    });
  }

  return manifests;
}

export interface ChestDiffStats {
  chestNumber: number;
  isChanged: boolean;
  previousCount: number;
  addedCount: number;
  removedCount: number;
  unchangedCount: number;
  addedItemIds: string[];
  removedItems: EncodedCatalogRow[];
}

export function buildPreviousBaselineManifests(
  items: StorageItemInput[],
  mode: EncodingMode = DEFAULT_ENCODING_MODE
): ChestManifestEntry[] {
  const { rows } = buildEncodedCatalog(items, {
    layout: 'section-prefix',
    prefixMap: DEFAULT_SECTION_PREFIX_MAP,
    mode,
  });
  return buildChestManifests(rows);
}

export function computeChestDiffs(
  currentManifests: ChestManifestEntry[],
  previousManifests: ChestManifestEntry[]
): Map<number, ChestDiffStats> {
  const previousByChest = new Map(previousManifests.map((m) => [m.chestNumber, m]));
  const diffs = new Map<number, ChestDiffStats>();

  for (const current of currentManifests) {
    const previous = previousByChest.get(current.chestNumber);
    const prevItems = previous ? previous.items : [];
    const prevIds = new Set(prevItems.map((i) => i.id));
    const currIds = new Set(current.items.map((i) => i.id));

    const addedItemIds = current.items.filter((i) => !prevIds.has(i.id)).map((i) => i.id);
    const removedItems = prevItems.filter((i) => !currIds.has(i.id));
    const unchangedCount = current.items.length - addedItemIds.length;
    const isChanged = addedItemIds.length > 0 || removedItems.length > 0;

    diffs.set(current.chestNumber, {
      chestNumber: current.chestNumber,
      isChanged,
      previousCount: prevItems.length,
      addedCount: addedItemIds.length,
      removedCount: removedItems.length,
      unchangedCount,
      addedItemIds,
      removedItems,
    });
  }

  return diffs;
}

export function formatChestContentsForCopy(
  manifest: ChestManifestEntry,
  format: ChestCopyFormat = 'stx-command'
): string {
  if (format === 'stx-command' || format === 'stx-command-minecraft') {
    const namespace = format === 'stx-command-minecraft';
    const itemIds = manifest.items.map((item) =>
      toMinecraftItemId(item.itemName, { namespace })
    );
    const prefix = `/stx item_list create encode${manifest.chestNumber} items`;
    return itemIds.length > 0 ? `${prefix} ${itemIds.join(' ')}` : prefix;
  }

  if (manifest.items.length === 0) {
    return '';
  }
  if (format === 'csv') {
    return manifest.items.map((item) => item.itemName).join(', ');
  }
  if (format === 'with-codes') {
    return manifest.items
      .map((item) => `${item.itemName}\t${item.code8}\t(${item.hallName})`)
      .join('\n');
  }
  return manifest.items.map((item) => item.itemName).join('\n');
}

export function formatAllChestsForCopy(
  manifests: ChestManifestEntry[],
  format: ChestCopyFormat = 'stx-command'
): string {
  if (format === 'stx-command' || format === 'stx-command-minecraft') {
    return manifests
      .map((chest) => formatChestContentsForCopy(chest, format))
      .join('\n');
  }

  return manifests
    .map((chest) => {
      const titleParts = [
        `Chest ${chest.chestNumber}`,
        chest.bankLabel,
        `Label ${chest.chestLabel}`,
      ];
      if (chest.partLabel) {
        titleParts.push(chest.partLabel);
      }
      const header = `=== ${titleParts.join(' · ')} (${chest.items.length} ${
        chest.items.length === 1 ? 'item' : 'items'
      }) ===`;
      const body = formatChestContentsForCopy(chest, format);
      return `${header}\n${body}`;
    })
    .join('\n\n');
}

export interface BankBitRanges {
  bank1: string;
  bank2: string;
  bank3: string;
  sideBank: 1 | 3;
}

export function getBankBitRanges(mode: EncodingMode): BankBitRanges {
  if (mode === 'bank3-bank2-bank1' || mode === 'bank3-bank2-bank1-rev') {
    return {
      bank1: 'bits 6–8',
      bank2: 'bits 3–5',
      bank3: 'bits 1–2',
      sideBank: 1,
    };
  }
  if (mode === 'swapped-banks') {
    return {
      bank1: 'bits 4–6',
      bank2: 'bits 1–3',
      bank3: 'bits 7–8',
      sideBank: 3,
    };
  }
  return {
    bank1: 'bits 1–3',
    bank2: 'bits 4–6',
    bank3: 'bits 7–8',
    sideBank: 3,
  };
}

export function getChestOutputContribution(
  manifest: Pick<ChestManifestEntry, 'bank' | 'chestLabel'>,
  mode: EncodingMode
): { targetBitsLabel: string; outputBits: string } {
  const isReversed = mode === 'reversed-banks' || mode === 'bank3-bank2-bank1-rev';
  const outputBits = isReversed ? reverseBits(manifest.chestLabel) : manifest.chestLabel;
  const ranges = getBankBitRanges(mode);

  if (manifest.bank === 1) {
    return {
      targetBitsLabel: ranges.bank1,
      outputBits,
    };
  }
  if (manifest.bank === 2) {
    return {
      targetBitsLabel: ranges.bank2,
      outputBits,
    };
  }
  return {
    targetBitsLabel: ranges.bank3,
    outputBits,
  };
}

export interface HallChestMismatch {
  itemId: string;
  itemName: string;
  hallCode8: string;
  chestCode8: string;
}

export interface HallChestVerificationReport {
  total: number;
  matched: number;
  mismatches: HallChestMismatch[];
  isSynced: boolean;
}

/**
 * Reconstructs each item's 8-bit code solely from which chests (1-20) contain it
 * and verifies exact 1-to-1 equality with the item's hall code.
 */
export function verifyHallMatchesChests(
  rows: EncodedCatalogRow[],
  manifests: ChestManifestEntry[],
  mode: EncodingMode
): HallChestVerificationReport {
  const bank1ByItem = new Map<string, ThreeBitChest[]>();
  const bank2ByItem = new Map<string, ThreeBitChest[]>();
  const bank3ByItem = new Map<string, TwoBitChest[]>();

  for (const chest of manifests) {
    for (const item of chest.items) {
      if (chest.bank === 1) {
        const list = bank1ByItem.get(item.id) ?? [];
        list.push(chest.chestLabel as ThreeBitChest);
        bank1ByItem.set(item.id, list);
      } else if (chest.bank === 2) {
        const list = bank2ByItem.get(item.id) ?? [];
        list.push(chest.chestLabel as ThreeBitChest);
        bank2ByItem.set(item.id, list);
      } else {
        const list = bank3ByItem.get(item.id) ?? [];
        list.push(chest.chestLabel as TwoBitChest);
        bank3ByItem.set(item.id, list);
      }
    }
  }

  const mismatches: HallChestMismatch[] = [];
  let matched = 0;

  for (const row of rows) {
    const b1List = bank1ByItem.get(row.id) ?? [];
    const b2List = bank2ByItem.get(row.id) ?? [];
    const b3List = bank3ByItem.get(row.id) ?? [];

    if (b1List.length > 1 || b2List.length > 1 || b3List.length > 1) {
      mismatches.push({
        itemId: row.id,
        itemName: row.itemName,
        hallCode8: row.code8,
        chestCode8: 'duplicate-chest-entry',
      });
      continue;
    }

    const b1: ThreeBitChest = b1List[0] ?? '000';
    const b2: ThreeBitChest = b2List[0] ?? '000';
    const b3: TwoBitChest = b3List[0] ?? '00';
    const chestCode8 = encodeChestsTo8Bit(b1, b2, b3, mode).code8;

    if (chestCode8 === row.code8) {
      matched += 1;
    } else {
      mismatches.push({
        itemId: row.id,
        itemName: row.itemName,
        hallCode8: row.code8,
        chestCode8,
      });
    }
  }

  return {
    total: rows.length,
    matched,
    mismatches,
    isSynced: mismatches.length === 0 && matched === rows.length,
  };
}

