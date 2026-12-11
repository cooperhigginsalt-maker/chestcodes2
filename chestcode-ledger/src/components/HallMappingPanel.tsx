import { HALL_DEFINITIONS, HallId } from '../data/items';
import {
  AddressLayout,
  BitValue,
  CatalogValidationReport,
  CorridorSideConfig,
  DEFAULT_CORRIDOR_SIDE_CONFIG,
  DEFAULT_SECTION_PREFIX_MAP,
  ENCODING_MODE_INFO,
  EncodedCatalogRow,
  EncodingMode,
  SEQUENTIAL_SECTION_PREFIX_MAP,
  SectionBits,
  SectionPrefixMap,
} from '../utils/encoder';

interface HallMappingPanelProps {
  layout: AddressLayout;
  corridorConfig: CorridorSideConfig;
  prefixMap: SectionPrefixMap;
  mode: EncodingMode;
  rows: EncodedCatalogRow[];
  validation: CatalogValidationReport;
  onChangeLayout: (next: AddressLayout) => void;
  onChangeCorridorConfig: (next: CorridorSideConfig) => void;
  onChangePrefixMap: (next: SectionPrefixMap) => void;
  onChangeMode: (next: EncodingMode) => void;
}

const SECTION_BITS_OPTIONS: SectionBits[] = ['00', '01', '10', '11'];

export function HallMappingPanel({
  layout,
  corridorConfig,
  prefixMap,
  mode,
  rows,
  validation,
  onChangeLayout,
  onChangeCorridorConfig,
  onChangePrefixMap,
  onChangeMode,
}: HallMappingPanelProps) {
  const handlePrefixSelect = (hallId: HallId, newBits: SectionBits) => {
    const existingOwner = ([1, 2, 3, 4] as HallId[]).find(
      (id) => id !== hallId && prefixMap[id] === newBits
    );
    const updated: SectionPrefixMap = { ...prefixMap };
    if (existingOwner) {
      updated[existingOwner] = prefixMap[hallId];
    }
    updated[hallId] = newBits;
    onChangePrefixMap(updated);
  };

  const corridor2Bit: BitValue = corridorConfig.corridor1Bit === '1' ? '0' : '1';
  const rightBit: BitValue = corridorConfig.leftBit === '1' ? '0' : '1';

  return (
    <section aria-labelledby="mapping-heading" className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 id="mapping-heading" className="text-2xl font-bold tracking-tight text-slate-900">
            Hall &amp; Bit Layout Mapping
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Configure how your 2 storage corridors and opposite Left/Right walls map onto the 8-bit address.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Address layout mode"
          className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={layout === 'section-suffix'}
            onClick={() => onChangeLayout('section-suffix')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              layout === 'section-suffix'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            4-Section Suffix (00 / 01 / 10 / 11)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={layout === 'corridor-side'}
            onClick={() => onChangeLayout('corridor-side')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              layout === 'corridor-side'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Corridor Prefix + Side
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={layout === 'section-prefix'}
            onClick={() => onChangeLayout('section-prefix')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              layout === 'section-prefix'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Legacy 2-Bit Prefix
          </button>
        </div>
      </div>

      {!validation.isValid && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <span className="font-semibold">Encoding warning: </span>
          {validation.zeroCodeItems.length > 0 && (
            <span>
              {validation.zeroCodeItems.join(', ')} assigned code{' '}
              <span className="font-mono font-semibold">00000000</span> (0 chests).{' '}
              {layout === 'corridor-side'
                ? 'Keep Corridor 1 assigned to bit 1 so Hall 1 (64 slices) never uses 00000000.'
                : 'Assign Hall 4 (63 items) to 00 so every item uses at least one chest.'}
            </span>
          )}
          {validation.overflowHalls.length > 0 && (
            <span>Hall {validation.overflowHalls.join(', ')} exceeds slice capacity.</span>
          )}
        </div>
      )}

      {layout === 'section-suffix' ? (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                4-Section Suffix Structure: [6-Bit Slice (b1–b6)] + [Corridor (b7)] + [Side (b8)]
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                The last 2 bits group the 4 halls cleanly (<span className="font-mono font-semibold text-slate-800">00</span>,{' '}
                <span className="font-mono font-semibold text-slate-800">01</span>,{' '}
                <span className="font-mono font-semibold text-slate-800">10</span>,{' '}
                <span className="font-mono font-semibold text-slate-800">11</span>). Slot 1 across all 4 halls shares{' '}
                <span className="font-mono font-semibold text-slate-800">100000</span>: Stone (<span className="font-mono">10000000</span>), Sand (<span className="font-mono">10000001</span>), Oak Log (<span className="font-mono">10000010</span>), Redstone (<span className="font-mono">10000011</span>).
              </p>
            </div>
            <button
              type="button"
              onClick={() => onChangeCorridorConfig(DEFAULT_CORRIDOR_SIDE_CONFIG)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset Default (Left=0)
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-xs font-semibold text-slate-800">Far-Right Bit (b8 · Left vs Right Wall)</div>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onChangeCorridorConfig({ ...corridorConfig, leftBit: '0' })
                  }
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    corridorConfig.leftBit === '0'
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Left = 0 / Right = 1
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeCorridorConfig({ ...corridorConfig, leftBit: '1' })
                  }
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    corridorConfig.leftBit === '1'
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Left = 1 / Right = 0
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-xs font-semibold text-slate-800">Hall 1 Slot #64 Fallback (00000000 Rule)</div>
              <p className="mt-1 text-xs text-slate-600">
                Only 63 non-zero codes end in <span className="font-mono font-semibold text-slate-900">00</span> (<span className="font-mono">00000000</span> uses 0 chests), so Hall 1&apos;s 64th item (Brown Wool) uses spare Corridor 1 code <span className="font-mono font-semibold text-slate-900">00000001</span>.
              </p>
            </div>
          </div>
        </div>
      ) : layout === 'corridor-side' ? (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Opposite-Pair Address Structure: [Corridor (b0)] + [Slice 0–63 (b1–b6)] + [Side (b7)]
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                The far-right bit (first bit sent) selects Left vs Right so opposite items share bits 1–7 and differ by 1 bit.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onChangeCorridorConfig(DEFAULT_CORRIDOR_SIDE_CONFIG)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset Default (C1=1, Left=0)
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-xs font-semibold text-slate-800">Far-Right Bit (b7 · 1st Bit Sent)</div>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onChangeCorridorConfig({ ...corridorConfig, leftBit: '0' })
                  }
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    corridorConfig.leftBit === '0'
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Left = 0 / Right = 1
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeCorridorConfig({ ...corridorConfig, leftBit: '1' })
                  }
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    corridorConfig.leftBit === '1'
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Left = 1 / Right = 0
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-xs font-semibold text-slate-800">Corridor Bit (b0 · Leftmost Bit)</div>
              <p className="mt-1 text-xs text-slate-600">
                Corridor 1 uses <span className="font-mono font-semibold text-slate-900">1</span> (64 slices, 0–63). Corridor 2 uses{' '}
                <span className="font-mono font-semibold text-slate-900">0</span> (63 slices, 1–63) to prevent any <span className="font-mono">00000000</span> code.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
          <div className="text-xs text-slate-600">
            Legacy mode assigns a fixed 2-bit prefix per hall (Stone and Sand differ in the first 2 bits instead of the far-right bit).
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onChangePrefixMap(DEFAULT_SECTION_PREFIX_MAP)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              Zero-Safe (01 / 10 / 11 / 00)
            </button>
            <button
              type="button"
              onClick={() => onChangePrefixMap(SEQUENTIAL_SECTION_PREFIX_MAP)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              Sequential (00 / 01 / 10 / 11)
            </button>
          </div>
        </div>
      )}

      {/* Hall assignment cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {HALL_DEFINITIONS.map((hall) => {
          const hallRows = rows.filter((r) => r.hallId === hall.id);
          const count = hallRows.length;
          const prefix = prefixMap[hall.id];
          const firstRow = hallRows[0];
          const lastRow = hallRows[hallRows.length - 1];
          const isLeft = hall.id === 1 || hall.id === 3;
          const cBit = hall.id <= 2 ? corridorConfig.corridor1Bit : corridor2Bit;
          const sBit = isLeft ? corridorConfig.leftBit : rightBit;
          const maxCap = layout === 'corridor-side' && hall.id >= 3 ? 63 : 64;
          const suffixBits = `${hall.id <= 2 ? '0' : '1'}${sBit}`;

          return (
            <div
              key={hall.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-medium text-slate-500">{hall.physicalLocation}</div>
                  <h2 className="mt-0.5 text-lg font-semibold text-slate-900">{hall.name}</h2>
                  <p className="mt-1 text-xs text-slate-600">{hall.summary}</p>
                </div>

                {layout === 'section-suffix' ? (
                  <div className="shrink-0 text-right font-mono">
                    <div className="text-[11px] font-sans font-medium text-slate-500">
                      Last 2 Bits
                    </div>
                    <div className="mt-1 text-sm font-bold text-teal-700">
                      ······{suffixBits}
                    </div>
                  </div>
                ) : layout === 'corridor-side' ? (
                  <div className="shrink-0 text-right font-mono">
                    <div className="text-[11px] font-sans font-medium text-slate-500">
                      Corridor · Side
                    </div>
                    <div className="mt-1 text-sm font-bold text-teal-700">
                      b0={cBit} · b7={sBit}
                    </div>
                  </div>
                ) : (
                  <div className="shrink-0">
                    <label
                      htmlFor={`hall-prefix-${hall.id}`}
                      className="block text-[11px] font-medium text-slate-500"
                    >
                      First 2 Bits
                    </label>
                    <select
                      id={`hall-prefix-${hall.id}`}
                      value={prefix}
                      onChange={(e) =>
                        handlePrefixSelect(hall.id, e.target.value as SectionBits)
                      }
                      className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm font-semibold text-slate-900 focus:border-teal-700 focus:outline-none"
                    >
                      {SECTION_BITS_OPTIONS.map((bits) => (
                        <option key={bits} value={bits}>
                          {bits}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="mt-5 border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">Slice Capacity</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {count} / {maxCap} slices
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded bg-slate-100">
                  <div
                    className="h-full bg-teal-700 transition-all"
                    style={{ width: `${Math.min(100, (count / maxCap) * 100)}%` }}
                  />
                </div>
                {firstRow && lastRow && (
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                    <span>
                      Range:{' '}
                      <span className="font-mono font-medium text-slate-800">
                        {firstRow.code8}
                      </span>{' '}
                      –{' '}
                      <span className="font-mono font-medium text-slate-800">
                        {lastRow.code8}
                      </span>
                    </span>
                    <span className="font-mono">{maxCap - count} spare</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Chest Wiring Mode selector */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Chest Wiring Order</h2>
        <p className="mt-1 text-xs text-slate-600">
          Choose which bit positions Chests 1–7 (Bank 1), 8–14 (Bank 2), and 15–20 (Bank 3) drive in your 8-bit code.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
          {(Object.keys(ENCODING_MODE_INFO) as EncodingMode[]).map((modeKey) => {
            const info = ENCODING_MODE_INFO[modeKey];
            const active = mode === modeKey;
            return (
              <button
                key={modeKey}
                type="button"
                onClick={() => onChangeMode(modeKey)}
                aria-pressed={active}
                className={`flex flex-col items-start rounded-lg border p-4 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-teal-700 bg-teal-50/60'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="text-sm font-semibold text-slate-900">{info.label}</div>
                <div className="mt-1 font-mono text-xs font-medium text-teal-800">
                  {info.shortFormula}
                </div>
                <p className="mt-2 text-xs text-slate-600">{info.description}</p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
