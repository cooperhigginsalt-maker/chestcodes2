import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { INITIAL_STORAGE_ITEMS } from '../data/items';
import {
  AddressLayout,
  DEFAULT_ADDRESS_LAYOUT,
  DEFAULT_CORRIDOR_SIDE_CONFIG,
  DEFAULT_ENCODING_MODE,
  DEFAULT_SECTION_PREFIX_MAP,
  EncodingMode,
  SEQUENTIAL_SECTION_PREFIX_MAP,
  buildChestManifests,
  buildEncodedCatalog,
  buildPreviousBaselineManifests,
  computeChestDiffs,
  decode8BitToChests,
  encodeChestsTo8Bit,
  formatAllChestsForCopy,
  formatChestContentsForCopy,
  getChestOutputContribution,
  toMinecraftItemId,
  verifyHallMatchesChests,
} from './encoder';
import {
  CHEST_SLOT_CAPACITY,
  buildCategorizedChests,
  formatAllCategoryChestsForCopy,
  formatCategoryChestForCopy,
} from './categories';
import {
  buildHallSlices,
  computeHallChecklistCounts,
  isSliceFullyChecked,
} from './slices';
import {
  MINECRAFT_COLORS,
  buildColorCategories,
  buildWhitelistGroups,
  formatAllStxLists,
  formatStxListCommand,
} from './colorAndWhitelist';
import {
  buildAllEncoderCodesByLast2Bits,
  formatAllCodeGroupsForCopy,
  formatCodeGroupForCopy,
} from './codeLookup';
import { buildExcelWorkbook, exportCatalogToXlsxBytes } from './excelExport';
import {
  BALANCED_QUADRANTS_81_PRESET,
  FARM_WEIGHTED_81_PRESET,
  REMOTE_EXTRA_BULK_TOTAL_SLICES,
  buildExtraBulkHallGroups,
  formatExtraBulkManifestText,
  formatExtraBulkStxCommand,
  getPresetSliceMap,
} from './extraBulk';

test('buildCategorizedChests places all 240 items into 54-slot chests with zero duplicates or omissions', () => {
  const summary = buildCategorizedChests(INITIAL_STORAGE_ITEMS);
  assert.equal(summary.totalItems, 240);
  assert.equal(summary.fittedInFourChests, 216);
  assert.equal(summary.overflowCount, 24);
  assert.equal(summary.buckets.length, 5);

  const seenIds = new Set<string>();
  for (const bucket of summary.buckets) {
    assert.ok(bucket.items.length <= CHEST_SLOT_CAPACITY);
    if (!bucket.isOverflow) {
      assert.equal(bucket.items.length, 54);
    }
    for (const item of bucket.items) {
      seenIds.add(item.id);
    }
  }
  assert.equal(seenIds.size, 240);

  const chest1Space = formatCategoryChestForCopy(summary.buckets[0], 'ids-space');
  assert.equal(chest1Space.split(' ').length, 54);
  assert.equal(summary.buckets[2].items[0].itemId, 'oak_log');
  assert.ok(summary.buckets[3].items.some((i) => i.itemId === 'redstone'));

  const chest4Stx = formatCategoryChestForCopy(summary.buckets[3], 'stx-command');
  assert.ok(chest4Stx.startsWith('/stx item_list create redstone_metals_nether items '));

  const allText = formatAllCategoryChestsForCopy(summary.buckets, 'ids-space');
  assert.ok(allText.includes('Chest 1 · Colored Blocks & Lights (54/54)'));
});

test('buildColorCategories sorts all 240 items into 16 populated Minecraft colors with /stx tags', () => {
  const categories = buildColorCategories(INITIAL_STORAGE_ITEMS);
  assert.equal(categories.length, 16);
  assert.deepEqual(
    categories.map((c) => c.listName),
    MINECRAFT_COLORS.map((c) => c.key)
  );

  const seenIds = new Set<string>();
  for (const cat of categories) {
    assert.ok(cat.items.length > 0, `Color ${cat.listName} should have at least one item`);
    for (const item of cat.items) {
      seenIds.add(item.id);
      assert.match(item.itemId, /^[a-z0-9_]+$/);
    }
  }
  assert.equal(seenIds.size, 240);

  const redBucket = categories.find((c) => c.color === 'red')!;
  assert.ok(redBucket.items.some((i) => i.itemId === 'red_concrete'));
  assert.ok(redBucket.items.some((i) => i.itemId === 'redstone'));

  const cmd = formatStxListCommand(redBucket.listName, redBucket.items, 'stx-command');
  assert.ok(cmd.startsWith('/stx item_list create red items '));
  const tokens = cmd.replace('/stx item_list create red items ', '').split(' ');
  assert.equal(tokens.length, redBucket.items.length);

  const mcCmd = formatStxListCommand('light_blue', categories.find((c) => c.color === 'light_blue')!.items, 'stx-command-minecraft');
  assert.ok(mcCmd.startsWith('/stx item_list create light_blue items minecraft:'));

  const allColorsText = formatAllStxLists(categories, 'stx-command');
  assert.equal(allColorsText.split('\n').length, 16);
});

test('buildWhitelistGroups splits all 240 items into 5 equal 48-item groups whitelist1..whitelist5', () => {
  const groups = buildWhitelistGroups(INITIAL_STORAGE_ITEMS);
  assert.equal(groups.length, 5);

  const seenIds = new Set<string>();
  groups.forEach((group, idx) => {
    assert.equal(group.listName, `whitelist${idx + 1}`);
    assert.equal(group.items.length, 48);
    for (const item of group.items) {
      seenIds.add(item.id);
    }
    const cmd = formatStxListCommand(group.listName, group.items, 'stx-command');
    assert.ok(cmd.startsWith(`/stx item_list create whitelist${idx + 1} items `));
    const itemTags = cmd.replace(`/stx item_list create whitelist${idx + 1} items `, '').split(' ');
    assert.equal(itemTags.length, 48);
  });
  assert.equal(seenIds.size, 240);

  const allWhitelists = formatAllStxLists(groups, 'stx-command');
  assert.equal(allWhitelists.split('\n').length, 5);
});

test('buildAllEncoderCodesByLast2Bits lists all 255 encodable 8-bit codes grouped by 00, 01, 10, 11', () => {
  const { rows } = buildEncodedCatalog(INITIAL_STORAGE_ITEMS, {
    layout: 'corridor-side',
    corridorConfig: DEFAULT_CORRIDOR_SIDE_CONFIG,
    mode: 'bank3-bank2-bank1',
  });

  const groups = buildAllEncoderCodesByLast2Bits(rows, 'bank3-bank2-bank1');
  assert.deepEqual(
    groups.map((g) => g.suffix2),
    ['00', '01', '10', '11']
  );
  assert.deepEqual(
    groups.map((g) => g.totalPossible),
    [63, 64, 64, 64]
  );
  assert.deepEqual(
    groups.map((g) => g.assignedCount),
    [63, 57, 63, 57]
  );

  const seenCodes = new Set<string>();
  for (const group of groups) {
    for (const entry of group.entries) {
      assert.equal(entry.code8.slice(6, 8), group.suffix2);
      seenCodes.add(entry.code8);
      const reEncoded = encodeChestsTo8Bit(
        entry.bank1Chest,
        entry.bank2Chest,
        entry.bank3Chest,
        'bank3-bank2-bank1'
      );
      assert.equal(reEncoded.code8, entry.code8);
    }
  }
  assert.equal(seenCodes.size, 255);
  assert.equal(seenCodes.has('00000000'), false);

  const group10 = groups.find((g) => g.suffix2 === '10')!;
  const oakLogEntry = group10.entries.find((e) => e.code8 === '00000010')!;
  assert.equal(oakLogEntry.assignedRow?.itemName, 'Oak Log');
  assert.equal(oakLogEntry.placementSummary, 'Bank 1: 010');

  const group11 = groups.find((g) => g.suffix2 === '11')!;
  const redstoneEntry = group11.entries.find((e) => e.code8 === '00000011')!;
  assert.equal(redstoneEntry.assignedRow?.itemName, 'Redstone');
  assert.equal(redstoneEntry.placementSummary, 'Bank 1: 011');

  const lines11 = formatCodeGroupForCopy(group11, group11.entries, 'codes-lines').split('\n');
  assert.equal(lines11.length, 64);

  const allText = formatAllCodeGroupsForCopy(
    groups.map((group) => ({ group, entries: group.entries })),
    'codes-space'
  );
  assert.ok(allText.includes('=== Last 2 Bits: 00 (Bank 1: None (000) or Chest 4 (100) · 63 codes) ==='));
  assert.ok(allText.includes('=== Last 2 Bits: 11 (Bank 1: Chest 3 (011) or Chest 7 (111) · 64 codes) ==='));

  // Legacy reversed-banks still maps Dirt (10000111) to 001 + 100 + 11
  const legacyGroups = buildAllEncoderCodesByLast2Bits(rows, 'reversed-banks');
  const legacy11 = legacyGroups.find((g) => g.suffix2 === '11')!;
  const dirtEntry = legacy11.entries.find((e) => e.code8 === '10000111')!;
  assert.equal(dirtEntry.assignedRow?.itemName, 'Dirt');
  assert.equal(dirtEntry.placementSummary, 'Bank 1: 001 + Bank 2: 100 + Bank 3: 11');
});

test('corridor-side encoding sets far-right bit (b7) as Left/Right for all opposite hall pairs', () => {
  const { rows, validation } = buildEncodedCatalog(INITIAL_STORAGE_ITEMS, {
    layout: 'corridor-side',
    corridorConfig: DEFAULT_CORRIDOR_SIDE_CONFIG,
    mode: 'reversed-banks',
  });

  assert.equal(rows.length, 240);
  assert.equal(validation.uniqueCodes, 240);
  assert.equal(validation.collisions, 0);
  assert.equal(validation.zeroCodeItems.length, 0);
  assert.equal(validation.overflowHalls.length, 0);
  assert.equal(validation.oppositePairsValid, true);
  assert.equal(validation.isValid, true);

  const byName = new Map(rows.map((r) => [r.itemName, r]));
  const stone = byName.get('Stone')!;
  const sand = byName.get('Sand')!;
  assert.equal(stone.code8, '10000000');
  assert.equal(sand.code8, '10000001');
  assert.equal(stone.code8.slice(0, 7), sand.code8.slice(0, 7));
  assert.equal(stone.oppositeItemName, 'Sand');
  assert.equal(sand.oppositeItemName, 'Stone');

  const cobblestone = byName.get('Cobblestone')!;
  const redSand = byName.get('Red Sand')!;
  assert.equal(cobblestone.code8, '10000010');
  assert.equal(redSand.code8, '10000011');

  const oakLog = byName.get('Oak Log')!;
  const redstone = byName.get('Redstone')!;
  assert.equal(oakLog.code8, '00000010');
  assert.equal(redstone.code8, '00000011');
  assert.equal(oakLog.code8.slice(0, 7), redstone.code8.slice(0, 7));
  assert.equal(oakLog.oppositeItemName, 'Redstone');

  // Verify every opposite pair in Hall 1/2 (1..51) and Hall 3/4 (1..62)
  const h1 = rows.filter((r) => r.hallId === 1);
  const h2 = rows.filter((r) => r.hallId === 2);
  for (let i = 0; i < h2.length; i++) {
    assert.equal(h1[i].code8.slice(0, 7), h2[i].code8.slice(0, 7));
    assert.equal(h1[i].sideBit, '0');
    assert.equal(h2[i].sideBit, '1');
  }

  const h3 = rows.filter((r) => r.hallId === 3);
  const h4 = rows.filter((r) => r.hallId === 4);
  for (let i = 0; i < h3.length; i++) {
    assert.equal(h3[i].code8.slice(0, 7), h4[i].code8.slice(0, 7));
    assert.equal(h3[i].sideBit, '0');
    assert.equal(h4[i].sideBit, '1');
  }

  // Verify every row round-trips cleanly through the 20-chest encoder
  for (const row of rows) {
    assert.notEqual(row.code8, '00000000');
    const reEncoded = encodeChestsTo8Bit(
      row.bank1Chest,
      row.bank2Chest,
      row.bank3Chest,
      'reversed-banks'
    );
    assert.equal(reEncoded.code8, row.code8);
  }
});

test('computeChestDiffs tracks exact added/removed items vs prior encoding for all 20 chests', () => {
  const { rows } = buildEncodedCatalog(INITIAL_STORAGE_ITEMS, {
    layout: 'corridor-side',
    corridorConfig: DEFAULT_CORRIDOR_SIDE_CONFIG,
    mode: 'reversed-banks',
  });
  const currentManifests = buildChestManifests(rows);
  const previousManifests = buildPreviousBaselineManifests(INITIAL_STORAGE_ITEMS, 'reversed-banks');
  const diffs = computeChestDiffs(currentManifests, previousManifests);

  assert.equal(diffs.size, 20);
  for (let chestNum = 1; chestNum <= 20; chestNum++) {
    const d = diffs.get(chestNum)!;
    assert.equal(d.isChanged, true);
    assert.equal(
      d.unchangedCount + d.addedCount,
      currentManifests[chestNum - 1].items.length
    );
    assert.equal(d.unchangedCount + d.removedCount, d.previousCount);
  }

  // Verify /stx command still formats cleanly on updated chests
  const chest1Stx = formatChestContentsForCopy(currentManifests[0], 'stx-command');
  assert.ok(chest1Stx.startsWith('/stx item_list create encode1 items '));
  assert.ok(chest1Stx.includes('stone'));
});

test('buildHallSlices collapses opposite pairs once with far-right flip bit and tracks checklist counts', () => {
  const { rows } = buildEncodedCatalog(INITIAL_STORAGE_ITEMS, {
    layout: 'corridor-side',
    corridorConfig: DEFAULT_CORRIDOR_SIDE_CONFIG,
    mode: 'reversed-banks',
  });
  const slices = buildHallSlices(rows);

  // Corridor 1: 64 slices (0..63), Corridor 2: 63 slices (1..63) => 127 unique slices
  assert.equal(slices.length, 127);

  const firstSlice = slices[0];
  assert.equal(firstSlice.corridorNumber, 1);
  assert.equal(firstSlice.sliceNumber, 0);
  assert.equal(firstSlice.sharedPrefix7, '1000000');
  assert.equal(firstSlice.codePattern, '1000000[0/1]');
  assert.equal(firstSlice.leftItem?.itemName, 'Stone');
  assert.equal(firstSlice.rightItem?.itemName, 'Sand');

  // Last slice of Corridor 1 (Slice 63) has Left item Brown Wool and no Right item
  const c1Last = slices[63];
  assert.equal(c1Last.sliceNumber, 63);
  assert.equal(c1Last.leftItem?.itemName, 'Brown Wool');
  assert.equal(c1Last.rightItem, null);

  // First slice of Corridor 2 (Slice 1) pairs Oak Log (Left) and Redstone (Right)
  const c2First = slices[64];
  assert.equal(c2First.corridorNumber, 2);
  assert.equal(c2First.sliceNumber, 1);
  assert.equal(c2First.sharedPrefix7, '0000001');
  assert.equal(c2First.leftItem?.itemName, 'Oak Log');
  assert.equal(c2First.rightItem?.itemName, 'Redstone');

  const checked: Record<string, boolean> = {
    [firstSlice.leftItem!.id]: true,
  };
  assert.equal(isSliceFullyChecked(firstSlice, checked), false);
  checked[firstSlice.rightItem!.id] = true;
  assert.equal(isSliceFullyChecked(firstSlice, checked), true);

  const counts = computeHallChecklistCounts(rows, checked);
  assert.equal(counts[0].checked, 1);
  assert.equal(counts[0].total, 64);
  assert.equal(counts[1].checked, 1);
  assert.equal(counts[1].total, 51);
});

test('Excel workbook builds 8 sheets with all 240 items, 127 hall slices, and Status vs Prior markers', () => {
  const { rows } = buildEncodedCatalog(INITIAL_STORAGE_ITEMS, {
    layout: 'corridor-side',
    corridorConfig: DEFAULT_CORRIDOR_SIDE_CONFIG,
    mode: 'reversed-banks',
  });
  const wb = buildExcelWorkbook(rows, DEFAULT_SECTION_PREFIX_MAP, 'reversed-banks', {
    layout: 'corridor-side',
    corridorConfig: DEFAULT_CORRIDOR_SIDE_CONFIG,
    sourceItems: INITIAL_STORAGE_ITEMS,
  });

  assert.equal(wb.SheetNames.length, 8);
  assert.equal(wb.SheetNames[0], 'Master Spreadsheet');
  assert.equal(wb.SheetNames[6], 'Chest Contents (1-20)');
  assert.equal(wb.SheetNames[7], 'Hall Slices (Pairs)');

  const bytes = exportCatalogToXlsxBytes(rows, DEFAULT_SECTION_PREFIX_MAP, 'reversed-banks', {
    layout: 'corridor-side',
    corridorConfig: DEFAULT_CORRIDOR_SIDE_CONFIG,
    sourceItems: INITIAL_STORAGE_ITEMS,
  });
  assert.ok(bytes.byteLength > 5000);

  const parsed = XLSX.read(bytes, { type: 'array' });
  const masterRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
    parsed.Sheets['Master Spreadsheet']
  );
  assert.equal(masterRows.length, 240);
  assert.equal(masterRows[0]['Opposite Item'], 'Sand (10000001)');

  const chestRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
    parsed.Sheets['Chest Contents (1-20)']
  );
  assert.ok(String(chestRows[0]['Status vs Prior']).startsWith('CHANGED'));

  const sliceRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
    parsed.Sheets['Hall Slices (Pairs)']
  );
  assert.equal(sliceRows.length, 127);
  assert.equal(sliceRows[0]['Code Pattern (Flip Bit Far Right)'], '1000000[0/1]');
  assert.equal(sliceRows[0]['Left Chests'], 'Bank 1: 001');
  assert.equal(sliceRows[0]['Right Chests'], 'Bank 1: 001 + Bank 3: 10');
});

test('verifyHallMatchesChests confirms exact 240/240 match between hall codes and 20-chest encoded codes across all layouts and modes', () => {
  const layouts: AddressLayout[] = ['section-suffix', 'corridor-side', 'section-prefix'];
  const modes: EncodingMode[] = [
    'bank3-bank2-bank1',
    'bank3-bank2-bank1-rev',
    'reversed-banks',
    'swapped-banks',
    'direct-msb',
  ];

  for (const layout of layouts) {
    for (const mode of modes) {
      for (const leftBit of ['0', '1'] as const) {
        const corridorConfig = { corridor1Bit: '1' as const, leftBit };
        const { rows } = buildEncodedCatalog(INITIAL_STORAGE_ITEMS, {
          layout,
          corridorConfig,
          mode,
        });
        const manifests = buildChestManifests(rows);
        const report = verifyHallMatchesChests(rows, manifests, mode);

        assert.equal(report.total, 240);
        assert.equal(report.matched, 240);
        assert.equal(report.mismatches.length, 0);
        assert.equal(report.isSynced, true);
      }
    }
  }

  // Verify bank3-bank2-bank1 puts Oak Log (00000010) in Chest 2 and Redstone (00000011) in Chest 3
  const { rows: defaultRows } = buildEncodedCatalog(INITIAL_STORAGE_ITEMS, {
    layout: 'corridor-side',
    corridorConfig: DEFAULT_CORRIDOR_SIDE_CONFIG,
    mode: 'bank3-bank2-bank1',
  });
  const defaultManifests = buildChestManifests(defaultRows);
  for (const chest of defaultManifests) {
    assert.ok(chest.items.length <= 54, `Chest ${chest.chestNumber} has ${chest.items.length} items`);
  }
  const chest2 = defaultManifests.find((m) => m.chestNumber === 2)!;
  const chest3 = defaultManifests.find((m) => m.chestNumber === 3)!;
  assert.ok(chest2.items.some((i) => i.itemName === 'Oak Log'));
  assert.ok(chest3.items.some((i) => i.itemName === 'Redstone'));

  // Verify chest output contribution labels for bank3-bank2-bank1 and legacy reversed-banks
  const b1New = getChestOutputContribution({ bank: 1, chestLabel: '010' }, 'bank3-bank2-bank1');
  assert.equal(b1New.targetBitsLabel, 'bits 6–8');
  assert.equal(b1New.outputBits, '010');
  const b3New = getChestOutputContribution({ bank: 3, chestLabel: '10' }, 'bank3-bank2-bank1');
  assert.equal(b3New.targetBitsLabel, 'bits 1–2');
  assert.equal(b3New.outputBits, '10');

  // Verify dynamic leftBit=1 pattern in buildHallSlices
  const flippedConfig = { corridor1Bit: '1' as const, leftBit: '1' as const };
  const { rows: flippedRows } = buildEncodedCatalog(INITIAL_STORAGE_ITEMS, {
    layout: 'corridor-side',
    corridorConfig: flippedConfig,
    mode: 'bank3-bank2-bank1',
  });
  const flippedSlices = buildHallSlices(flippedRows, flippedConfig);
  assert.equal(flippedSlices[0].leftBit, '1');
  assert.equal(flippedSlices[0].rightBit, '0');
  assert.equal(flippedSlices[0].codePattern, '1000000[1/0]');
  assert.equal(flippedSlices[0].leftItem?.code8, '10000001');
  assert.equal(flippedSlices[0].rightItem?.code8, '10000000');

  const b1 = getChestOutputContribution({ bank: 1, chestLabel: '001' }, 'reversed-banks');
  assert.equal(b1.targetBitsLabel, 'bits 1–3');
  assert.equal(b1.outputBits, '100');
  const b3 = getChestOutputContribution({ bank: 3, chestLabel: '10' }, 'reversed-banks');
  assert.equal(b3.targetBitsLabel, 'bits 7–8');
  assert.equal(b3.outputBits, '01');
});

test('initial catalog contains exact item counts across all 4 halls (240 total)', () => {
  const h1 = INITIAL_STORAGE_ITEMS.filter((i) => i.hallId === 1);
  const h2 = INITIAL_STORAGE_ITEMS.filter((i) => i.hallId === 2);
  const h3 = INITIAL_STORAGE_ITEMS.filter((i) => i.hallId === 3);
  const h4 = INITIAL_STORAGE_ITEMS.filter((i) => i.hallId === 4);

  assert.equal(h1.length, 64);
  assert.equal(h2.length, 51);
  assert.equal(h3.length, 62);
  assert.equal(h4.length, 63);
  assert.equal(INITIAL_STORAGE_ITEMS.length, 240);
});

test('verified prompt example: chests 001, 100, 11 output 10000111', () => {
  const result = encodeChestsTo8Bit('001', '100', '11', 'reversed-banks');
  assert.equal(result.code8, '10000111');
  assert.equal(result.corridorBit, '1');
  assert.equal(result.hallSliceBits, '000011');
  assert.equal(result.hallSliceNumber, 3);
  assert.equal(result.sideBit, '1');

  const decoded = decode8BitToChests('10000111', 'reversed-banks');
  assert.equal(decoded.bank1, '001');
  assert.equal(decoded.bank2, '100');
  assert.equal(decoded.bank3, '11');

  const swapped = encodeChestsTo8Bit('001', '100', '11', 'swapped-banks');
  assert.equal(swapped.code8, '10000111');
});

test('legacy section prefix map encodes all 240 items uniquely with no 00000000 code', () => {
  const { rows, validation } = buildEncodedCatalog(
    INITIAL_STORAGE_ITEMS,
    DEFAULT_SECTION_PREFIX_MAP,
    'reversed-banks'
  );

  assert.equal(rows.length, 240);
  assert.equal(validation.uniqueCodes, 240);
  assert.equal(validation.collisions, 0);
  assert.equal(validation.zeroCodeItems.length, 0);
  assert.equal(validation.overflowHalls.length, 0);
  assert.equal(validation.isValid, true);
});

test('sequential prefix map warns about 00000000 on first item of Hall 1 while keeping zero collisions', () => {
  const { rows, validation } = buildEncodedCatalog(
    INITIAL_STORAGE_ITEMS,
    SEQUENTIAL_SECTION_PREFIX_MAP,
    'reversed-banks'
  );

  assert.equal(rows.length, 240);
  assert.equal(validation.collisions, 0);
  assert.deepEqual(validation.zeroCodeItems, ['Stone']);
  assert.equal(validation.isValid, false);
});

test('toMinecraftItemId maps all 240 items and known aliases to valid Minecraft IDs', () => {
  for (const item of INITIAL_STORAGE_ITEMS) {
    const id = toMinecraftItemId(item.name);
    assert.match(id, /^[a-z0-9_]+$/);
  }
  assert.equal(toMinecraftItemId('Polished Blackstone Bricks'), 'polished_blackstone_bricks');
  assert.equal(toMinecraftItemId('Slime Ball'), 'slime_ball');
  assert.equal(toMinecraftItemId('Melon'), 'melon');
  assert.equal(toMinecraftItemId('Tnt'), 'tnt');
  assert.equal(toMinecraftItemId('Redstone'), 'redstone');
  assert.equal(toMinecraftItemId('Quartz'), 'quartz');
  assert.equal(toMinecraftItemId('Stone', { namespace: true }), 'minecraft:stone');
});

test('buildChestManifests builds all 20 chests and formats /stx item_list create encodeN items commands', () => {
  const { rows } = buildEncodedCatalog(INITIAL_STORAGE_ITEMS, {
    layout: 'corridor-side',
    corridorConfig: DEFAULT_CORRIDOR_SIDE_CONFIG,
    mode: 'reversed-banks',
  });
  const manifests = buildChestManifests(rows);
  assert.equal(manifests.length, 20);
  assert.deepEqual(
    manifests.map((m) => m.chestNumber),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]
  );

  const bank1Total = manifests
    .filter((m) => m.bank === 1)
    .reduce((sum, m) => sum + m.items.length, 0);
  assert.equal(bank1Total, rows.filter((r) => r.bank1Chest !== '000').length);

  const chest15 = manifests.find((m) => m.chestNumber === 15)!;
  const chest16 = manifests.find((m) => m.chestNumber === 16)!;
  const all01 = rows.filter((r) => r.bank3Chest === '01');
  assert.equal(chest15.items.length + chest16.items.length, all01.length);
  const combined01Ids = new Set([
    ...chest15.items.map((i) => i.id),
    ...chest16.items.map((i) => i.id),
  ]);
  assert.equal(combined01Ids.size, all01.length);

  const chest1Stx = formatChestContentsForCopy(manifests[0], 'stx-command');
  const expectedChest1Ids = manifests[0].items.map((i) => toMinecraftItemId(i.itemName)).join(' ');
  assert.equal(chest1Stx, `/stx item_list create encode1 items ${expectedChest1Ids}`);

  const chest2Stx = formatChestContentsForCopy(manifests[1], 'stx-command');
  assert.ok(chest2Stx.startsWith('/stx item_list create encode2 items '));

  const chest20Namespaced = formatChestContentsForCopy(manifests[19], 'stx-command-minecraft');
  assert.ok(chest20Namespaced.startsWith('/stx item_list create encode20 items minecraft:'));

  const allStx = formatAllChestsForCopy(manifests, 'stx-command');
  const allLines = allStx.split('\n');
  assert.equal(allLines.length, 20);
  allLines.forEach((line, idx) => {
    assert.ok(line.startsWith(`/stx item_list create encode${idx + 1} items `));
  });

  const chest1Lines = formatChestContentsForCopy(manifests[0], 'lines');
  assert.equal(chest1Lines.split('\n').length, manifests[0].items.length);
});

test('default section-suffix layout aligns 4 halls to 00/01/10/11 with Stone=10000000 and 1-to-1 encoder match', () => {
  assert.equal(DEFAULT_ADDRESS_LAYOUT, 'section-suffix');
  assert.equal(DEFAULT_ENCODING_MODE, 'bank3-bank2-bank1');

  const { rows, validation } = buildEncodedCatalog(INITIAL_STORAGE_ITEMS, {
    layout: DEFAULT_ADDRESS_LAYOUT,
    corridorConfig: DEFAULT_CORRIDOR_SIDE_CONFIG,
    mode: DEFAULT_ENCODING_MODE,
  });

  assert.equal(rows.length, 240);
  assert.equal(validation.uniqueCodes, 240);
  assert.equal(validation.collisions, 0);
  assert.equal(validation.zeroCodeItems.length, 0);
  assert.equal(validation.overflowHalls.length, 0);
  assert.equal(validation.oppositePairsValid, true);
  assert.equal(validation.isValid, true);

  const byName = new Map(rows.map((r) => [r.itemName, r]));
  const stone = byName.get('Stone')!;
  const cobblestone = byName.get('Cobblestone')!;
  const sand = byName.get('Sand')!;
  const oakLog = byName.get('Oak Log')!;
  const redstone = byName.get('Redstone')!;
  const brownWool = byName.get('Brown Wool')!;

  assert.equal(stone.code8, '10000000');
  assert.equal(stone.placementSummary, 'Bank 3: 10');
  assert.equal(sand.code8, '10000001');
  assert.equal(sand.placementSummary, 'Bank 1: 001 + Bank 3: 10');
  assert.equal(oakLog.code8, '10000010');
  assert.equal(oakLog.placementSummary, 'Bank 1: 010 + Bank 3: 10');
  assert.equal(redstone.code8, '10000011');
  assert.equal(redstone.placementSummary, 'Bank 1: 011 + Bank 3: 10');
  assert.equal(cobblestone.code8, '10000100');
  assert.equal(brownWool.code8, '00000001');
  assert.equal(brownWool.isOverflowFallback, true);

  // All 63 non-fallback Hall 1 items end in 00, Hall 2 in 01, Hall 3 in 10, Hall 4 in 11
  const hall1NonFallback = rows.filter((r) => r.hallId === 1 && !r.isOverflowFallback);
  assert.equal(hall1NonFallback.length, 63);
  for (const r of hall1NonFallback) assert.equal(r.code8.slice(6, 8), '00');
  for (const r of rows.filter((r) => r.hallId === 2)) assert.equal(r.code8.slice(6, 8), '01');
  for (const r of rows.filter((r) => r.hallId === 3)) assert.equal(r.code8.slice(6, 8), '10');
  for (const r of rows.filter((r) => r.hallId === 4)) assert.equal(r.code8.slice(6, 8), '11');

  // Check all 20 chests stay well within 54 slots and verify exact match
  const manifests = buildChestManifests(rows);
  for (const chest of manifests) {
    assert.ok(chest.items.length <= 54, `Chest ${chest.chestNumber} has ${chest.items.length} items`);
  }
  const report = verifyHallMatchesChests(rows, manifests, DEFAULT_ENCODING_MODE);
  assert.equal(report.matched, 240);
  assert.equal(report.isSynced, true);

  // Code groups show 63 / 52 / 62 / 63 assigned items
  const groups = buildAllEncoderCodesByLast2Bits(rows, DEFAULT_ENCODING_MODE);
  assert.deepEqual(
    groups.map((g) => g.assignedCount),
    [63, 52, 62, 63]
  );

  // Hall slices preserve walk order with Stone/Sand at index 0 and Oak Log/Redstone at index 64
  const slices = buildHallSlices(rows, DEFAULT_CORRIDOR_SIDE_CONFIG);
  assert.equal(slices.length, 127);
  assert.equal(slices[0].leftItem?.itemName, 'Stone');
  assert.equal(slices[0].rightItem?.itemName, 'Sand');
  assert.equal(slices[0].codePattern, '1000000[0/1]');
  assert.equal(slices[63].leftItem?.itemName, 'Brown Wool');
  assert.equal(slices[63].isOverflowFallback, true);
  assert.equal(slices[64].leftItem?.itemName, 'Oak Log');
  assert.equal(slices[64].rightItem?.itemName, 'Redstone');
  assert.equal(slices[64].codePattern, '1000001[0/1]');
});

test('extra bulk presets allocate exact 81 slices across all 4 corridor/side halls with valid item IDs', () => {
  const { rows } = buildEncodedCatalog(INITIAL_STORAGE_ITEMS, {
    layout: DEFAULT_ADDRESS_LAYOUT,
    corridorConfig: DEFAULT_CORRIDOR_SIDE_CONFIG,
    mode: DEFAULT_ENCODING_MODE,
  });

  const itemIds = new Set(INITIAL_STORAGE_ITEMS.map((i) => i.id));

  // Verify Farm-Weighted preset (15 + 15 + 25 + 26 = 81)
  assert.equal(
    FARM_WEIGHTED_81_PRESET.reduce((sum, p) => sum + p.slices, 0),
    REMOTE_EXTRA_BULK_TOTAL_SLICES
  );
  for (const p of FARM_WEIGHTED_81_PRESET) {
    assert.ok(itemIds.has(p.itemId), `Missing itemId ${p.itemId}`);
  }
  const farmGroups = buildExtraBulkHallGroups(
    rows,
    getPresetSliceMap('farm-weighted'),
    INITIAL_STORAGE_ITEMS
  );
  assert.deepEqual(
    farmGroups.map((g) => g.totalSlices),
    [15, 15, 25, 26]
  );
  assert.equal(
    farmGroups.reduce((sum, g) => sum + g.totalSlices, 0),
    81
  );

  // Check signature fast-farm picks & 8-bit codes
  const redstoneEntry = farmGroups[3].entries.find((e) => e.itemName === 'Redstone')!;
  const gunpowderEntry = farmGroups[2].entries.find((e) => e.itemName === 'Gunpowder')!;
  const sandEntry = farmGroups[1].entries.find((e) => e.itemName === 'Sand')!;
  const stoneEntry = farmGroups[0].entries.find((e) => e.itemName === 'Stone')!;
  assert.equal(redstoneEntry.slices, 5);
  assert.equal(redstoneEntry.code8, '10000011');
  assert.equal(gunpowderEntry.slices, 5);
  assert.equal(sandEntry.slices, 5);
  assert.equal(sandEntry.code8, '10000001');
  assert.equal(stoneEntry.slices, 4);
  assert.equal(stoneEntry.code8, '10000000');

  // Verify Balanced 4-Side preset (20 + 20 + 21 + 20 = 81)
  assert.equal(
    BALANCED_QUADRANTS_81_PRESET.reduce((sum, p) => sum + p.slices, 0),
    REMOTE_EXTRA_BULK_TOTAL_SLICES
  );
  for (const p of BALANCED_QUADRANTS_81_PRESET) {
    assert.ok(itemIds.has(p.itemId), `Missing itemId ${p.itemId}`);
  }
  const balancedGroups = buildExtraBulkHallGroups(
    rows,
    getPresetSliceMap('balanced-quadrants'),
    INITIAL_STORAGE_ITEMS
  );
  assert.deepEqual(
    balancedGroups.map((g) => g.totalSlices),
    [20, 20, 21, 20]
  );

  // Verify /stx command & manifest text formatting
  const stxCmd = formatExtraBulkStxCommand('extra_bulk_h4', farmGroups[3].entries);
  assert.ok(stxCmd.startsWith('/stx item_list create extra_bulk_h4 items '));
  assert.ok(stxCmd.includes('redstone'));
  const manifest = formatExtraBulkManifestText(farmGroups);
  assert.ok(manifest.includes('Extra Bulk Slice Plan (81/81 slices)'));
  assert.ok(manifest.includes('Hall 4 (Corridor 2 · Right) · 26 slices'));
});
