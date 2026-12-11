import {
  DEFAULT_ENCODING_MODE,
  EncodedCatalogRow,
  EncodingMode,
  ThreeBitChest,
  TwoBitChest,
  decode8BitToChests,
  padBinary,
} from './encoder';

export type TwoBitSuffix = '00' | '01' | '10' | '11';

export const TWO_BIT_SUFFIXES: TwoBitSuffix[] = ['00', '01', '10', '11'];

export interface EncoderCodeEntry {
  code8: string;
  prefix6: string;
  suffix2: TwoBitSuffix;
  decimal: number;
  bank1Chest: ThreeBitChest;
  bank2Chest: ThreeBitChest;
  bank3Chest: TwoBitChest;
  placementSummary: string;
  assignedRow: EncodedCatalogRow | null;
}

export interface EncoderSuffixGroup {
  suffix2: TwoBitSuffix;
  bank3Chest: TwoBitChest;
  originDescription: string;
  totalPossible: number;
  assignedCount: number;
  entries: EncoderCodeEntry[];
}

export type CodeGroupCopyFormat = 'codes-lines' | 'codes-space' | 'table';

function describeSuffixOrigin(
  suffix2: TwoBitSuffix,
  bank3Chest: TwoBitChest,
  mode: EncodingMode
): string {
  if (mode === 'bank3-bank2-bank1') {
    switch (suffix2) {
      case '00':
        return 'Bank 1: None (000) or Chest 4 (100)';
      case '01':
        return 'Bank 1: Chest 1 (001) or Chest 5 (101)';
      case '10':
        return 'Bank 1: Chest 2 (010) or Chest 6 (110)';
      case '11':
        return 'Bank 1: Chest 3 (011) or Chest 7 (111)';
    }
  }

  if (mode === 'bank3-bank2-bank1-rev') {
    switch (suffix2) {
      case '00':
        return 'Bank 1: None (000) or Chest 1 (001)';
      case '01':
        return 'Bank 1: Chest 4 (100) or Chest 5 (101)';
      case '10':
        return 'Bank 1: Chest 2 (010) or Chest 3 (011)';
      case '11':
        return 'Bank 1: Chest 6 (110) or Chest 7 (111)';
    }
  }

  switch (bank3Chest) {
    case '00':
      return 'No Bank 3 chest';
    case '01':
      return 'Bank 3: 01 (Chests 15–16)';
    case '10':
      return 'Bank 3: 10 (Chests 17–18)';
    case '11':
      return 'Bank 3: 11 (Chests 19–20)';
  }
}

/**
 * Generates all 255 encodable 8-bit codes (00000001–11111111) produced by the
 * 20-chest encoder, grouped by their last 2 bits (00, 01, 10, 11) and annotated
 * with chest placements and any assigned storage item.
 */
export function buildAllEncoderCodesByLast2Bits(
  rows: EncodedCatalogRow[],
  mode: EncodingMode = DEFAULT_ENCODING_MODE
): EncoderSuffixGroup[] {
  const rowByCode = new Map<string, EncodedCatalogRow>();
  for (const row of rows) {
    rowByCode.set(row.code8, row);
  }

  const buckets = new Map<TwoBitSuffix, EncoderCodeEntry[]>([
    ['00', []],
    ['01', []],
    ['10', []],
    ['11', []],
  ]);

  for (let value = 1; value <= 255; value++) {
    const code8 = padBinary(value, 8);
    const prefix6 = code8.slice(0, 6);
    const suffix2 = code8.slice(6, 8) as TwoBitSuffix;
    const placement = decode8BitToChests(code8, mode);
    const assignedRow = rowByCode.get(code8) ?? null;

    buckets.get(suffix2)!.push({
      code8,
      prefix6,
      suffix2,
      decimal: value,
      bank1Chest: placement.bank1,
      bank2Chest: placement.bank2,
      bank3Chest: placement.bank3,
      placementSummary: placement.placementSummary,
      assignedRow,
    });
  }

  return TWO_BIT_SUFFIXES.map((suffix2) => {
    const entries = buckets.get(suffix2)!;
    const sampleBank3 = entries[0]?.bank3Chest ?? '00';
    return {
      suffix2,
      bank3Chest: sampleBank3,
      originDescription: describeSuffixOrigin(suffix2, sampleBank3, mode),
      totalPossible: entries.length,
      assignedCount: entries.filter((e) => e.assignedRow !== null).length,
      entries,
    };
  });
}

export function formatCodeGroupForCopy(
  group: EncoderSuffixGroup,
  entries: EncoderCodeEntry[],
  format: CodeGroupCopyFormat = 'table'
): string {
  if (format === 'codes-space') {
    return entries.map((e) => e.code8).join(' ');
  }
  if (format === 'codes-lines') {
    return entries.map((e) => e.code8).join('\n');
  }
  return entries
    .map((e) => {
      const itemLabel = e.assignedRow
        ? `${e.assignedRow.hallName}: ${e.assignedRow.itemName}`
        : 'Spare (unassigned)';
      return `${e.code8}\t${e.placementSummary}\t${itemLabel}`;
    })
    .join('\n');
}

export function formatAllCodeGroupsForCopy(
  groups: Array<{ group: EncoderSuffixGroup; entries: EncoderCodeEntry[] }>,
  format: CodeGroupCopyFormat = 'table'
): string {
  return groups
    .map(({ group, entries }) => {
      const header = `=== Last 2 Bits: ${group.suffix2} (${group.originDescription} · ${entries.length} codes) ===`;
      return `${header}\n${formatCodeGroupForCopy(group, entries, format)}`;
    })
    .join('\n\n');
}
