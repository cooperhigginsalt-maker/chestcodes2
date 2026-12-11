import { Check, Copy, Plus, Search, X } from 'lucide-react';
import { useState } from 'react';
import { HALL_DEFINITIONS, HallId } from '../data/items';
import {
  AddressLayout,
  DEFAULT_ENCODING_MODE,
  EncodedCatalogRow,
  EncodingMode,
  SectionPrefixMap,
  getBankBitRanges,
} from '../utils/encoder';

interface SpreadsheetTableProps {
  rows: EncodedCatalogRow[];
  layout: AddressLayout;
  mode?: EncodingMode;
  prefixMap: SectionPrefixMap;
  selectedRowId: string | null;
  checkedIds: Record<string, boolean>;
  onToggleItem: (itemId: string) => void;
  onSelectRow: (row: EncodedCatalogRow) => void;
  onAddItem: (hallId: HallId, name: string) => void;
  onExportCsv: () => void;
}

function renderFormattedCode(row: EncodedCatalogRow, layout: AddressLayout) {
  if (layout === 'section-suffix') {
    return (
      <span className="font-mono font-semibold text-slate-900">
        <span>{row.sliceBits}</span>
        <span className="text-slate-600">{row.corridorBit}</span>
        <span className="text-teal-700">{row.sideBit}</span>
      </span>
    );
  }
  if (layout === 'corridor-side') {
    return (
      <span className="font-mono font-semibold text-slate-900">
        <span className="text-slate-600">{row.corridorBit}</span>
        <span>{row.sliceBits}</span>
        <span className="text-teal-700">{row.sideBit}</span>
      </span>
    );
  }
  return (
    <span className="font-mono font-semibold text-slate-900">
      <span className="text-teal-700">{row.sectionBits}</span>
      <span>{row.sliceBits}</span>
    </span>
  );
}

export function SpreadsheetTable({
  rows,
  layout,
  mode = DEFAULT_ENCODING_MODE,
  prefixMap,
  selectedRowId,
  checkedIds,
  onToggleItem,
  onSelectRow,
  onAddItem,
  onExportCsv,
}: SpreadsheetTableProps) {
  const ranges = getBankBitRanges(mode);
  const [hallFilter, setHallFilter] = useState<'all' | HallId>('all');
  const [checkFilter, setCheckFilter] = useState<'all' | 'remaining' | 'done'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newItemHall, setNewItemHall] = useState<HallId>(2);
  const [newItemName, setNewItemName] = useState('');
  const [addError, setAddError] = useState('');

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredRows = rows.filter((row) => {
    if (hallFilter !== 'all' && row.hallId !== hallFilter) {
      return false;
    }
    const isDone = Boolean(checkedIds[row.id]);
    if (checkFilter === 'remaining' && isDone) {
      return false;
    }
    if (checkFilter === 'done' && !isDone) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      row.itemName.toLowerCase().includes(normalizedQuery) ||
      (row.oppositeItemName?.toLowerCase().includes(normalizedQuery) ?? false) ||
      row.code8.includes(normalizedQuery) ||
      row.placementSummary.toLowerCase().includes(normalizedQuery) ||
      row.hallName.toLowerCase().includes(normalizedQuery)
    );
  });

  const handleCopyCode = async (e: React.MouseEvent, row: EncodedCatalogRow) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(row.code8);
      setCopiedId(row.id);
      setTimeout(() => setCopiedId((prev) => (prev === row.id ? null : prev)), 1500);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const handleSubmitNewItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newItemName.trim();
    if (!trimmed) {
      setAddError('Enter an item name before adding.');
      return;
    }
    const hallCount = rows.filter((r) => r.hallId === newItemHall).length;
    const maxAllowed = layout === 'corridor-side' && newItemHall >= 3 ? 63 : 64;
    if (hallCount >= maxAllowed) {
      setAddError(`Hall ${newItemHall} already has all ${maxAllowed} slices filled.`);
      return;
    }
    onAddItem(newItemHall, trimmed);
    setNewItemName('');
    setAddError('');
    setShowAddForm(false);
  };

  const activeRow =
    rows.find((r) => r.id === selectedRowId) ?? filteredRows[0] ?? rows[0] ?? null;

  return (
    <section aria-labelledby="spreadsheet-heading" className="space-y-4">
      {/* Compact Selected-Item Chest Placement Strip */}
      {activeRow && (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-4 sm:px-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-medium text-slate-700">{activeRow.hallName}</span>
                <span aria-hidden="true">·</span>
                <span>{activeRow.physicalLocation}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">Slice #{activeRow.sliceNumber}</span>
                {(layout === 'section-suffix' || layout === 'corridor-side') && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {activeRow.isOverflowFallback ? (
                        <span className="text-amber-700 font-medium">
                          Uses spare 00000001 (00000000 uses 0 chests)
                        </span>
                      ) : activeRow.oppositeItemName ? (
                        <>
                          Opposite:{' '}
                          <span className="font-medium text-slate-800">
                            {activeRow.oppositeItemName}
                          </span>{' '}
                          <span className="font-mono text-teal-700">
                            ({activeRow.oppositeCode8})
                          </span>
                        </>
                      ) : (
                        <>
                          Opposite wall spare{' '}
                          <span className="font-mono text-slate-600">
                            ({activeRow.oppositeCode8})
                          </span>
                        </>
                      )}
                    </span>
                  </>
                )}
              </div>
              <div className="mt-1 flex flex-wrap items-baseline gap-3">
                <h2
                  id="spreadsheet-heading"
                  className="text-lg font-bold tracking-tight text-slate-900"
                >
                  {activeRow.itemName}
                </h2>
                <span className="text-base">{renderFormattedCode(activeRow, layout)}</span>
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x divide-slate-200 border-t border-slate-100 pt-3 lg:border-t-0 lg:border-l lg:border-slate-200 lg:pl-6 lg:pt-0 shrink-0">
              <div className="min-w-0 pr-2 sm:pr-5">
                <div className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
                  Bank 1 <span className="hidden sm:inline">({ranges.bank1})</span>
                </div>
                <div className="mt-0.5 font-mono text-xs sm:text-sm font-bold text-slate-900 whitespace-nowrap">
                  {activeRow.bank1Chest === '000' ? 'None' : `Chest ${activeRow.bank1Chest}`}
                </div>
              </div>
              <div className="min-w-0 px-2 sm:px-5">
                <div className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
                  Bank 2 <span className="hidden sm:inline">({ranges.bank2})</span>
                </div>
                <div className="mt-0.5 font-mono text-xs sm:text-sm font-bold text-slate-900 whitespace-nowrap">
                  {activeRow.bank2Chest === '000' ? 'None' : `Chest ${activeRow.bank2Chest}`}
                </div>
              </div>
              <div className="min-w-0 pl-2 sm:pl-5">
                <div className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
                  Bank 3 <span className="hidden sm:inline">({ranges.bank3})</span>
                </div>
                <div className="mt-0.5 font-mono text-xs sm:text-sm font-bold text-slate-900 whitespace-nowrap">
                  {activeRow.bank3Chest === '00' ? 'None' : `Chest ${activeRow.bank3Chest}`}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Filter items by storage hall"
          className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={hallFilter === 'all'}
            onClick={() => setHallFilter('all')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              hallFilter === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Halls ({rows.length})
          </button>

          {HALL_DEFINITIONS.map((hall) => {
            const hallRows = rows.filter((r) => r.hallId === hall.id);
            const count = hallRows.length;
            const active = hallFilter === hall.id;
            const sample = hallRows[0];
            const tag =
              layout === 'section-suffix' && sample
                ? `··${sample.sectionBits}`
                : layout === 'corridor-side' && sample
                  ? `C${hall.id <= 2 ? 1 : 2}·${sample.sideBit}`
                  : prefixMap[hall.id];
            return (
              <button
                key={hall.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setHallFilter(hall.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {hall.name} [{tag}] ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Filter items by checklist status"
            className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={checkFilter === 'all'}
              onClick={() => setCheckFilter('all')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                checkFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={checkFilter === 'remaining'}
              onClick={() => setCheckFilter('remaining')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                checkFilter === 'remaining'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Todo
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={checkFilter === 'done'}
              onClick={() => setCheckFilter('done')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                checkFilter === 'done'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Done ({rows.filter((r) => Boolean(checkedIds[r.id])).length})
            </button>
          </div>

          <div className="relative flex-1 sm:w-56 sm:flex-none">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="catalog-search" className="sr-only">
              Search items, binary codes, or chest placements
            </label>
            <input
              id="catalog-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search item or 8-bit code..."
              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Item</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Export CSV
          </button>
        </div>
      </div>

      {/* Inline Add Item Row */}
      {showAddForm && (
        <form
          onSubmit={handleSubmitNewItem}
          className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end"
        >
          <div className="sm:w-48">
            <label htmlFor="new-item-hall" className="block text-xs font-medium text-slate-700">
              Target Hall
            </label>
            <select
              id="new-item-hall"
              value={newItemHall}
              onChange={(e) => {
                setNewItemHall(Number(e.target.value) as HallId);
                setAddError('');
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
            >
              {HALL_DEFINITIONS.map((hall) => {
                const count = rows.filter((r) => r.hallId === hall.id).length;
                const cap = layout === 'corridor-side' && hall.id >= 3 ? 63 : 64;
                return (
                  <option key={hall.id} value={hall.id}>
                    {hall.name} ({count}/{cap})
                  </option>
                );
              })}
            </select>
          </div>

          <div className="flex-1">
            <label htmlFor="new-item-name" className="block text-xs font-medium text-slate-700">
              Minecraft Item Name
            </label>
            <input
              id="new-item-name"
              type="text"
              value={newItemName}
              onChange={(e) => {
                setNewItemName(e.target.value);
                setAddError('');
              }}
              placeholder="e.g. Copper Block"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="submit"
              className="rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap cursor-pointer"
            >
              Save to Hall
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setAddError('');
              }}
              aria-label="Cancel adding item"
              className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {addError && (
            <div role="alert" className="text-xs font-medium text-red-700 sm:ml-2">
              {addError}
            </div>
          )}
        </form>
      )}

      {/* High-Density Spreadsheet Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {filteredRows.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-900">No items match your filter</p>
            <p className="mt-1 text-xs text-slate-500">
              Try clearing the search box or switching back to all halls.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setHallFilter('all');
                setCheckFilter('all');
              }}
              className="mt-4 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                  <th scope="col" className="px-2 py-2.5 text-center whitespace-nowrap w-10">
                    Done
                  </th>
                  <th scope="col" className="px-2 py-2.5 text-right font-mono w-10">
                    #
                  </th>
                  <th scope="col" className="px-2.5 py-2.5 whitespace-nowrap">
                    Hall &amp; Side
                  </th>
                  <th scope="col" className="px-2.5 py-2.5 whitespace-nowrap">
                    Item Name
                  </th>
                  <th scope="col" className="px-2.5 py-2.5 whitespace-nowrap">
                    8-Bit Code
                  </th>
                  {(layout === 'section-suffix' || layout === 'corridor-side') && (
                    <th scope="col" className="px-2.5 py-2.5 whitespace-nowrap">
                      Opposite Side
                    </th>
                  )}
                  <th scope="col" className="px-2.5 py-2.5 text-right font-mono whitespace-nowrap">
                    Slice
                  </th>
                  <th scope="col" className="px-2.5 py-2.5 font-mono whitespace-nowrap" title={`Chests 1–7 (${ranges.bank1})`}>
                    Bank 1
                  </th>
                  <th scope="col" className="px-2.5 py-2.5 font-mono whitespace-nowrap" title={`Chests 8–14 (${ranges.bank2})`}>
                    Bank 2
                  </th>
                  <th scope="col" className="px-2.5 py-2.5 font-mono whitespace-nowrap" title={`Chests 15–20 (${ranges.bank3})`}>
                    Bank 3
                  </th>
                  <th scope="col" className="px-2.5 py-2.5 whitespace-nowrap">
                    Chest Placement
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.map((row) => {
                  const isSelected = activeRow?.id === row.id;
                  const isCopied = copiedId === row.id;
                  const isDone = Boolean(checkedIds[row.id]);
                  return (
                    <tr
                      key={row.id}
                      onClick={() => onSelectRow(row)}
                      className={`h-10 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-teal-50/70'
                          : isDone
                            ? 'bg-slate-50/70 hover:bg-slate-100/60'
                            : 'hover:bg-slate-50'
                      }`}
                    >
                      <td
                        className="px-2 py-2 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isDone}
                          onChange={() => onToggleItem(row.id)}
                          aria-label={`Cross off ${row.itemName}`}
                          className="h-4 w-4 rounded border-slate-300 text-teal-700 accent-teal-700 cursor-pointer align-middle"
                        />
                      </td>
                      <td className="px-2 py-2 text-right font-mono text-slate-400">
                        {row.globalRowNumber}
                      </td>
                      <td className="px-2.5 py-2 whitespace-nowrap text-slate-600">
                        <span className="font-medium text-slate-800">{row.hallName}</span>
                        <span className="mx-1 text-slate-300">/</span>
                        <span>{row.physicalLocation}</span>
                      </td>
                      <td
                        className={`px-2.5 py-2 font-medium whitespace-nowrap ${
                          isDone ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {row.itemName}
                      </td>
                      <td className="px-2.5 py-2 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="text-xs">{renderFormattedCode(row, layout)}</span>
                          <button
                            type="button"
                            onClick={(e) => handleCopyCode(e, row)}
                            aria-label={`Copy 8-bit code for ${row.itemName}`}
                            className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
                          >
                            {isCopied ? (
                              <Check className="h-3 w-3 text-teal-700" aria-hidden="true" />
                            ) : (
                              <Copy className="h-3 w-3" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </td>
                      {(layout === 'section-suffix' || layout === 'corridor-side') && (
                        <td className="px-2.5 py-2 whitespace-nowrap text-slate-600">
                          {row.isOverflowFallback ? (
                            <span className="text-amber-700 font-mono text-[11px]">
                              Spare fallback (00000000 = 0 chests)
                            </span>
                          ) : row.oppositeItemName ? (
                            <>
                              <span className="text-slate-800">{row.oppositeItemName}</span>
                              <span className="ml-1 font-mono text-[11px] text-slate-400">
                                ({row.oppositeCode8})
                              </span>
                            </>
                          ) : (
                            <span className="text-slate-400">Spare ({row.oppositeCode8})</span>
                          )}
                        </td>
                      )}
                      <td className="px-2.5 py-2 text-right font-mono text-slate-600">
                        {row.sliceNumber}
                      </td>
                      <td className="px-2.5 py-2 font-mono text-slate-800 whitespace-nowrap">
                        {row.bank1Chest === '000' ? '—' : row.bank1Chest}
                      </td>
                      <td className="px-2.5 py-2 font-mono text-slate-800 whitespace-nowrap">
                        {row.bank2Chest === '000' ? '—' : row.bank2Chest}
                      </td>
                      <td className="px-2.5 py-2 font-mono text-slate-800 whitespace-nowrap">
                        {row.bank3Chest === '00' ? '—' : row.bank3Chest}
                      </td>
                      <td className="px-2.5 py-2 font-mono text-slate-700 whitespace-nowrap">
                        {row.placementSummary}
                        {row.isZeroCode && (
                          <span className="ml-2 text-amber-700">(No chest input)</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
