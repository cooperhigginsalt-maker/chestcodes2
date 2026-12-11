import { Check, Copy, Minus, Plus, RotateCcw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { HALL_DEFINITIONS, HallId, StorageItemInput } from '../data/items';
import { EncodedCatalogRow } from '../utils/encoder';
import {
  ExtraBulkPresetId,
  REMOTE_EXTRA_BULK_TOTAL_SLICES,
  buildExtraBulkHallGroups,
  formatExtraBulkManifestText,
  formatExtraBulkStxCommand,
  getFarmSourceHint,
} from '../utils/extraBulk';

interface ExtraBulkViewProps {
  rows: EncodedCatalogRow[];
  items: StorageItemInput[];
  sliceCounts: Record<string, number>;
  activePreset: ExtraBulkPresetId;
  onChangeSlices: (itemId: string, nextSlices: number) => void;
  onApplyPreset: (preset: ExtraBulkPresetId) => void;
}

type CopyMode = 'stx-command' | 'stx-command-minecraft' | 'manifest';

export function ExtraBulkView({
  rows,
  items,
  sliceCounts,
  activePreset,
  onChangeSlices,
  onApplyPreset,
}: ExtraBulkViewProps) {
  const [hallFilter, setHallFilter] = useState<'all' | HallId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showUnassignedCatalog, setShowUnassignedCatalog] = useState(false);
  const [copyMode, setCopyMode] = useState<CopyMode>('stx-command');
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);

  const hallGroups = useMemo(
    () => buildExtraBulkHallGroups(rows, sliceCounts, items),
    [rows, sliceCounts, items]
  );

  const totalAssignedSlices = useMemo(
    () => hallGroups.reduce((sum, g) => sum + g.totalSlices, 0),
    [hallGroups]
  );
  const totalSelectedItems = useMemo(
    () => hallGroups.reduce((sum, g) => sum + g.entries.length, 0),
    [hallGroups]
  );
  const remainingSlices = REMOTE_EXTRA_BULK_TOTAL_SLICES - totalAssignedSlices;
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleGroups = useMemo(() => {
    return hallGroups
      .filter((group) => hallFilter === 'all' || group.hallId === hallFilter)
      .map((group) => {
        if (!normalizedQuery) return group;
        const filteredEntries = group.entries.filter(
          (entry) =>
            entry.itemName.toLowerCase().includes(normalizedQuery) ||
            entry.minecraftId.includes(normalizedQuery) ||
            entry.code8.includes(normalizedQuery) ||
            entry.farmSource.toLowerCase().includes(normalizedQuery)
        );
        return { ...group, entries: filteredEntries };
      });
  }, [hallGroups, hallFilter, normalizedQuery]);

  const unassignedRows = useMemo(() => {
    if (!showUnassignedCatalog) return [];
    return rows.filter((row) => {
      if ((sliceCounts[row.id] ?? 0) > 0) return false;
      if (hallFilter !== 'all' && row.hallId !== hallFilter) return false;
      if (!normalizedQuery) return true;
      return (
        row.itemName.toLowerCase().includes(normalizedQuery) ||
        row.code8.includes(normalizedQuery) ||
        row.hallName.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [showUnassignedCatalog, rows, sliceCounts, hallFilter, normalizedQuery]);

  const copyText = async (text: string, target: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedTarget(target);
    setTimeout(() => setCopiedTarget((prev) => (prev === target ? null : prev)), 1800);
  };

  const handleCopyAll = () => {
    if (copyMode === 'manifest') {
      void copyText(formatExtraBulkManifestText(hallGroups), 'all');
      return;
    }
    const allEntries = hallGroups.flatMap((g) => g.entries);
    const text = formatExtraBulkStxCommand('extra_bulk', allEntries, {
      namespace: copyMode === 'stx-command-minecraft',
    });
    void copyText(text, 'all');
  };

  const handleCopyHall = (hallId: HallId) => {
    const group = hallGroups.find((g) => g.hallId === hallId);
    if (!group) return;
    if (copyMode === 'manifest') {
      void copyText(formatExtraBulkManifestText([group]), `hall-${hallId}`);
      return;
    }
    const text = formatExtraBulkStxCommand(`extra_bulk_h${hallId}`, group.entries, {
      namespace: copyMode === 'stx-command-minecraft',
    });
    void copyText(text, `hall-${hallId}`);
  };

  return (
    <section aria-labelledby="extra-bulk-heading" className="space-y-5">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 id="extra-bulk-heading" className="text-2xl font-bold tracking-tight text-slate-900">
            Extra Bulk Allocation ({REMOTE_EXTRA_BULK_TOTAL_SLICES} Slices)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            High-throughput farm blocks and drops selected from every corridor and side, weighted by output rate across all{' '}
            <span className="font-mono font-semibold text-slate-900">
              {REMOTE_EXTRA_BULK_TOTAL_SLICES}
            </span>{' '}
            remote bulk slices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="tablist"
            aria-label="Extra bulk slice presets"
            className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activePreset === 'farm-weighted'}
              onClick={() => onApplyPreset('farm-weighted')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activePreset === 'farm-weighted'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Farm-Weighted (15/15/25/26)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activePreset === 'balanced-quadrants'}
              onClick={() => onApplyPreset('balanced-quadrants')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activePreset === 'balanced-quadrants'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Balanced 4-Side (20/20/21/20)
            </button>
          </div>

          <button
            type="button"
            onClick={() => onApplyPreset(activePreset)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset 81</span>
          </button>

          <button
            type="button"
            onClick={handleCopyAll}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedTarget === 'all' ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copied Plan</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {copyMode === 'manifest' ? 'Copy 81-Slice Plan' : 'Copy /stx extra_bulk'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 81-Slice Budget & 4-Side Summary Strip */}
      <div
        data-testid="extra-bulk-budget"
        className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs">
            <span
              className={`font-mono text-base font-bold ${
                remainingSlices === 0
                  ? 'text-teal-700'
                  : remainingSlices > 0
                    ? 'text-amber-700'
                    : 'text-red-700'
              }`}
            >
              {totalAssignedSlices} / {REMOTE_EXTRA_BULK_TOTAL_SLICES} slices assigned
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="font-mono text-slate-600">{totalSelectedItems} bulk items</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="font-mono text-slate-600">
              {remainingSlices === 0
                ? 'Exact 81-slice fit'
                : remainingSlices > 0
                  ? `${remainingSlices} spare slices left`
                  : `${Math.abs(remainingSlices)} slices over 81 limit`}
            </span>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {hallGroups.map((group) => {
            const active = hallFilter === group.hallId;
            return (
              <button
                key={group.hallId}
                type="button"
                data-testid={`extra-bulk-hall-card-${group.hallId}`}
                onClick={() =>
                  setHallFilter((prev) => (prev === group.hallId ? 'all' : group.hallId))
                }
                className={`rounded-lg border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-teal-700 bg-teal-50/60'
                    : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">{group.hallName}</span>
                  <span className="font-mono text-sm font-bold text-teal-700">
                    {group.totalSlices} slices
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-600">{group.physicalLocation}</div>
                <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                  {group.entries.length} {group.entries.length === 1 ? 'item' : 'items'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter & Catalog Picker Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Filter extra bulk by hall"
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
              All 4 Sides ({totalAssignedSlices})
            </button>
            {HALL_DEFINITIONS.map((hall) => {
              const count = hallGroups.find((g) => g.hallId === hall.id)?.totalSlices ?? 0;
              const active = hallFilter === hall.id;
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
                  {hall.name} ({count})
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={showUnassignedCatalog}
            onClick={() => setShowUnassignedCatalog((prev) => !prev)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showUnassignedCatalog
                ? 'border-teal-700 bg-teal-50 text-teal-800'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {showUnassignedCatalog ? 'Hide Other Catalog Items' : 'Add Other Hall Items'}
          </button>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-56">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="extra-bulk-search" className="sr-only">
              Search extra bulk items or farm types
            </label>
            <input
              id="extra-bulk-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search item, code, or farm..."
              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-2 sm:justify-start shrink-0">
            <label
              htmlFor="extra-bulk-copy-format"
              className="text-xs font-medium text-slate-600 whitespace-nowrap"
            >
              Copy format
            </label>
            <select
              id="extra-bulk-copy-format"
              value={copyMode}
              onChange={(e) => setCopyMode(e.target.value as CopyMode)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-teal-700 focus:outline-none"
            >
              <option value="stx-command">/stx command (item id)</option>
              <option value="stx-command-minecraft">/stx command (minecraft:id)</option>
              <option value="manifest">Slice plan (counts + codes)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 4-Hall Extra Bulk Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {visibleGroups.map((group) => {
          const isCopied = copiedTarget === `hall-${group.hallId}`;
          return (
            <article
              key={group.hallId}
              data-testid={`extra-bulk-group-${group.hallId}`}
              className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span>{group.physicalLocation}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-teal-700">
                      {group.totalSlices} {group.totalSlices === 1 ? 'slice' : 'slices'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{group.entries.length} blocks</span>
                  </div>
                  <h2 className="mt-0.5 text-base font-bold text-slate-900">{group.hallName}</h2>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyHall(group.hallId)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isCopied
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {isCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy {group.hallName}</span>
                    </>
                  )}
                </button>
              </div>

              {group.entries.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-slate-500">
                  No extra bulk items match your search in {group.hallName}.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                        <th scope="col" className="px-3.5 py-2">
                          Block / Drop
                        </th>
                        <th scope="col" className="px-2.5 py-2 font-mono whitespace-nowrap">
                          8-Bit Code
                        </th>
                        <th scope="col" className="px-2.5 py-2">
                          Farm Source
                        </th>
                        <th scope="col" className="px-3.5 py-2 text-right whitespace-nowrap">
                          Slices
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {group.entries.map((entry) => (
                        <tr key={entry.itemId} className="hover:bg-slate-50/70">
                          <td className="px-3.5 py-2.5 font-semibold text-slate-900 whitespace-nowrap">
                            {entry.itemName}
                          </td>
                          <td className="px-2.5 py-2.5 font-mono text-teal-800 whitespace-nowrap">
                            {entry.code8}
                          </td>
                          <td className="px-2.5 py-2.5 text-[11px] text-slate-600">
                            {entry.farmSource}
                          </td>
                          <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  onChangeSlices(entry.itemId, Math.max(0, entry.slices - 1))
                                }
                                aria-label={`Decrease slices for ${entry.itemName}`}
                                className="rounded border border-slate-300 bg-white p-1 text-slate-600 hover:bg-slate-100 cursor-pointer"
                              >
                                <Minus className="h-3 w-3" aria-hidden="true" />
                              </button>
                              <span
                                data-testid={`extra-slices-${entry.itemId}`}
                                className="w-7 text-center font-mono text-xs font-bold text-slate-900"
                              >
                                {entry.slices}
                              </span>
                              <button
                                type="button"
                                onClick={() => onChangeSlices(entry.itemId, entry.slices + 1)}
                                aria-label={`Increase slices for ${entry.itemName}`}
                                className="rounded border border-slate-300 bg-white p-1 text-slate-600 hover:bg-slate-100 cursor-pointer"
                              >
                                <Plus className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Expandable Catalog Picker to Add Other Hall Items */}
      {showUnassignedCatalog && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Remaining Hall Items ({unassignedRows.length})
            </h2>
            <p className="text-xs text-slate-600">
              Add any other item from your 240-item catalog into the Extra Bulk planner.
            </p>
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
            {unassignedRows.map((row) => (
              <div
                key={row.id}
                className="flex items-center justify-between gap-4 px-4 py-2 text-xs hover:bg-slate-50"
              >
                <div className="flex flex-wrap items-baseline gap-2 min-w-0">
                  <span className="font-semibold text-slate-900">{row.itemName}</span>
                  <span className="text-slate-500">
                    {row.hallName} · {row.physicalLocation}
                  </span>
                  <span className="font-mono text-teal-700">{row.code8}</span>
                  <span className="text-[11px] text-slate-400">{getFarmSourceHint(row.id)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onChangeSlices(row.id, 1)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  <span>Add 1 Slice</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
