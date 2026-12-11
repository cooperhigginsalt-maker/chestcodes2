import {
  BitValue,
  CorridorSideConfig,
  DEFAULT_CORRIDOR_SIDE_CONFIG,
  EncodedCatalogRow,
} from './encoder';

export interface HallSliceRow {
  sliceKey: string;
  hallSlot: number;
  corridorNumber: 1 | 2;
  corridorName: string;
  corridorBit: BitValue;
  sliceNumber: number;
  sliceBits: string;
  sharedPrefix7: string;
  leftBit: BitValue;
  rightBit: BitValue;
  codePattern: string;
  isOverflowFallback: boolean;
  leftItem: EncodedCatalogRow | null;
  rightItem: EncodedCatalogRow | null;
}

export interface HallChecklistCounts {
  hallId: 1 | 2 | 3 | 4;
  hallName: string;
  physicalLocation: string;
  checked: number;
  total: number;
}

/**
 * Collapses opposite-wall items (e.g. Stone & Sand, Oak Log & Redstone) into
 * single unique corridor slice rows whose left-to-right 7-bit prefix matches
 * and whose far-right bit (bit 8) flips between Left and Right.
 */
export function buildHallSlices(
  rows: EncodedCatalogRow[],
  corridorConfig: CorridorSideConfig = DEFAULT_CORRIDOR_SIDE_CONFIG
): HallSliceRow[] {
  const sliceMap = new Map<string, HallSliceRow>();
  const leftBit: BitValue = corridorConfig.leftBit;
  const rightBit: BitValue = leftBit === '0' ? '1' : '0';

  for (const row of rows) {
    const corridorNumber: 1 | 2 = row.hallId <= 2 ? 1 : 2;
    const corridorName =
      corridorNumber === 1 ? 'Corridor 1 (Halls 1 & 2)' : 'Corridor 2 (Halls 3 & 4)';
    const sharedPrefix7 = row.code8.slice(0, 7);
    const hallSlot = row.orderInHall;
    const sliceKey = `c${corridorNumber}-slot${hallSlot}`;
    const isFallback = Boolean(row.isOverflowFallback);

    let entry = sliceMap.get(sliceKey);
    if (!entry) {
      entry = {
        sliceKey,
        hallSlot,
        corridorNumber,
        corridorName,
        corridorBit: row.corridorBit,
        sliceNumber: row.sliceNumber,
        sliceBits: row.sliceBits,
        sharedPrefix7,
        leftBit,
        rightBit,
        codePattern: isFallback ? row.code8 : `${sharedPrefix7}[${leftBit}/${rightBit}]`,
        isOverflowFallback: isFallback,
        leftItem: null,
        rightItem: null,
      };
      sliceMap.set(sliceKey, entry);
    }

    if (row.sideLabel === 'Left') {
      entry.leftItem = row;
    } else {
      entry.rightItem = row;
    }
  }

  return Array.from(sliceMap.values()).sort((a, b) => {
    if (a.corridorNumber !== b.corridorNumber) {
      return a.corridorNumber - b.corridorNumber;
    }
    return a.hallSlot - b.hallSlot;
  });
}

export function isSliceFullyChecked(
  slice: HallSliceRow,
  checkedIds: Record<string, boolean>
): boolean {
  const leftDone = !slice.leftItem || Boolean(checkedIds[slice.leftItem.id]);
  const rightDone = !slice.rightItem || Boolean(checkedIds[slice.rightItem.id]);
  return Boolean(slice.leftItem || slice.rightItem) && leftDone && rightDone;
}

export function isSlicePartiallyChecked(
  slice: HallSliceRow,
  checkedIds: Record<string, boolean>
): boolean {
  const leftDone = Boolean(slice.leftItem && checkedIds[slice.leftItem.id]);
  const rightDone = Boolean(slice.rightItem && checkedIds[slice.rightItem.id]);
  return (leftDone || rightDone) && !isSliceFullyChecked(slice, checkedIds);
}

export function computeHallChecklistCounts(
  rows: EncodedCatalogRow[],
  checkedIds: Record<string, boolean>
): HallChecklistCounts[] {
  const specs: Array<{ hallId: 1 | 2 | 3 | 4; hallName: string; physicalLocation: string }> = [
    { hallId: 1, hallName: 'Hall 1', physicalLocation: 'Corridor 1 · Left' },
    { hallId: 2, hallName: 'Hall 2', physicalLocation: 'Corridor 1 · Right' },
    { hallId: 3, hallName: 'Hall 3', physicalLocation: 'Corridor 2 · Left' },
    { hallId: 4, hallName: 'Hall 4', physicalLocation: 'Corridor 2 · Right' },
  ];

  return specs.map((spec) => {
    const hallRows = rows.filter((r) => r.hallId === spec.hallId);
    const checked = hallRows.filter((r) => Boolean(checkedIds[r.id])).length;
    return {
      ...spec,
      checked,
      total: hallRows.length,
    };
  });
}
