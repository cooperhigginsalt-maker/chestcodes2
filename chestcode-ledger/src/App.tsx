import { useEffect, useMemo, useState } from 'react';
import { CategoryChestsView } from './components/CategoryChestsView';
import { ChestContentsView } from './components/ChestContentsView';
import { ChestSimulator } from './components/ChestSimulator';
import { CodesBySuffixView } from './components/CodesBySuffixView';
import { ColorAndWhitelistView } from './components/ColorAndWhitelistView';
import { ExtraBulkView } from './components/ExtraBulkView';
import { HallMappingPanel } from './components/HallMappingPanel';
import { HallSlicesView } from './components/HallSlicesView';
import { SpreadsheetTable } from './components/SpreadsheetTable';
import { TopBar, WorkspaceView } from './components/TopBar';
import { WiringGuide } from './components/WiringGuide';
import { HALL_DEFINITIONS, HallId, INITIAL_STORAGE_ITEMS, StorageItemInput } from './data/items';
import {
  AddressLayout,
  CorridorSideConfig,
  DEFAULT_ADDRESS_LAYOUT,
  DEFAULT_CORRIDOR_SIDE_CONFIG,
  DEFAULT_ENCODING_MODE,
  DEFAULT_SECTION_PREFIX_MAP,
  EncodedCatalogRow,
  EncodingMode,
  SectionPrefixMap,
  ThreeBitChest,
  TwoBitChest,
  buildEncodedCatalog,
} from './utils/encoder';
import { downloadCatalogAsXlsx } from './utils/excelExport';
import { ExtraBulkPresetId, getPresetSliceMap } from './utils/extraBulk';

const CHECKLIST_STORAGE_KEY = 'chestcode_checked_items_v1';
const EXTRA_BULK_SLICES_STORAGE_KEY = 'chestcode_extra_bulk_slices_v1';
const EXTRA_BULK_PRESET_STORAGE_KEY = 'chestcode_extra_bulk_preset_v1';

function loadCheckedIds(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, boolean>;
    }
  } catch {
    // Ignore storage errors
  }
  return {};
}

function loadExtraBulkPreset(): ExtraBulkPresetId {
  try {
    const raw = window.localStorage.getItem(EXTRA_BULK_PRESET_STORAGE_KEY);
    if (raw === 'balanced-quadrants' || raw === 'farm-weighted') {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return 'farm-weighted';
}

function loadExtraBulkSlices(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(EXTRA_BULK_SLICES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object') {
        const sanitized: Record<string, number> = {};
        for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
          if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
            sanitized[key] = Math.floor(val);
          }
        }
        if (Object.keys(sanitized).length > 0) {
          return sanitized;
        }
      }
    }
  } catch {
    // Ignore storage errors
  }
  return getPresetSliceMap('farm-weighted');
}

export default function App() {
  const [activeView, setActiveView] = useState<WorkspaceView>('spreadsheet');
  const [items, setItems] = useState<StorageItemInput[]>(INITIAL_STORAGE_ITEMS);
  const [layout, setLayout] = useState<AddressLayout>(DEFAULT_ADDRESS_LAYOUT);
  const [corridorConfig, setCorridorConfig] = useState<CorridorSideConfig>(
    DEFAULT_CORRIDOR_SIDE_CONFIG
  );
  const [prefixMap, setPrefixMap] = useState<SectionPrefixMap>(DEFAULT_SECTION_PREFIX_MAP);
  const [mode, setMode] = useState<EncodingMode>(DEFAULT_ENCODING_MODE);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>(loadCheckedIds);
  const [extraBulkPreset, setExtraBulkPreset] = useState<ExtraBulkPresetId>(loadExtraBulkPreset);
  const [extraBulkSlices, setExtraBulkSlices] =
    useState<Record<string, number>>(loadExtraBulkSlices);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // Ignore storage errors
    }
  }, [checkedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(EXTRA_BULK_PRESET_STORAGE_KEY, extraBulkPreset);
      window.localStorage.setItem(EXTRA_BULK_SLICES_STORAGE_KEY, JSON.stringify(extraBulkSlices));
    } catch {
      // Ignore storage errors
    }
  }, [extraBulkPreset, extraBulkSlices]);

  const handleChangeExtraBulkSlices = (itemId: string, nextSlices: number) => {
    setExtraBulkSlices((prev) => {
      const next = { ...prev };
      if (nextSlices <= 0) {
        delete next[itemId];
      } else {
        next[itemId] = Math.floor(nextSlices);
      }
      return next;
    });
  };

  const handleApplyExtraBulkPreset = (preset: ExtraBulkPresetId) => {
    setExtraBulkPreset(preset);
    setExtraBulkSlices(getPresetSliceMap(preset));
  };

  const handleToggleItem = (itemId: string) => {
    setCheckedIds((prev) => {
      const next = { ...prev };
      if (next[itemId]) {
        delete next[itemId];
      } else {
        next[itemId] = true;
      }
      return next;
    });
  };

  const handleSetItemsChecked = (itemIds: string[], checked: boolean) => {
    setCheckedIds((prev) => {
      const next = { ...prev };
      for (const id of itemIds) {
        if (checked) {
          next[id] = true;
        } else {
          delete next[id];
        }
      }
      return next;
    });
  };

  const handleClearChecklist = () => {
    setCheckedIds({});
  };

  // Simulator chest states initialized to Stone (000 + 000 + 10 => 10000000)
  const [simBank1, setSimBank1] = useState<ThreeBitChest>('000');
  const [simBank2, setSimBank2] = useState<ThreeBitChest>('000');
  const [simBank3, setSimBank3] = useState<TwoBitChest>('10');
  const [simBank3SlotId, setSimBank3SlotId] = useState<string | null>('b3-3');

  const { rows, validation } = useMemo(
    () =>
      buildEncodedCatalog(items, {
        layout,
        corridorConfig,
        prefixMap,
        mode,
      }),
    [items, layout, corridorConfig, prefixMap, mode]
  );

  const handleDownloadExcel = () => {
    downloadCatalogAsXlsx(rows, prefixMap, mode, 'minecraft-8bit-chest-codes.xlsx', {
      layout,
      corridorConfig,
      sourceItems: items,
    });
  };

  const handleExportCsv = () => {
    const isPairedLayout = layout === 'section-suffix' || layout === 'corridor-side';
    const header = [
      '#',
      'Hall',
      'Physical Side',
      'Hall Slot',
      'Item Name',
      '8-Bit Code',
      ...(layout === 'section-suffix'
        ? ['Slice (First 6b)', 'Corridor Bit (b7)', 'Side Bit (b8)', 'Opposite Item']
        : layout === 'corridor-side'
          ? ['Corridor Bit', 'Slice (6b)', 'Side Bit (1st Sent)', 'Opposite Item']
          : ['Section (2b)', 'Slice (6b)']),
      'Slice #',
      'Bank 1 Chest',
      'Bank 2 Chest',
      'Bank 3 Chest',
      'Chest Placement',
      'Decimal',
    ];
    const lines = [
      header.join(','),
      ...rows.map((r) =>
        [
          r.globalRowNumber,
          `"${r.hallName}"`,
          `"${r.physicalLocation}"`,
          r.orderInHall,
          `"${r.itemName.replace(/"/g, '""')}"`,
          `"${r.code8}"`,
          ...(isPairedLayout
            ? layout === 'section-suffix'
              ? [
                  `"${r.sliceBits}"`,
                  `"${r.corridorBit}"`,
                  `"${r.sideBit} (${r.sideLabel})"`,
                  `"${r.oppositeItemName ? `${r.oppositeItemName} (${r.oppositeCode8})` : r.isOverflowFallback ? 'Spare fallback (00000001)' : 'Spare'}"`,
                ]
              : [
                  `"${r.corridorBit}"`,
                  `"${r.sliceBits}"`,
                  `"${r.sideBit} (${r.sideLabel})"`,
                  `"${r.oppositeItemName ? `${r.oppositeItemName} (${r.oppositeCode8})` : 'Spare'}"`,
                ]
            : [`"${r.sectionBits}"`, `"${r.sliceBits}"`]),
          r.sliceNumber,
          `"${r.bank1Chest}"`,
          `"${r.bank2Chest}"`,
          `"${r.bank3Chest}"`,
          `"${r.placementSummary}"`,
          r.decimalCode,
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'minecraft-8bit-chest-codes.csv';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const handleSelectRow = (row: EncodedCatalogRow) => {
    setSelectedRowId(row.id);
    setSimBank1(row.bank1Chest);
    setSimBank2(row.bank2Chest);
    setSimBank3(row.bank3Chest);
    setSimBank3SlotId(null);
  };

  const handleAddItem = (hallId: HallId, name: string) => {
    setItems((prev) => {
      const hallItems = prev.filter((item) => item.hallId === hallId);
      const nextOrder = hallItems.length + 1;
      return [
        ...prev,
        {
          id: `h${hallId}-custom-${Date.now()}`,
          hallId,
          name,
          orderInHall: nextOrder,
        },
      ];
    });
  };

  const handleApplyExample = () => {
    setSimBank1('001');
    setSimBank2('100');
    setSimBank3('11');
    setSimBank3SlotId('b3-5');
  };

  const handleClearChests = () => {
    setSimBank1('000');
    setSimBank2('000');
    setSimBank3('00');
    setSimBank3SlotId(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        onDownloadExcel={handleDownloadExcel}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:py-8">
        {activeView === 'spreadsheet' && (
          <>
            <div className="mb-6 flex flex-col gap-3 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  8-Bit Remote Bulk Chest Spreadsheet
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Complete chest placement and 8-bit binary codes for all {rows.length} items across Hall 1–4
                  {layout === 'section-suffix'
                    ? ' (last 2 bits identify section 00/01/10/11; far-right bit flips Left vs Right).'
                    : layout === 'corridor-side'
                      ? ' (far-right bit selects Left vs Right wall).'
                      : '.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                {HALL_DEFINITIONS.map((hall) => {
                  const hallRows = rows.filter((r) => r.hallId === hall.id);
                  const count = hallRows.length;
                  const sample = hallRows[0];
                  const cap = layout === 'corridor-side' && hall.id >= 3 ? 63 : 64;
                  const tag =
                    layout === 'section-suffix' && sample
                      ? `··${sample.sectionBits}`
                      : layout === 'corridor-side' && sample
                        ? `C${hall.id <= 2 ? 1 : 2}·${sample.sideBit}`
                        : prefixMap[hall.id];
                  return (
                    <div key={hall.id} className="whitespace-nowrap">
                      <span className="font-medium text-slate-900">{hall.name}</span>{' '}
                      <span className="font-mono text-teal-700">({tag})</span>:{' '}
                      <span className="font-mono font-semibold text-slate-800">
                        {count}/{cap}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <SpreadsheetTable
              rows={rows}
              layout={layout}
              mode={mode}
              prefixMap={prefixMap}
              selectedRowId={selectedRowId}
              checkedIds={checkedIds}
              onToggleItem={handleToggleItem}
              onSelectRow={handleSelectRow}
              onAddItem={handleAddItem}
              onExportCsv={handleExportCsv}
            />
          </>
        )}

        {activeView === 'slices' && (
          <HallSlicesView
            rows={rows}
            layout={layout}
            corridorConfig={corridorConfig}
            mode={mode}
            checkedIds={checkedIds}
            onToggleItem={handleToggleItem}
            onSetItemsChecked={handleSetItemsChecked}
            onClearChecklist={handleClearChecklist}
            onSwitchToCorridorSide={() => setLayout(DEFAULT_ADDRESS_LAYOUT)}
          />
        )}

        {activeView === 'contents' && (
          <ChestContentsView rows={rows} items={items} mode={mode} layout={layout} />
        )}

        {activeView === 'codes' && <CodesBySuffixView rows={rows} mode={mode} />}

        {activeView === 'categories' && <CategoryChestsView items={items} />}

        {activeView === 'colors' && <ColorAndWhitelistView items={items} />}

        {activeView === 'extra-bulk' && (
          <ExtraBulkView
            rows={rows}
            items={items}
            sliceCounts={extraBulkSlices}
            activePreset={extraBulkPreset}
            onChangeSlices={handleChangeExtraBulkSlices}
            onApplyPreset={handleApplyExtraBulkPreset}
          />
        )}

        {activeView === 'simulator' && (
          <ChestSimulator
            bank1={simBank1}
            bank2={simBank2}
            bank3={simBank3}
            selectedBank3SlotId={simBank3SlotId}
            mode={mode}
            layout={layout}
            corridorConfig={corridorConfig}
            prefixMap={prefixMap}
            rows={rows}
            onChangeBank1={setSimBank1}
            onChangeBank2={setSimBank2}
            onChangeBank3={(val, slotId) => {
              setSimBank3(val);
              setSimBank3SlotId(slotId);
            }}
            onApplyExample={handleApplyExample}
            onClearChests={handleClearChests}
            onJumpToRow={(row) => {
              handleSelectRow(row);
              setActiveView('spreadsheet');
            }}
          />
        )}

        {activeView === 'mapping' && (
          <HallMappingPanel
            layout={layout}
            corridorConfig={corridorConfig}
            prefixMap={prefixMap}
            mode={mode}
            rows={rows}
            validation={validation}
            onChangeLayout={setLayout}
            onChangeCorridorConfig={setCorridorConfig}
            onChangePrefixMap={setPrefixMap}
            onChangeMode={setMode}
          />
        )}

        {activeView === 'guide' && (
          <WiringGuide
            mode={mode}
            layout={layout}
            corridorConfig={corridorConfig}
            prefixMap={prefixMap}
          />
        )}
      </main>
    </div>
  );
}
