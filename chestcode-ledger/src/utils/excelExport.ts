import * as XLSX from 'xlsx';
import { HALL_DEFINITIONS, HallId, INITIAL_STORAGE_ITEMS, StorageItemInput } from '../data/items';
import {
  AddressLayout,
  BANK_3_CHEST_SLOTS,
  CorridorSideConfig,
  DEFAULT_ADDRESS_LAYOUT,
  DEFAULT_CORRIDOR_SIDE_CONFIG,
  ENCODING_MODE_INFO,
  EncodedCatalogRow,
  EncodingMode,
  SectionPrefixMap,
  THREE_BIT_CHEST_LABELS,
  buildChestManifests,
  buildPreviousBaselineManifests,
  computeChestDiffs,
  encodeChestsTo8Bit,
  formatChestContentsForCopy,
  getBankBitRanges,
  getChestOutputContribution,
  toMinecraftItemId,
} from './encoder';
import { buildHallSlices } from './slices';

export interface ExcelWorkbookOptions {
  layout?: AddressLayout;
  corridorConfig?: CorridorSideConfig;
  sourceItems?: StorageItemInput[];
}

function rowsToSheetData(rows: EncodedCatalogRow[], layout: AddressLayout) {
  return rows.map((row) => ({
    '#': row.globalRowNumber,
    Hall: row.hallName,
    'Physical Side': row.physicalLocation,
    'Hall Slot': row.orderInHall,
    'Item Name': row.itemName,
    '8-Bit Code': row.code8,
    ...(layout === 'section-suffix'
      ? {
          'Slice (First 6 Bits)': row.sliceBits,
          'Corridor Bit (b7)': row.corridorBit,
          'Side Bit (b8)': `${row.sideBit} (${row.sideLabel})`,
          'Opposite Item': row.oppositeItemName
            ? `${row.oppositeItemName} (${row.oppositeCode8})`
            : row.isOverflowFallback
              ? 'Spare fallback (00000001)'
              : `Unpaired (${row.oppositeCode8})`,
        }
      : layout === 'corridor-side'
        ? {
            'Corridor Bit (b0)': row.corridorBit,
            'Slice (6b)': row.sliceBits,
            'Side Bit (b7, 1st Sent)': `${row.sideBit} (${row.sideLabel})`,
            'Opposite Item': row.oppositeItemName
              ? `${row.oppositeItemName} (${row.oppositeCode8})`
              : `Unpaired (${row.oppositeCode8})`,
          }
        : {
            'Section (First 2 Bits)': row.sectionBits,
            'Slice (Last 6 Bits)': row.sliceBits,
          }),
    'Slice #': row.sliceNumber,
    'Bank 1 Chest (First 7: 001-111)': row.bank1Chest === '000' ? 'None (000)' : row.bank1Chest,
    'Bank 2 Chest (Next 7: 001-111)': row.bank2Chest === '000' ? 'None (000)' : row.bank2Chest,
    'Bank 3 Chest (Final 6: 01/10/11)': row.bank3Chest === '00' ? 'None (00)' : row.bank3Chest,
    'Chest Placement': row.placementSummary,
    Decimal: row.decimalCode,
  }));
}

function setColumnWidths(ws: XLSX.WorkSheet, widths: number[]) {
  ws['!cols'] = widths.map((wch) => ({ wch }));
}

export function buildExcelWorkbook(
  rows: EncodedCatalogRow[],
  prefixMap: SectionPrefixMap,
  mode: EncodingMode,
  options: ExcelWorkbookOptions = {}
): XLSX.WorkBook {
  const layout = options.layout ?? DEFAULT_ADDRESS_LAYOUT;
  const corridorConfig = options.corridorConfig ?? DEFAULT_CORRIDOR_SIDE_CONFIG;
  const sourceItems = options.sourceItems ?? INITIAL_STORAGE_ITEMS;

  const wb = XLSX.utils.book_new();
  const colWidths =
    layout === 'section-suffix' || layout === 'corridor-side'
      ? [6, 9, 18, 10, 28, 12, 18, 16, 22, 32, 9, 26, 26, 26, 38, 9]
      : [6, 9, 18, 10, 28, 12, 20, 18, 9, 26, 26, 26, 38, 9];

  // Master sheet with all items
  const masterSheet = XLSX.utils.json_to_sheet(rowsToSheetData(rows, layout));
  setColumnWidths(masterSheet, colWidths);
  XLSX.utils.book_append_sheet(wb, masterSheet, 'Master Spreadsheet');

  // Individual sheet per Hall (1-4)
  for (const hall of HALL_DEFINITIONS) {
    const hallRows = rows.filter((r) => r.hallId === hall.id);
    const sheet = XLSX.utils.json_to_sheet(rowsToSheetData(hallRows, layout));
    setColumnWidths(sheet, colWidths);
    const shortLocation = hall.physicalLocation.replace('Corridor ', 'C').replace(' · ', '-');
    XLSX.utils.book_append_sheet(wb, sheet, `${hall.name} (${shortLocation})`);
  }

  // 20-Chest Layout & Wiring Reference Sheet
  const layoutRows: Array<Record<string, string | number>> = [];
  const ranges = getBankBitRanges(mode);

  THREE_BIT_CHEST_LABELS.forEach((label, idx) => {
    const contrib = getChestOutputContribution({ bank: 1, chestLabel: label }, mode);
    layoutRows.push({
      'Chest #': idx + 1,
      Group: 'Bank 1 (Chests 1-7)',
      'Chest Label': label,
      'Outputs To': contrib.targetBitsLabel + (ranges.sideBank === 1 ? ' (Bit 8 = Side)' : ''),
      'Bit Contribution': contrib.outputBits,
    });
  });

  THREE_BIT_CHEST_LABELS.forEach((label, idx) => {
    const contrib = getChestOutputContribution({ bank: 2, chestLabel: label }, mode);
    layoutRows.push({
      'Chest #': idx + 8,
      Group: 'Bank 2 (Chests 8-14)',
      'Chest Label': label,
      'Outputs To': contrib.targetBitsLabel,
      'Bit Contribution': contrib.outputBits,
    });
  });

  BANK_3_CHEST_SLOTS.forEach((slot) => {
    const contrib = getChestOutputContribution({ bank: 3, chestLabel: slot.label }, mode);
    layoutRows.push({
      'Chest #': slot.chestNumber,
      Group: 'Bank 3 (Chests 15-20)',
      'Chest Label': slot.pairLabel,
      'Outputs To': contrib.targetBitsLabel + (ranges.sideBank === 3 ? ' (Bit 8 = Side)' : ''),
      'Bit Contribution': contrib.outputBits,
    });
  });

  const exampleOut = encodeChestsTo8Bit('001', '100', '11', mode);
  layoutRows.push({
    'Chest #': '-',
    Group: 'Encoding Rule',
    'Chest Label': ENCODING_MODE_INFO[mode].shortFormula,
    'Outputs To': 'Example (001 + 100 + 11)',
    'Bit Contribution': exampleOut.code8,
  });

  const corr2Bit = corridorConfig.corridor1Bit === '1' ? '0' : '1';
  const rightBit = corridorConfig.leftBit === '1' ? '0' : '1';

  for (const hallId of [1, 2, 3, 4] as HallId[]) {
    const hall = HALL_DEFINITIONS.find((h) => h.id === hallId)!;
    const count = rows.filter((r) => r.hallId === hallId).length;
    const isLeft = hallId === 1 || hallId === 3;
    const cBit = hallId <= 2 ? corridorConfig.corridor1Bit : corr2Bit;
    const sBit = isLeft ? corridorConfig.leftBit : rightBit;
    const suffixBits = `${hallId <= 2 ? '0' : '1'}${sBit}`;
    layoutRows.push({
      'Chest #': `H${hallId}`,
      Group: `${hall.name} (${hall.physicalLocation})`,
      'Chest Label':
        layout === 'section-suffix'
          ? `Last 2 Bits ··${suffixBits} (${isLeft ? 'Left' : 'Right'})`
          : layout === 'corridor-side'
            ? `Corridor ${cBit} · Side ${sBit} (${isLeft ? 'Left' : 'Right'})`
            : `Prefix ${prefixMap[hallId]}`,
      'Outputs To': `${count} / 64 slices`,
      'Bit Contribution': hall.summary,
    });
  }

  const layoutSheet = XLSX.utils.json_to_sheet(layoutRows);
  setColumnWidths(layoutSheet, [10, 28, 30, 26, 62]);
  XLSX.utils.book_append_sheet(wb, layoutSheet, '20-Chest Layout');

  // Chest Contents (1-20) sheet with change markers vs previous encoding
  const manifests = buildChestManifests(rows);
  const previousManifests = buildPreviousBaselineManifests(sourceItems, mode);
  const diffs = computeChestDiffs(manifests, previousManifests);
  const chestContentRows: Array<Record<string, string | number>> = [];

  for (const chest of manifests) {
    const stxCommand = formatChestContentsForCopy(chest, 'stx-command');
    const diff = diffs.get(chest.chestNumber);
    const statusLabel =
      diff && diff.isChanged
        ? `CHANGED (+${diff.addedCount} / -${diff.removedCount})`
        : 'Unchanged';

    chest.items.forEach((item, idx) => {
      chestContentRows.push({
        'Chest #': chest.chestNumber,
        'STX List': `encode${chest.chestNumber}`,
        'Status vs Prior': statusLabel,
        Bank: chest.bankLabel,
        'Chest Label': chest.partLabel
          ? `${chest.chestLabel} (${chest.partLabel})`
          : chest.chestLabel,
        'Slot #': idx + 1,
        'Item Name': item.itemName,
        'Minecraft ID': toMinecraftItemId(item.itemName),
        Hall: item.hallName,
        '8-Bit Code': item.code8,
        'STX Command': idx === 0 ? stxCommand : '',
      });
    });
  }
  const chestContentsSheet = XLSX.utils.json_to_sheet(chestContentRows);
  setColumnWidths(chestContentsSheet, [10, 12, 24, 20, 20, 9, 28, 28, 10, 12, 80]);
  XLSX.utils.book_append_sheet(wb, chestContentsSheet, 'Chest Contents (1-20)');

  // Deduplicated Hall Slices sheet (opposite pairs shown once with far-right flip bit)
  const hallSlices = buildHallSlices(rows, corridorConfig);
  const hallSliceRows = hallSlices.map((s) => ({
    Corridor: s.corridorName,
    'Hall Slot': s.hallSlot,
    'Slice #': s.sliceNumber,
    '7-Bit Base (Left-to-Right)': s.sharedPrefix7,
    'Code Pattern (Flip Bit Far Right)': s.codePattern,
    'Left Hall': s.leftItem?.hallName ?? (s.corridorNumber === 1 ? 'Hall 1' : 'Hall 3'),
    [`Left Item (Bit ${s.leftBit})`]: s.leftItem?.itemName ?? 'Spare slot',
    'Left 8-Bit Code': s.leftItem?.code8 ?? `${s.sharedPrefix7}${s.leftBit}`,
    'Left Chests': s.leftItem?.placementSummary ?? 'None',
    'Right Hall': s.rightItem?.hallName ?? (s.corridorNumber === 1 ? 'Hall 2' : 'Hall 4'),
    [`Right Item (Bit ${s.rightBit})`]: s.rightItem?.itemName ?? 'Spare slot',
    'Right 8-Bit Code':
      s.rightItem?.code8 ?? (s.isOverflowFallback ? 'Spare' : `${s.sharedPrefix7}${s.rightBit}`),
    'Right Chests': s.rightItem?.placementSummary ?? 'None',
  }));
  const hallSlicesSheet = XLSX.utils.json_to_sheet(hallSliceRows);
  setColumnWidths(hallSlicesSheet, [26, 10, 9, 24, 30, 10, 28, 16, 36, 10, 28, 16, 36]);
  XLSX.utils.book_append_sheet(wb, hallSlicesSheet, 'Hall Slices (Pairs)');

  return wb;
}

export function exportCatalogToXlsxBytes(
  rows: EncodedCatalogRow[],
  prefixMap: SectionPrefixMap,
  mode: EncodingMode,
  options: ExcelWorkbookOptions = {}
): Uint8Array {
  const wb = buildExcelWorkbook(rows, prefixMap, mode, options);
  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as Uint8Array;
}

export function downloadCatalogAsXlsx(
  rows: EncodedCatalogRow[],
  prefixMap: SectionPrefixMap,
  mode: EncodingMode,
  filename = 'minecraft-8bit-chest-codes.xlsx',
  options: ExcelWorkbookOptions = {}
): void {
  const bytes = exportCatalogToXlsxBytes(rows, prefixMap, mode, options);
  const blob = new Blob([bytes.buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
