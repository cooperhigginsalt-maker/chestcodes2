import { RotateCcw } from 'lucide-react';
import { HALL_DEFINITIONS } from '../data/items';
import {
  AddressLayout,
  BANK_3_CHEST_SLOTS,
  CorridorSideConfig,
  ENCODING_MODE_INFO,
  EncodedCatalogRow,
  EncodingMode,
  SectionPrefixMap,
  THREE_BIT_CHEST_LABELS,
  ThreeBitChest,
  TwoBitChest,
  encodeChestsTo8Bit,
  getBankBitRanges,
} from '../utils/encoder';

interface ChestSimulatorProps {
  bank1: ThreeBitChest;
  bank2: ThreeBitChest;
  bank3: TwoBitChest;
  selectedBank3SlotId: string | null;
  mode: EncodingMode;
  layout: AddressLayout;
  corridorConfig: CorridorSideConfig;
  prefixMap: SectionPrefixMap;
  rows: EncodedCatalogRow[];
  onChangeBank1: (val: ThreeBitChest) => void;
  onChangeBank2: (val: ThreeBitChest) => void;
  onChangeBank3: (val: TwoBitChest, slotId: string | null) => void;
  onApplyExample: () => void;
  onClearChests: () => void;
  onJumpToRow: (row: EncodedCatalogRow) => void;
}

export function ChestSimulator({
  bank1,
  bank2,
  bank3,
  selectedBank3SlotId,
  mode,
  layout,
  corridorConfig,
  prefixMap,
  rows,
  onChangeBank1,
  onChangeBank2,
  onChangeBank3,
  onApplyExample,
  onClearChests,
  onJumpToRow,
}: ChestSimulatorProps) {
  const result = encodeChestsTo8Bit(bank1, bank2, bank3, mode);
  const matchedRow = rows.find((r) => r.code8 === result.code8) ?? null;

  const isCorridor1 =
    layout === 'section-suffix'
      ? result.suffixSectionBits[0] === '0'
      : result.corridorBit === corridorConfig.corridor1Bit;
  const isLeftSide = result.sideBit === corridorConfig.leftBit;
  const matchedHallId =
    layout === 'section-suffix' || layout === 'corridor-side'
      ? isCorridor1
        ? isLeftSide
          ? 1
          : 2
        : isLeftSide
          ? 3
          : 4
      : (Object.keys(prefixMap) as unknown as Array<1 | 2 | 3 | 4>).find(
          (hallId) => prefixMap[Number(hallId) as 1 | 2 | 3 | 4] === result.sectionBits
        );
  const matchedHall = HALL_DEFINITIONS.find((h) => h.id === Number(matchedHallId));
  const ranges = getBankBitRanges(mode);

  return (
    <section aria-labelledby="simulator-heading" className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 id="simulator-heading" className="text-2xl font-bold tracking-tight text-slate-900">
            20-Chest Binary Encoder Simulator
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Select chests across the three banks to preview the resulting 8-bit remote bulk code and hall/section match.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onApplyExample}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Load Example (001 + 100 + 11)
          </button>
          <button
            type="button"
            onClick={onClearChests}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Live 8-bit Readout Strip */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="text-xs font-medium text-slate-500">Generated 8-Bit Output</div>
          <div className="mt-2 flex items-baseline gap-3">
            {layout === 'section-suffix' ? (
              <div className="font-mono text-3xl font-bold tracking-wider text-slate-900">
                <span>{result.prefixSliceBits}</span>
                <span className="text-slate-300 mx-0.5">|</span>
                <span className="text-slate-600">{result.suffixSectionBits[0]}</span>
                <span className="text-teal-700">{result.sideBit}</span>
              </div>
            ) : layout === 'corridor-side' ? (
              <div className="font-mono text-3xl font-bold tracking-wider text-slate-900">
                <span className="text-slate-600">{result.corridorBit}</span>
                <span className="text-slate-300 mx-0.5">|</span>
                <span>{result.hallSliceBits}</span>
                <span className="text-slate-300 mx-0.5">|</span>
                <span className="text-teal-700">{result.sideBit}</span>
              </div>
            ) : (
              <div className="font-mono text-3xl font-bold tracking-wider text-slate-900">
                <span className="text-teal-700">{result.sectionBits}</span>
                <span className="text-slate-300 mx-0.5">|</span>
                <span>{result.sliceBits}</span>
              </div>
            )}
            <span className="font-mono text-xs text-slate-500">Dec {result.decimalCode}</span>
          </div>
          <div className="mt-2 text-xs text-slate-600">
            Formula:{' '}
            <span className="font-mono text-slate-800">{ENCODING_MODE_INFO[mode].shortFormula}</span>
          </div>
        </div>

        {layout === 'section-suffix' ? (
          <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 lg:col-span-4 lg:border-t-0 lg:border-l lg:border-slate-100 lg:pl-5 lg:pt-0">
            <div>
              <div className="text-xs font-medium text-slate-500">Slice (First 6 Bits)</div>
              <div className="mt-1 font-mono text-lg font-semibold text-slate-900">
                {result.prefixSliceBits}
              </div>
              <div className="mt-0.5 text-xs text-slate-600">
                Slice value #{result.prefixSliceNumber} across 4 halls
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500">Section Suffix (Last 2 Bits)</div>
              <div className="mt-1 font-mono text-lg font-semibold text-teal-700">
                {result.suffixSectionBits} ({isLeftSide ? 'Left' : 'Right'})
              </div>
              <div className="mt-0.5 text-xs text-slate-600">
                {matchedHall ? `${matchedHall.name} · ${matchedHall.physicalLocation}` : 'Unassigned'}
              </div>
            </div>
          </div>
        ) : layout === 'corridor-side' ? (
          <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 lg:col-span-4 lg:border-t-0 lg:border-l lg:border-slate-100 lg:pl-5 lg:pt-0">
            <div>
              <div className="text-xs font-medium text-slate-500">Corridor &amp; Slice (Bits 1–7)</div>
              <div className="mt-1 font-mono text-lg font-semibold text-slate-900">
                {result.corridorBit} · {result.hallSliceBits}
              </div>
              <div className="mt-0.5 text-xs text-slate-600">
                {isCorridor1 ? 'Corridor 1 (Halls 1–2)' : 'Corridor 2 (Halls 3–4)'} · Slice #{result.hallSliceNumber}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500">Side Bit (Far Right, 1st Sent)</div>
              <div className="mt-1 font-mono text-lg font-semibold text-teal-700">
                {result.sideBit} ({isLeftSide ? 'Left' : 'Right'})
              </div>
              <div className="mt-0.5 text-xs text-slate-600">
                {matchedHall ? `${matchedHall.name} · ${matchedHall.physicalLocation}` : 'Unassigned'}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 lg:col-span-4 lg:border-t-0 lg:border-l lg:border-slate-100 lg:pl-5 lg:pt-0">
            <div>
              <div className="text-xs font-medium text-slate-500">Section (First 2 Bits)</div>
              <div className="mt-1 font-mono text-lg font-semibold text-teal-700">
                {result.sectionBits}
              </div>
              <div className="mt-0.5 text-xs text-slate-600">
                {matchedHall ? `${matchedHall.name} · ${matchedHall.physicalLocation}` : 'Unassigned'}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500">Slice (Last 6 Bits)</div>
              <div className="mt-1 font-mono text-lg font-semibold text-slate-900">
                {result.sliceBits}
              </div>
              <div className="mt-0.5 text-xs text-slate-600">Slice #{result.sliceNumber} of 0–63</div>
            </div>
          </div>
        )}

        <div className="border-t border-slate-100 pt-4 lg:col-span-3 lg:border-t-0 lg:border-l lg:border-slate-100 lg:pl-5 lg:pt-0">
          <div className="text-xs font-medium text-slate-500">Assigned Bulk Item</div>
          {matchedRow ? (
            <div className="mt-1">
              <div className="text-base font-semibold text-slate-900">{matchedRow.itemName}</div>
              <div className="mt-0.5 text-xs text-slate-600">
                {matchedRow.hallName} · Slot {matchedRow.orderInHall}
              </div>
              {(layout === 'section-suffix' || layout === 'corridor-side') && matchedRow.oppositeItemName && (
                <div className="mt-0.5 text-xs text-slate-500">
                  Opposite: <span className="font-medium text-slate-700">{matchedRow.oppositeItemName}</span>{' '}
                  <span className="font-mono">({matchedRow.oppositeCode8})</span>
                </div>
              )}
              <button
                type="button"
                onClick={() => onJumpToRow(matchedRow)}
                className="mt-2 text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
              >
                View in Spreadsheet
              </button>
            </div>
          ) : (
            <div className="mt-1 text-sm text-slate-500">
              {result.code8 === '00000000'
                ? 'Reserved (00000000 uses 0 chests)'
                : 'Unused spare slice'}
            </div>
          )}
        </div>
      </div>

      {/* The 20 Chests arranged in 3 banks */}
      <div className="space-y-5">
        {/* Bank 1: First 7 chests */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Bank 1 — Chests 1–7 ({ranges.bank1.replace('bits', 'Bits')}
                {ranges.sideBank === 1 ? ' · Bit 8 = Side' : ''})
              </h2>
              <p className="text-xs text-slate-500">
                Leave unselected (000) if {ranges.bank1} are all zeros.
              </p>
            </div>
            <div className="font-mono text-xs text-slate-600">
              Selected: <strong className="text-slate-900">{bank1}</strong>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-8">
            <button
              type="button"
              onClick={() => onChangeBank1('000')}
              className={`flex flex-col items-center justify-center rounded-lg border px-3 py-3 text-center transition-colors cursor-pointer ${
                bank1 === '000'
                  ? 'border-teal-700 bg-teal-50 text-teal-900'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className="text-[11px] font-medium">Skip</span>
              <span className="mt-0.5 font-mono text-sm font-semibold">000</span>
            </button>

            {THREE_BIT_CHEST_LABELS.map((label, idx) => {
              const active = bank1 === label;
              return (
                <button
                  key={`b1-${label}`}
                  type="button"
                  onClick={() => onChangeBank1(active ? '000' : label)}
                  aria-pressed={active}
                  className={`flex flex-col items-center justify-center rounded-lg border px-3 py-3 text-center transition-colors cursor-pointer ${
                    active
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span className={`text-[11px] ${active ? 'text-teal-100' : 'text-slate-500'}`}>
                    Chest {idx + 1}
                  </span>
                  <span className="mt-0.5 font-mono text-sm font-semibold">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bank 2: Next 7 chests */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Bank 2 — Chests 8–14 ({ranges.bank2.replace('bits', 'Bits')})
              </h2>
              <p className="text-xs text-slate-500">
                Leave unselected (000) if {ranges.bank2} are all zeros.
              </p>
            </div>
            <div className="font-mono text-xs text-slate-600">
              Selected: <strong className="text-slate-900">{bank2}</strong>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-8">
            <button
              type="button"
              onClick={() => onChangeBank2('000')}
              className={`flex flex-col items-center justify-center rounded-lg border px-3 py-3 text-center transition-colors cursor-pointer ${
                bank2 === '000'
                  ? 'border-teal-700 bg-teal-50 text-teal-900'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className="text-[11px] font-medium">Skip</span>
              <span className="mt-0.5 font-mono text-sm font-semibold">000</span>
            </button>

            {THREE_BIT_CHEST_LABELS.map((label, idx) => {
              const active = bank2 === label;
              return (
                <button
                  key={`b2-${label}`}
                  type="button"
                  onClick={() => onChangeBank2(active ? '000' : label)}
                  aria-pressed={active}
                  className={`flex flex-col items-center justify-center rounded-lg border px-3 py-3 text-center transition-colors cursor-pointer ${
                    active
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span className={`text-[11px] ${active ? 'text-teal-100' : 'text-slate-500'}`}>
                    Chest {idx + 8}
                  </span>
                  <span className="mt-0.5 font-mono text-sm font-semibold">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bank 3: Final 6 chests */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Bank 3 — Chests 15–20 ({ranges.bank3.replace('bits', 'Bits')}
                {ranges.sideBank === 3 ? ' · Bit 8 = Side' : ''})
              </h2>
              <p className="text-xs text-slate-500">
                Paired chests for 01, 10, and 11 ({ranges.bank3}
                {ranges.sideBank === 3 ? '; Bit 8 sets Left vs Right side' : ''}).
              </p>
            </div>
            <div className="font-mono text-xs text-slate-600">
              Selected: <strong className="text-slate-900">{bank3}</strong>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-7">
            <button
              type="button"
              onClick={() => onChangeBank3('00', null)}
              className={`flex flex-col items-center justify-center rounded-lg border px-3 py-3 text-center transition-colors cursor-pointer ${
                bank3 === '00'
                  ? 'border-teal-700 bg-teal-50 text-teal-900'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className="text-[11px] font-medium">Skip</span>
              <span className="mt-0.5 font-mono text-sm font-semibold">00</span>
            </button>

            {BANK_3_CHEST_SLOTS.map((slot) => {
              const active =
                bank3 === slot.label &&
                (selectedBank3SlotId === slot.slotId ||
                  (selectedBank3SlotId === null && slot.chestNumber % 2 === 1));
              return (
                <button
                  key={slot.slotId}
                  type="button"
                  onClick={() =>
                    onChangeBank3(active ? '00' : slot.label, active ? null : slot.slotId)
                  }
                  aria-pressed={active}
                  className={`flex flex-col items-center justify-center rounded-lg border px-3 py-3 text-center transition-colors cursor-pointer ${
                    active
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span className={`text-[11px] ${active ? 'text-teal-100' : 'text-slate-500'}`}>
                    Chest {slot.chestNumber}
                  </span>
                  <span className="mt-0.5 font-mono text-sm font-semibold">{slot.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
